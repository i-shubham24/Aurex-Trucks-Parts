import { useEffect, useId, useRef, useState } from "react";
import { Loader2, MapPin } from "lucide-react";

/**
 * Text input with a suggestion list underneath (address / suburb autocomplete).
 * `load(q)` returns [{ key, main, secondary, value }]; picking one calls onPick(value).
 * Typing still works as a normal input, so a lookup outage never blocks checkout.
 */
export default function SuggestField({
  value,
  onChange,
  onPick,
  load,
  minChars = 2,
  delay = 250,
  footer = null,
  inputClassName = "",
  menuClassName = "left-0 right-0",
  ...inputProps
}) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const typedRef = useRef(false);
  const inputRef = useRef(null);
  const reqRef = useRef(0);
  const listId = useId();

  useEffect(() => {
    // Only look things up while the customer is typing, not when a pick or prefill sets the value.
    if (!typedRef.current || document.activeElement !== inputRef.current) return undefined;
    const q = String(value || "").trim();
    if (q.length < minChars) {
      setItems([]);
      setOpen(false);
      return undefined;
    }
    const t = setTimeout(async () => {
      const id = ++reqRef.current;
      setLoading(true);
      try {
        const list = await load(q);
        if (id !== reqRef.current) return;
        setItems(list);
        setActive(list.length ? 0 : -1);
        setOpen(list.length > 0);
      } catch {
        if (id === reqRef.current) {
          setItems([]);
          setOpen(false);
        }
      } finally {
        if (id === reqRef.current) setLoading(false);
      }
    }, delay);
    return () => clearTimeout(t);
    // load is recreated by parents on render; the query text is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, minChars, delay]);

  const choose = (item) => {
    typedRef.current = false;
    reqRef.current++;
    setOpen(false);
    setItems([]);
    onPick(item.value);
  };

  const onKeyDown = (e) => {
    if (!open || !items.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + items.length) % items.length);
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(items[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <input
        {...inputProps}
        ref={inputRef}
        value={value}
        onChange={(e) => {
          typedRef.current = true;
          onChange(e.target.value);
        }}
        onKeyDown={onKeyDown}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        className={inputClassName}
      />
      {loading && (
        <Loader2 size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-faint" />
      )}
      {open && items.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className={`absolute ${menuClassName} top-full z-40 mt-1 max-h-72 overflow-auto rounded-lg border border-line-dark bg-white py-1 shadow-[0_16px_40px_rgba(0,32,73,0.18)]`}
        >
          {items.map((item, i) => (
            <li
              key={item.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(item);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-start gap-2.5 px-3 py-2.5 text-sm ${
                i === active ? "bg-mist" : "bg-white"
              }`}
            >
              <MapPin size={15} className="mt-0.5 shrink-0 text-faint" />
              <span className="min-w-0">
                <span className="font-bold text-ink">{item.main}</span>
                {item.secondary && <span className="ml-1.5 text-steel">{item.secondary}</span>}
              </span>
            </li>
          ))}
          {footer && <li className="px-3 pb-1 pt-1.5 text-right text-[10px] font-semibold text-faint">{footer}</li>}
        </ul>
      )}
    </div>
  );
}
