import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, Check, MapPin, PackageSearch, Truck, Printer } from "lucide-react";
import { formatAUD } from "../data/products";
import { imgFor } from "../data/images";
import SafeImage from "../components/SafeImage";
import { findOrder, mergeTracking, orderStatus } from "../utils/orders";
import { openInvoice } from "../utils/invoice";
import { useNotification } from "../store/notification";
import { api, API_ON, normaliseOrder } from "../lib/api";

function Timeline({ order }) {
  const { steps, idx, cancelled } = orderStatus(order);
  // The API sends these at the top level (`shipping` is just the method name); older payloads nested them.
  const trackingNumber = order.trackingNumber || order.shipping?.trackingNumber;
  const carrier = order.carrier || order.shipping?.carrier;
  return (
    <ol className="mt-5">
      {steps.map((s, k) => (
        <li key={s} className="flex gap-3">
          <span className="flex flex-col items-center">
            <span className={`grid h-8 w-8 place-items-center rounded-full text-[13px] font-extrabold ring-2 ${
              cancelled ? "bg-mist text-faint ring-line" :
              k < idx ? "bg-navy text-white ring-navy" :
              k === idx ? "bg-gold text-ink ring-gold" : "bg-mist text-faint ring-line"
            }`}>
              {k < idx && !cancelled ? <Check size={15} /> : k + 1}
            </span>
            {k < steps.length - 1 && <span className={`w-0.5 min-h-8 flex-1 ${k < idx && !cancelled ? "bg-navy" : "bg-line"}`} />}
          </span>
          <span className="pb-5">
            <span className={`block text-[15px] font-extrabold ${k <= idx && !cancelled ? "text-ink" : "text-faint"}`}>{s}</span>
            {k === 0 && <span className="block text-[13px] text-faint">{new Date(order.placedAt).toLocaleString("en-AU")}</span>}
            {k === idx && !cancelled && k > 0 && (
              <span className="block text-[13px] font-semibold text-green-700">
                {k === 1 && "Payment confirmed. Allocated for warehouse packing."}
                {k === 2 && "Packed in Campbellfield VIC. Ready for courier pickup."}
                {k === 3 && (trackingNumber ? `Dispatched with ${carrier || "Courier"}. Consignment #${trackingNumber}` : "In transit to destination.")}
                {k === 4 && "Delivered to destination address."}
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function Track() {
  const [params] = useSearchParams();
  const paramId = params.get("id") || params.get("order") || params.get("orderNumber") || "";
  const [id, setId] = useState(paramId);
  const [order, setOrder] = useState(() => (paramId ? findOrder(paramId) : null));
  const [miss, setMiss] = useState(false);
  const [askEmail, setAskEmail] = useState(false);
  const [invoiceEmail, setInvoiceEmail] = useState("");
  const [invoiceErr, setInvoiceErr] = useState("");
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const { notify } = useNotification();

  const getInvoice = async (email = "") => {
    if (invoiceBusy) return;
    setInvoiceBusy(true);
    setInvoiceErr("");
    const result = await openInvoice(order, { email });
    setInvoiceBusy(false);
    setAskEmail(result === "email-needed");
    if (result === "email-needed" && email) setInvoiceErr("That email doesn't match this order. Use the one entered at checkout.");
    if (result === "error") setInvoiceErr("We couldn't load your invoice just now. Please try again in a moment.");
  };

  const resolveOrder = async (searchId) => {
    setAskEmail(false);
    setInvoiceErr("");
    const clean = String(searchId || '').trim().toUpperCase();
    if (!clean) { setOrder(null); setMiss(false); return null; }
    let found = findOrder(clean);
    if (API_ON) {
      try {
        const res = await api.get(`/orders/track/${encodeURIComponent(clean)}`);
        const liveOrder = res?.order || res?.data?.order;
        if (liveOrder) found = mergeTracking(found, normaliseOrder(liveOrder));
      } catch {
        try {
          const res2 = await api.get(`/orders/${encodeURIComponent(clean)}`);
          const liveOrder2 = res2?.order || res2?.data?.order;
          if (liveOrder2) found = { ...(found || {}), ...normaliseOrder(liveOrder2) };
        } catch {}
      }
    }
    setOrder(found || null);
    setMiss(!found);
    return found;
  };

  /* Stay in sync when navigating between /track?id=A and /track?id=B without a remount. */
  useEffect(() => {
    if (paramId) {
      setId(paramId);
      resolveOrder(paramId);
    }
  }, [paramId]);

  const lookup = async (e) => {
    e.preventDefault();
    const found = await resolveOrder(id);
    if (found) {
      notify.success({
        kicker: "TRACKING RETRIEVED",
        title: `Order #${found.id} Located!`,
        message: `Current Status: ${found.status || "In transit"}.`,
        icon: "order",
        sound: true,
      });
    }
  };
  const st = order ? orderStatus(order) : null;
  const lines = order ? order.items || order.lines || [] : [];

  return (
    <main className="bg-mist">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <p className="text-[12px] text-faint"><Link to="/" className="hover:text-navy hover:underline">Home</Link> / <span className="font-semibold text-ink">Track Order</span></p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.22em] text-faint">Live courier status</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">Track your order</h1>
        <p className="mt-1 text-sm text-steel">Enter your order ID from your receipt or confirmation email (e.g. ATP-019973-772).</p>

        <form onSubmit={lookup} className="mt-4 flex items-stretch rounded-xl border border-line bg-white p-1.5 shadow-sm focus-within:border-gold">
          <span className="grid w-11 shrink-0 place-items-center"><PackageSearch size={18} className="text-faint" /></span>
          <input value={id} onChange={(e) => setId(e.target.value)} maxLength={24} placeholder="e.g. ATP-019973-772" className="h-11 min-w-0 flex-1 bg-transparent font-mono text-[15px] font-bold uppercase outline-none placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-faint" />
          <button className="flex shrink-0 items-center gap-1.5 rounded-lg bg-navy px-6 text-sm font-extrabold text-white transition hover:bg-ink"><Truck size={15} /> Track</button>
        </form>

        {miss && (
          <div className="mt-4 rounded-2xl border border-line bg-white p-5 text-center">
            <p className="text-[15px] font-extrabold">No order found for “{id.trim().toUpperCase()}”</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-steel">Orders live in the browser where they were placed. Check the ID on your tax invoice, or view everything in <Link to="/orders" className="font-bold text-navy underline">My Orders</Link>.</p>
          </div>
        )}

        {order && st && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_16px_40px_rgba(0,32,73,0.10)]">
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-mist px-5 py-4">
              <p className="font-mono text-[17px] font-extrabold text-navy">{order.id}</p>
              <span className={`text-[11px] font-extrabold uppercase tracking-wide ${st.cancelled || st.failed ? "text-red-700" : st.idx >= 4 ? "text-green-700" : "text-steel"}`}>
                {order.status || (st.cancelled ? "Cancelled" : st.failed ? "Payment failed" : st.steps[st.idx] || "Order placed")}
              </span>
              {order.total != null && <p className="tabular ml-auto text-[17px] font-extrabold text-ink">{formatAUD(order.total)}</p>}
            </div>
            <div className="p-5">
              {order.status && (
                <p className={`flex items-center gap-1.5 text-[13px] font-bold ${st.cancelled || st.failed ? "text-red-700" : "text-green-700"}`}>
                  <Truck size={15} /> Live status: {order.status === "Packed in Campbellfield VIC" ? "Packed" : order.status}
                </p>
              )}
              <Timeline order={order} />
              {Array.isArray(order.liveTracking?.events) && order.liveTracking.events.length > 0 && (
                <div className="mb-4 rounded-xl border border-line bg-mist/40 p-3.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-navy">
                    Courier Scan Events {order.liveTracking.headline ? `· ${order.liveTracking.headline}` : ""}
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-steel">
                    {order.liveTracking.events.slice(0, 6).map((ev, i) => (
                      <li key={i} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line/60 pb-1 last:border-0 last:pb-0">
                        <span className="font-semibold text-ink">{ev.description || ev.status || ev.summary || "Scan update"}</span>
                        <span className="font-mono text-[11px] text-faint">
                          {ev.location ? `${ev.location} · ` : ""}{ev.dateText || ev.occurredAt || ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {lines.length > 0 && (
                <div className="rounded-xl border border-line">
                  {lines.map((l) => (
                    <Link
                      key={l.sku}
                      to={l.slug ? `/product/${encodeURIComponent(l.slug)}` : l.sku ? `/product/${encodeURIComponent(l.sku)}` : "#"}
                      className="group flex items-center gap-2.5 border-b border-line px-3 py-2 text-[13px] last:border-0 transition hover:bg-mist"
                      title={`View ${l.name || l.sku}`}
                    >
                      <span className="h-9 w-9 shrink-0 overflow-hidden rounded bg-mist ring-1 ring-line group-hover:ring-navy transition"><SafeImage src={imgFor(l.sku)} alt={l.name || l.sku || "Ordered product"} className="h-full w-full object-cover group-hover:scale-105 transition-transform" fallbackIconSize={14} /></span>
                      <span className="min-w-0 flex-1 truncate"><span className="font-bold">{l.qty} × </span><span className="group-hover:text-navy group-hover:underline transition-colors">{l.name}</span></span>
                      {l.price != null && <span className="tabular shrink-0 font-bold">{formatAUD(l.price * l.qty)}</span>}
                    </Link>
                  ))}
                </div>
              )}
              {(order.address || order.shipping) && (
                <p className="mt-3 flex items-center gap-1.5 text-[13px] font-semibold text-steel">
                  <MapPin size={14} className="text-navy" />
                  {order.address ? `${order.address.address || ""}, ${order.address.suburb || ""} ${order.address.state || ""} ${order.address.postcode || ""}` : ""}
                  {order.shipping ? ` · ${order.shipping}` : ""}
                </p>
              )}
              {askEmail && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (invoiceEmail.trim()) getInvoice(invoiceEmail);
                  }}
                  className="mt-4 rounded-xl border border-line bg-mist p-3.5"
                >
                  <label htmlFor="invoice-email" className="block text-[13px] font-bold text-ink">
                    Enter the email used at checkout to open your tax invoice
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="invoice-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={invoiceEmail}
                      onChange={(e) => setInvoiceEmail(e.target.value)}
                      className="h-10 min-w-0 flex-1 rounded-lg border border-line-dark bg-white px-3 text-sm outline-none focus:border-navy"
                    />
                    <button disabled={invoiceBusy} className="shrink-0 rounded-lg bg-navy px-4 text-sm font-extrabold text-white transition hover:bg-ink">Open invoice</button>
                  </div>
                </form>
              )}
              {invoiceErr && <p role="alert" className="mt-2 text-[13px] font-semibold text-red-700">{invoiceErr}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => getInvoice()}
                  disabled={invoiceBusy}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line-dark bg-white py-2.5 text-sm font-extrabold text-navy shadow-xs transition hover:border-gold hover:text-ink cursor-pointer"
                  title="Print or Download Australian Tax Invoice"
                >
                  <Printer size={15} /> {invoiceBusy ? "Preparing invoice…" : "Download Tax Invoice"}
                </button>
                <Link to="/orders" className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-gold py-2.5 text-sm font-extrabold text-ink transition hover:bg-ink hover:text-white">View all my orders <ArrowRight size={15} /></Link>
                <Link to="/shop" className="flex-1 rounded-lg border border-ink py-2.5 text-center text-sm font-extrabold transition hover:bg-ink hover:text-white">Keep shopping</Link>
              </div>
            </div>
          </div>
        )}

        {!order && !miss && (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Link to="/orders" className="rounded-xl border border-line bg-white p-4 text-sm font-extrabold transition hover:border-navy hover:text-navy">My Orders: inline tracking per order →</Link>
            <Link to="/contact" className="rounded-xl border border-line bg-white p-4 text-sm font-extrabold transition hover:border-navy hover:text-navy">Missing a parcel? Contact counter →</Link>
          </div>
        )}
      </div>
    </main>
  );
}
