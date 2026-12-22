import { createContext, useContext, useEffect, useMemo, useState, useRef, useCallback } from "react";
import { useNotification } from "./notification";
import { useAuth } from "./auth";
import {
  getCartApi,
  addToCartApi,
  updateCartItemApi,
  removeFromCartApi,
  clearCartApi,
} from "../api/endpoints/cart.api";

const CartCtx = createContext(null);
// Just the (stable) actions, for components like the product card that only add to cart
// and shouldn't re-render every time the cart's contents change.
const CartActionsCtx = createContext(null);
const CART_KEY = "aurex_cart_v1";

const readCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    return Array.isArray(saved)
      ? saved.filter((l) => l && l.sku && typeof l.price === "number" && l.qty > 0)
      : [];
  } catch {
    return [];
  }
};

// Cart actions get a line's SKU or its id; the server sync works by SKU.
const skuFor = (lines, skuOrItemId) => {
  const line = lines.find(
    (l) => l.sku === String(skuOrItemId).toUpperCase() || l.itemId === skuOrItemId || l.id === skuOrItemId
  );
  return line?.sku || String(skuOrItemId).toUpperCase();
};

export function CartProvider({ children }) {
  const [lines, setLinesState] = useState(readCart);
  const [serverCart, setServerCart] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [open, setOpen] = useState(false);
  const [compare, setCompare] = useState([]);
  const { notify } = useNotification();
  const { user } = useAuth();
  const linesRef = useRef(lines);
  // Keeps linesRef in step with every update, so the server sync always diffs the newest lines.
  const setLines = useCallback((next) => {
    setLinesState((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      linesRef.current = value;
      return value;
    });
  }, []);
  const userId = user ? user.id || user._id || user.email || "user" : null;
  const syncedForRef = useRef(null);
  const compareRef = useRef(compare);
  // Signed-in carts: every click changes `lines` at once; the server is told afterwards.
  // serverLinesRef = the cart as the server last reported it, dirtyRef = SKUs changed locally
  // since then. A short pause after the last click sends one request per changed SKU, one at
  // a time, with its final quantity; server replies only replace `lines` once nothing newer
  // is waiting, so a slow reply can't bring back an item the customer has since removed.
  const serverLinesRef = useRef(null);
  const dirtyRef = useRef(new Set());
  const flushTimerRef = useRef(null);
  const flushingRef = useRef(false);
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Sync lines to localStorage so private/offline mode and refresh don't drop items
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(lines));
    } catch {
      /* private mode */
    }
  }, [lines]);

  useEffect(() => {
    compareRef.current = compare;
  }, [compare]);

  // When user logs in or creates account: automatically push local cart to the user's cart in the backend!
  useEffect(() => {
    if (!userId) {
      // Signed out (or the session ended): those lines belong to that account and stay saved
      // on the server, so don't hand them to the next person who uses this device.
      if (syncedForRef.current) {
        setLines([]);
        try {
          localStorage.removeItem(CART_KEY);
        } catch { /* private mode */ }
      }
      syncedForRef.current = null;
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
      dirtyRef.current.clear();
      serverLinesRef.current = null;
      setServerCart(null);
      return;
    }

    // Once per account. Boot restores the user from storage and then again from /auth/me;
    // two overlapping merges would both push the guest lines and double the quantities.
    if (syncedForRef.current === userId) return;
    syncedForRef.current = userId;

    const syncUserCart = async () => {
      try {
        setIsSyncing(true);
        let remote = await getCartApi();
        const remoteLines = remote?.lines || [];

        // Transfer any guest items that aren't yet in the remote cart
        const localItems = readCart();
        const unmerged = localItems.filter(
          (loc) => !remoteLines.some((r) => r.sku === loc.sku.toUpperCase())
        );

        if (unmerged.length > 0) {
          for (const item of unmerged) {
            try {
              await addToCartApi({
                productId: item.productId || item.id || item.sku,
                sku: item.sku,
                quantity: item.qty,
              });
            } catch (err) {
              console.warn("[cart] Could not transfer item to user cart:", item.sku, err);
            }
          }
          remote = await getCartApi();
        }

        if (remote && Array.isArray(remote.lines)) {
          serverLinesRef.current = remote.lines;
          setServerCart(remote);
          if (dirtyRef.current.size === 0) setLines(remote.lines);
        }
      } catch (err) {
        if (err?.status !== 401) {
          console.warn("[cart] Could not sync user cart from API, maintaining local cart:", err?.message || err);
        }
      } finally {
        setIsSyncing(false);
      }
    };

    syncUserCart();
  }, [userId, setLines]);

  // Send the signed-in customer's pending cart changes to the server (see serverLinesRef).
  const flush = useCallback(async () => {
    if (flushingRef.current || !userRef.current) return;
    flushingRef.current = true;
    setIsSyncing(true);
    let failure = null;
    try {
      // Diffs need the server's copy: without it an "add" could double a line already saved there.
      if (!serverLinesRef.current) {
        const remote = await getCartApi();
        serverLinesRef.current = Array.isArray(remote?.lines) ? remote.lines : [];
      }
      while (dirtyRef.current.size > 0 && userRef.current) {
        const skus = [...dirtyRef.current];
        dirtyRef.current.clear();
        for (const sku of skus) {
          const local = linesRef.current.find((l) => l.sku === sku);
          const server = (serverLinesRef.current || []).find((l) => l.sku === sku);
          const want = local ? local.qty : 0;
          const have = server ? server.qty : 0;
          if (want === have) continue;
          try {
            const res =
              want === 0
                ? await removeFromCartApi(server.itemId || sku)
                : !server
                ? await addToCartApi({ productId: local.productId || sku, sku, quantity: want, selectedFitment: local.selectedFitment || null })
                : await updateCartItemApi(server.itemId || sku, want);
            if (res && Array.isArray(res.lines)) {
              serverLinesRef.current = res.lines;
              setServerCart(res);
            }
          } catch (err) {
            failure = failure || err;
          }
        }
      }
      if (failure) {
        // Show what the server really holds (e.g. capped by stock) instead of guessing.
        try {
          const remote = await getCartApi();
          if (remote && Array.isArray(remote.lines)) {
            serverLinesRef.current = remote.lines;
            setServerCart(remote);
          }
        } catch { /* keep the last known server cart */ }
        notify.error({
          kicker: "CART NOTIFICATION",
          title: "Could not update your cart",
          message: failure.message || "Please try again.",
        });
      }
      // Nothing newer waiting: take the server's copy (current prices, stock limits).
      if (userRef.current && dirtyRef.current.size === 0 && !flushTimerRef.current && serverLinesRef.current) {
        setLines(serverLinesRef.current);
      }
    } finally {
      flushingRef.current = false;
      setIsSyncing(false);
      // Changes made while the last request was in flight go out now.
      if (dirtyRef.current.size > 0 && !flushTimerRef.current) flush();
    }
  }, [notify, setLines]);

  const queueSync = useCallback((sku) => {
    if (!userRef.current || !sku) return;
    dirtyRef.current.add(sku);
    clearTimeout(flushTimerRef.current);
    flushTimerRef.current = setTimeout(() => {
      flushTimerRef.current = null;
      flush();
    }, 300);
  }, [flush]);

  useEffect(() => () => clearTimeout(flushTimerRef.current), []);

  // Add to cart: If guest, stays strictly local in localStorage. If logged in, syncs to backend API.
  const add = useCallback(async (product, qty = 1, selectedFitment = null) => {
    const sku = (product?.sku || "").toUpperCase();
    if (!sku) return;

    // Tail lift products cannot be bought directly online - enquiry required
    const isTailLift =
      product?.category === "tail-lifts" ||
      product?.categorySlug === "tail-lifts" ||
      sku.startsWith("ATP-TL") ||
      product?.isBuyable === false ||
      product?.pricing?.isPOA === true;

    if (isTailLift) {
      notify.error({
        kicker: "ENQUIRY REQUIRED",
        title: "Tail Lift Quotation Required",
        message: `${product.name || sku} requires custom engineering specifications. Please submit an enquiry first.`,
        duration: 5000,
      });
      return;
    }

    // Local state update
    setLines((prev) => {
      const found = prev.find((l) => l.sku === sku);
      const weightKg = Number(product.dimensions?.weightKg ?? product.weightKg) || 1;
      const lengthCm = Number(product.dimensions?.lengthCm ?? product.lengthCm) || 0;
      const shippingClass = product.shippingClass || undefined;
      const pickupOnly = Boolean(product.pickupOnly);
      if (found) {
        return prev.map((l) =>
          l.sku === sku
            ? {
                ...l,
                qty: Math.min(99, l.qty + qty),
                weightKg: l.weightKg ?? weightKg,
                lengthCm: l.lengthCm ?? lengthCm,
                shippingClass: l.shippingClass ?? shippingClass,
                pickupOnly: typeof l.pickupOnly === "boolean" ? l.pickupOnly : pickupOnly,
              }
            : l
        );
      }
      return [
        ...prev,
        {
          id: product._id || product.id || sku,
          itemId: product._id || product.id || sku,
          productId: product._id || product.id || sku,
          sku,
          name: product.name || sku,
          price: typeof product.price === "number" ? product.price : (product.pricing?.sellingPrice || 0),
          qty,
          weightKg,
          lengthCm,
          shippingClass,
          pickupOnly,
          selectedFitment,
          image:
            product.imageUrl ||
            product.image ||
            (Array.isArray(product.images) && product.images.length > 0
              ? typeof product.images[0] === "string"
                ? product.images[0]
                : product.images[0]?.url
              : null),
        },
      ];
    });

    // Notify immediately
    notify.cart(product, qty, () => setOpen(true));

    // Signed in: the server is updated in the background.
    queueSync(sku);
  }, [notify, queueSync, setLines]);

  // Set quantity: instant on screen; signed-in carts sync to the server in the background
  const setQty = useCallback((skuOrItemId, qty) => {
    const sku = skuFor(linesRef.current, skuOrItemId);
    const targetSku = String(skuOrItemId).toUpperCase();

    setLines((prev) => {
      if (qty <= 0) {
        return prev.filter((l) => l.sku !== targetSku && l.itemId !== skuOrItemId && l.id !== skuOrItemId);
      }
      return prev.map((l) => {
        if (l.sku === targetSku || l.itemId === skuOrItemId || l.id === skuOrItemId) {
          return { ...l, qty: Math.min(99, qty) };
        }
        return l;
      });
    });

    queueSync(sku);
  }, [queueSync, setLines]);

  // Remove item: instant on screen; signed-in carts sync to the server in the background
  const remove = useCallback((skuOrItemId) => {
    const sku = skuFor(linesRef.current, skuOrItemId);
    const targetSku = String(skuOrItemId).toUpperCase();

    setLines((prev) =>
      prev.filter((l) => l.sku !== targetSku && l.itemId !== skuOrItemId && l.id !== skuOrItemId)
    );

    queueSync(sku);
  }, [queueSync, setLines]);

  // Clear cart: local for guests, API for logged-in users
  const clear = useCallback(async () => {
    clearTimeout(flushTimerRef.current);
    flushTimerRef.current = null;
    dirtyRef.current.clear();
    serverLinesRef.current = [];
    setLines([]);
    setServerCart(null);
    try {
      localStorage.removeItem(CART_KEY);
    } catch { /* noop */ }

    if (!user) {
      return;
    }

    try {
      await clearCartApi();
    } catch (err) {
      console.error("[cart] clearCartApi error:", err);
    }
  }, [user, setLines]);

  // Compare functions preserved
  const toggleCompare = useCallback((sku) => {
    const adding = !compareRef.current.includes(sku);
    setCompare((c) => {
      const exists = c.includes(sku);
      if (exists) return c.filter((x) => x !== sku);
      return [...c, sku].slice(-3);
    });

    if (adding) {
      notify.success({
        kicker: "COMPARISON UPDATED",
        title: "Added to Compare",
        message: `Part ${sku} added to comparison list.`,
        icon: "tag",
        sound: true,
      });
    }
  }, [notify]);

  const clearCompare = useCallback(() => setCompare([]), []);

  // Always from the lines on screen, so the subtotal and badge move with every click.
  // (The server's subtotal is the same sum of price x quantity.)
  const total = useMemo(() => lines.reduce((s, l) => s + (l.price || 0) * (l.qty || 1), 0), [lines]);
  const count = useMemo(() => lines.reduce((s, l) => s + (l.qty || 1), 0), [lines]);

  const actions = useMemo(
    () => ({ add, setQty, remove, clear, setOpen, toggleCompare, clearCompare }),
    [add, setQty, remove, clear, toggleCompare, clearCompare]
  );

  const value = useMemo(
    () => ({
      lines,
      ...actions,
      total,
      count,
      open,
      compare,
      isSyncing,
      serverCart,
    }),
    [lines, actions, total, count, open, compare, isSyncing, serverCart]
  );

  return (
    <CartActionsCtx.Provider value={actions}>
      <CartCtx.Provider value={value}>
        {children}
      </CartCtx.Provider>
    </CartActionsCtx.Provider>
  );
}

const cartFallback = {
  lines: [],
  total: 0,
  count: 0,
  open: false,
  compare: [],
  isSyncing: false,
  add: () => {},
  setQty: () => {},
  remove: () => {},
  clear: () => {},
  setOpen: () => {},
  toggleCompare: () => {},
  clearCompare: () => {},
  serverCart: null,
};

export const useCart = () => {
  const ctx = useContext(CartCtx);
  if (!ctx && import.meta.env?.DEV) console.error("[cart] useCart rendered without CartProvider.");
  return ctx ?? cartFallback;
};

/* Actions only; the returned object doesn't change when lines, totals or the drawer change. */
export const useCartActions = () => useContext(CartActionsCtx) ?? cartFallback;
