import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Edit2,
  Loader2,
  Mail,
  MapPin,
  Package,
  PackageSearch,
  Phone,
  Plus,
  RotateCcw,
  Truck,
  Star,
  Printer,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { listOrders, orderStatus, isFailedOrder } from "../utils/orders";
import { downloadInvoice } from "../utils/invoice";
import { formatAUD } from "../data/products";
import { imgFor } from "../data/images";
import SafeImage from "../components/SafeImage";
import { useCart } from "../store/cart";
import { useAuth } from "../store/auth";
import { useNotification } from "../store/notification";
import { apiClient } from "../api/client";
import ThemeSelect from "../components/ThemeSelect";
import { openRatingModal } from "../utils/ratingModal";
import { useMyReviews } from "../hooks/api/useReviews";

const STATES = ["VIC", "NSW", "QLD", "SA", "WA", "TAS", "NT", "ACT"];
const digits = (v) => (v || "").replace(/\D/g, "");

const isDeliveredOrder = (order) => {
  const apiStatus = order?.status || order?.orderStatus || order?.shipping?.status || "";
  return /^delivered$/i.test(apiStatus) || /^delivered$/i.test(order?.shipping?.status || "");
};

/* What the rating prompt needs for one order: each line with its product, order and price. */
const ratingPayload = (order) => ({
  orderId: order._id || order.id,
  orderNumber: order.orderNumber || order.id,
  items: (order.items || order.lines || []).map((l) => ({
    orderId: order._id || order.id,
    orderNumber: order.orderNumber || order.id,
    productId: l.productId || l.product?._id || l.product || l._id,
    sku: l.sku,
    name: l.name,
    image: l.image || imgFor(l.sku),
    unitPrice: l.unitPrice || l.price,
  })),
});

export function useReorder() {
  const { add, setOpen } = useCart();
  return (o) => {
    (o.items || o.lines || []).forEach((i) => add({ sku: i.sku, name: i.name, price: i.price }, i.qty || 1));
    setOpen(true);
  };
}

function StatusPill({ order }) {
  const apiStatus = order?.status || order?.orderStatus || "";
  const paymentStatus = String(order?.paymentStatus || "").toUpperCase();

  let label = apiStatus;
  if (!label) {
    if (paymentStatus === "CANCELLED") label = "Cancelled";
    else if (paymentStatus === "FAILED") label = "Payment failed";
    else if (paymentStatus === "PAID" || paymentStatus === "AUTHORIZED") label = "Confirmed";
    else label = "Pending payment";
  }

  if (label === "Packed in Campbellfield VIC") {
    label = "Packed";
  }

  const isCancelled = /^cancelled$/i.test(label) || paymentStatus === "CANCELLED";
  const isPaymentFailed = /^payment failed$/i.test(label) || (!isCancelled && paymentStatus === "FAILED");
  const isDelivered = /^delivered$/i.test(label);
  const isDispatched = /^dispatched$/i.test(label);
  const isPacked = /^packed$/i.test(label);
  const isConfirmed = /^confirmed$/i.test(label);

  if (isCancelled) {
    return (
      <span className="rounded bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-red-700">
        Cancelled
      </span>
    );
  }

  if (isPaymentFailed) {
    return (
      <span className="rounded bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-red-700">
        Payment Failed
      </span>
    );
  }

  if (isDelivered) {
    return (
      <span className="rounded bg-green-50 border border-green-200 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-green-700">
        Delivered
      </span>
    );
  }

  if (isDispatched) {
    return (
      <span className="rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-indigo-700">
        Dispatched
      </span>
    );
  }

  if (isPacked) {
    return (
      <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-800">
        Packed
      </span>
    );
  }

  if (isConfirmed) {
    return (
      <span className="rounded bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-navy">
        Confirmed
      </span>
    );
  }

  return (
    <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-800">
      {label || "Pending payment"}
    </span>
  );
}

function InlineTrack({ order }) {
  const { steps, idx, cancelled, failed } = orderStatus(order);
  const rawStatus = order?.status || order?.orderStatus || "";
  const isCancelled = cancelled || /^cancelled$/i.test(rawStatus);
  const isPaymentFailed = failed || /^payment failed$/i.test(rawStatus);

  return (
    <div className="mt-3 rounded-xl bg-mist p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-steel">Live tracking</p>
        <p className={`text-[12px] font-bold ${isCancelled || isPaymentFailed ? "text-red-600" : "text-green-700"}`}>
          {isCancelled
            ? "Order cancelled"
            : isPaymentFailed
            ? "Payment failed"
            : rawStatus === "Packed in Campbellfield VIC"
            ? "Packed"
            : (rawStatus || steps[idx])}
        </p>
      </div>
      <ol className="mt-3">
        {steps.map((s, k) => (
          <li key={s} className="flex gap-3">
            <span className="flex flex-col items-center">
              <span className={`grid h-7 w-7 place-items-center rounded-full text-[12px] font-extrabold ${k <= idx && !isCancelled && !isPaymentFailed ? "bg-navy text-white" : "bg-white text-faint ring-1 ring-line"}`}>
                {k < idx && !isCancelled && !isPaymentFailed ? <Check size={14} /> : k + 1}
              </span>
              {k < steps.length - 1 && <span className={`w-0.5 min-h-6 flex-1 ${k < idx && !isCancelled && !isPaymentFailed ? "bg-navy" : "bg-line"}`} />}
            </span>
            <span className="pb-4">
              <span className={`block text-[13px] font-extrabold ${k <= idx && !isCancelled && !isPaymentFailed ? "text-ink" : "text-faint"}`}>{s}</span>
              {k === 0 && <span className="block text-[12px] text-faint">{new Date(order.placedAt).toLocaleString("en-AU")}</span>}
              {k === idx && !isCancelled && !isPaymentFailed && (
                <span className="mt-0.5 block text-[12px] font-semibold text-green-700">
                  {k === 1 && "Order confirmed. Allocated for warehouse packing."}
                  {k === 2 && "Packed in Campbellfield VIC. Courier updates appear here."}
                  {k === 3 && ((order.trackingNumber || order.shipping?.trackingNumber) ? `Dispatched via ${order.carrier || order.shipping?.carrier || "Courier"}. Tracking #${order.trackingNumber || order.shipping?.trackingNumber}` : "Dispatched. In transit to destination.")}
                  {k === 4 && "Delivered to destination address."}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-[13px]">
        <MapPin size={14} className="text-navy" />
        <span className="font-semibold text-steel">
          {order.address ? `${order.address.suburb || ""} ${order.address.state || ""} ${order.address.postcode || ""}`.trim() || "Delivery address on invoice" : "Delivery address on invoice"}
          {order.shipping ? ` · ${order.shipping}` : ""}
        </span>
        <Link to={`/track?id=${order.id}`} className="ml-auto font-extrabold text-navy underline">Full tracking page →</Link>
      </div>
    </div>
  );
}

function OrderCard({ order, onReorder }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const hasToken = typeof window !== "undefined" && Boolean(localStorage.getItem("aurex_access_token") || localStorage.getItem("aurex_user"));
  const { data: myReviewsData } = useMyReviews(Boolean(user || hasToken));
  const myReviews = myReviewsData?.reviews || [];

  const isFailed = isFailedOrder(order);
  const lines = order.items || order.lines || [];
  const qty = lines.reduce((s, l) => s + (l.qty || 0), 0);
  const shown = open ? lines : lines.slice(0, 3);

  const isDelivered = isDeliveredOrder(order);

  const orderIdStr = String(order._id || order.id || order.orderNumber || "").toLowerCase();
  const orderNumberStr = String(order.orderNumber || order.id || "").toLowerCase();

  const existingReview = myReviews.find((r) => {
    const rOrder = String(r.order?._id || r.order || "").toLowerCase();
    const rOrderNum = String(r.orderNumber || "").toLowerCase();
    const matchOrder =
      (rOrder && (rOrder === orderIdStr || rOrder === orderNumberStr)) ||
      (rOrderNum && (rOrderNum === orderNumberStr || rOrderNum === orderIdStr));
    if (matchOrder) return true;

    return lines.some((l) => {
      const prodId = String(l.productId || l.product?._id || l.product || l._id || "").toLowerCase();
      const sku = String(l.sku || "").toLowerCase();
      const rProdId = String(r.product?._id || r.product || "").toLowerCase();
      const rSku = String(r.product?.sku || r.sku || "").toLowerCase();
      return (rProdId && prodId && rProdId === prodId) || (rSku && sku && rSku === sku);
    });
  });

  const isAlreadyRated = Boolean(existingReview);

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_10px_30px_rgba(0,32,73,0.07)] transition hover:shadow-[0_16px_40px_rgba(0,32,73,0.12)]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-mist px-4 py-3 sm:px-5">
        <span className="font-mono text-[15px] font-extrabold tracking-wide text-navy">{order.id}</span>
        <span className="text-[12px] text-steel">{new Date(order.placedAt).toLocaleString("en-AU")}</span>
        <span className="tabular ml-auto text-[17px] font-extrabold text-ink">{formatAUD(order.total)}</span>
      </div>
      <div className="px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill order={order} />
          <span className="text-[12px] font-bold text-faint">{qty} items{order.payment ? ` · ${order.payment}` : ""}</span>
        </div>
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line">
          {shown.map((l) => (
            <li key={l.sku}>
              <Link
                to={l.slug ? `/product/${encodeURIComponent(l.slug)}` : l.sku ? `/product/${encodeURIComponent(l.sku)}` : "#"}
                className="group flex items-center gap-3 px-3 py-2.5 transition hover:bg-mist/70"
                title={`View ${l.name || l.sku}`}
              >
                <span className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-mist ring-1 ring-line transition group-hover:ring-navy">
                  <SafeImage src={imgFor(l.sku)} alt={l.name || l.sku || "Ordered product"} className="h-full w-full object-cover transition-transform group-hover:scale-105" fallbackIconSize={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-ink transition-colors group-hover:text-navy group-hover:underline">{l.qty} × {l.name}</span>
                  <span className="font-mono text-[11px] text-faint transition-colors group-hover:text-steel">{l.sku}</span>
                </span>
                <span className="tabular shrink-0 text-[13px] font-extrabold">{formatAUD(l.price * l.qty)}</span>
              </Link>
            </li>
          ))}
        </ul>
        {lines.length > 3 && (
          <button onClick={() => setOpen(!open)} className="mt-2 flex items-center gap-1 text-[13px] font-extrabold text-navy">
            {open ? "Show fewer lines" : `+ ${lines.length - 3} more lines`} <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        )}
        {open && <InlineTrack order={order} />}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5">
          {isDelivered ? (
            !isAlreadyRated ? (
              <button
                type="button"
                onClick={() => openRatingModal(ratingPayload(order))}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-gold py-2.5 text-xs sm:text-sm font-extrabold text-ink transition hover:bg-navy hover:text-white shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Star size={15} className="fill-ink text-ink group-hover:fill-white group-hover:text-white" /> Rate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openRatingModal(ratingPayload(order))}
                className="flex items-center justify-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 py-2.5 text-xs sm:text-sm font-extrabold text-emerald-800 transition hover:bg-emerald-100 shadow-xs cursor-pointer whitespace-nowrap"
                title="Click to view or edit your rating"
              >
                <CheckCircle2 size={15} className="text-emerald-600" /> {existingReview.rating}★ Rated
                {existingReview.isApproved === false && <span className="font-semibold text-amber-700">(awaiting approval)</span>}
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs sm:text-sm font-extrabold transition whitespace-nowrap shadow-xs cursor-pointer ${
                open ? "bg-navy text-white" : "bg-gold text-ink hover:bg-navy hover:text-white"
              }`}
            >
              <Truck size={15} /> {open ? "Hide" : "Track"}
            </button>
          )}
          <Link
            to={`/track?id=${order.id}`}
            className="flex items-center justify-center gap-1 rounded-lg border border-line-dark bg-white py-2.5 text-xs sm:text-sm font-extrabold text-ink shadow-xs transition hover:border-navy hover:text-navy hover:bg-mist/50 whitespace-nowrap"
          >
            <span>Details</span>
            <ArrowRight size={14} />
          </Link>
          <button
            type="button"
            onClick={() => downloadInvoice(order)}
            title="Print or Download Australian Tax Invoice"
            className="flex items-center justify-center gap-1.5 rounded-lg border border-line-dark bg-white py-2.5 text-xs sm:text-sm font-extrabold text-ink shadow-xs transition hover:border-gold hover:text-navy hover:bg-mist/50 cursor-pointer whitespace-nowrap"
          >
            <Printer size={15} />
            <span>Tax Invoice</span>
          </button>
        </div>
      </div>
    </article>
  );
}


function OrdersToolbar({ q, setQ, status, setStatus, count }) {
  return (
    <div className="grid gap-2.5 rounded-2xl border border-line bg-white p-3 shadow-sm">
      <div className="flex items-center gap-2 rounded-lg bg-mist px-3">
        <span className="grid h-10 w-6 shrink-0 place-items-center"><PackageSearch size={16} className="text-faint" /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order ID or part name…" className="h-10 min-w-0 flex-1 bg-transparent font-mono text-[13px] uppercase outline-none placeholder:normal-case placeholder:text-faint" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {["All", "Active", "Delivered", "Cancelled"].map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`rounded-md px-3 py-1.5 text-[12px] font-extrabold transition ${status === s ? "bg-ink text-white" : "bg-mist text-steel hover:text-ink"}`}>{s}</button>
        ))}
        <span className="ml-auto self-center font-mono text-[11px] font-bold text-primary">{count} ORDERS</span>
      </div>
    </div>
  );
}

export default function Orders() {
  const { orders: ctxOrders, loadMyOrders, user, openAuthModal } = useAuth();
  const [searchParams] = useSearchParams();
  const rateRef = (searchParams.get("rate") || "").toLowerCase();
  const ratePrompt = useRef({ login: false, reload: false, opened: false });

  useEffect(() => {
    loadMyOrders?.();
    const onFocus = () => loadMyOrders?.();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadMyOrders]);

  const all = useMemo(() => {
    const local = listOrders();
    if (!ctxOrders || ctxOrders.length === 0) return local;
    const map = new Map();
    ctxOrders.forEach((o) => map.set(o.id || o.ref || o.orderNumber, o));
    local.forEach((o) => {
      const key = o.id || o.ref || o.orderNumber;
      if (!map.has(key)) map.set(key, o);
    });
    return Array.from(map.values());
  }, [ctxOrders]);

  /* "Rate your parts" links in delivered-order emails land here as /orders?rate=<order number>:
     open the rating prompt for that order, after a login if needed. */
  useEffect(() => {
    const prompt = ratePrompt.current;
    if (!rateRef || prompt.opened) return;
    if (!user) {
      if (!prompt.login) {
        prompt.login = true;
        openAuthModal("login");
      }
      return;
    }
    const order = all.find((o) => [o.orderNumber, o.id, o._id].some((v) => String(v || "").toLowerCase() === rateRef));
    if (!order) {
      if (!prompt.reload) {
        prompt.reload = true;
        loadMyOrders?.(); // just logged in from the link: fetch the account's orders
      }
      return;
    }
    if (!isDeliveredOrder(order)) return;
    prompt.opened = true;
    openRatingModal(ratingPayload(order));
  }, [rateRef, user, all, openAuthModal, loadMyOrders]);

  const validOrders = useMemo(() => all.filter((o) => !isFailedOrder(o)), [all]);
  const reorder = useReorder();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const orders = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((o) => {
      const isFailed = isFailedOrder(o);
      const st = orderStatus(o);
      if (status === "Active" && (st.cancelled || isFailed || st.idx >= 3)) return false;
      if (status === "Delivered" && (st.cancelled || isFailed || st.idx < 3)) return false;
      if (status === "Cancelled" && !st.cancelled && !isFailed) return false;
      if (!needle) return true;
      const hay = `${o.id} ${(o.items || o.lines || []).map((l) => `${l.sku} ${l.name}`).join(" ")}`.toLowerCase();
      return hay.includes(needle);
    });
  }, [all, q, status]);

  return (
    <main className="bg-mist">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <p className="text-[12px] text-faint"><Link to="/" className="hover:text-navy hover:underline">Home</Link> / <span className="font-semibold text-ink">My Orders</span></p>
        <div className="mt-3 grid grid-cols-1 items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="grid content-start gap-3 lg:sticky lg:top-24">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-faint">Purchase history</p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight">My Orders</h1>
              <p className="mt-1 text-[13px] text-steel">Every order carries an inline <span className="font-bold text-ink">Track</span> button. No need to leave this list.</p>
            </div>
            <OrdersToolbar q={q} setQ={setQ} status={status} setStatus={setStatus} count={validOrders.length} />
            <div className="flex flex-wrap gap-2 text-[13px] font-bold">
              <Link to="/track" className="flex-1 whitespace-nowrap rounded-lg border border-ink bg-white px-4 py-2.5 text-center transition hover:bg-ink hover:text-white">Track by ID</Link>
              <Link to="/returns" className="flex-1 whitespace-nowrap rounded-lg border border-line-dark bg-white px-4 py-2.5 text-center transition hover:border-navy hover:text-navy">Returns</Link>
            </div>
          </aside>
          <div>
            {orders.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-line-dark bg-white p-10 text-center">
                <p className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mist"><PackageSearch size={24} className="text-faint" /></p>
                <p className="mt-3 text-[16px] font-extrabold">{all.length === 0 ? "No orders yet" : "No orders match that filter"}</p>
                <p className="mx-auto mt-1 max-w-xs text-sm text-steel">{all.length === 0 ? "Your placed orders will appear here with live status and one-tap tracking." : "Try a different order ID or status filter."}</p>
                <Link to="/shop" className="mt-5 inline-block rounded-lg bg-gold px-6 py-2.5 text-sm font-extrabold text-ink transition hover:bg-ink hover:text-white">Shop All Products</Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">{orders.map((o) => <OrderCard key={o.id} order={o} onReorder={reorder} />)}</div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function SavedAddressSection({ user, updateProfile }) {
  const { notify } = useNotification();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const { data: addressData, refetch: refetchAddresses } = useQuery({
    queryKey: ["user-addresses", user?.id || user?._id],
    queryFn: async () => {
      if (!user) return [];
      try {
        const res = await apiClient.get("/addresses");
        return res?.data?.addresses || [];
      } catch {
        return [];
      }
    },
    enabled: !!user,
  });

  const savedAddress = useMemo(() => {
    if (!user) return null;
    const defaultFromApi = addressData?.find?.((a) => a.isDefault) || addressData?.[0];
    const candidate = defaultFromApi || user.shippingAddress || user.address;
    if (candidate && (candidate.addressLine1 || candidate.address || candidate.streetAddress)) {
      return {
        name: candidate.fullName || candidate.name || user.name || "",
        phone: candidate.phone || user.phone || "",
        email: candidate.email || user.email || "",
        company: candidate.companyName || user.companyName || candidate.company || "",
        address: candidate.addressLine1 || candidate.address || candidate.streetAddress || "",
        suburb: candidate.suburbOrCity || candidate.suburb || "",
        state: candidate.state || "VIC",
        postcode: candidate.postalCode || candidate.postcode || "",
        notes: candidate.deliveryInstructions || candidate.notes || "",
      };
    }
    return null;
  }, [user, addressData]);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    company: "",
    address: "",
    suburb: "",
    state: "VIC",
    postcode: "",
    notes: "",
  });

  useEffect(() => {
    if (savedAddress) {
      setForm({
        name: savedAddress.name || user?.name || "",
        phone: savedAddress.phone || user?.phone || "",
        email: savedAddress.email || user?.email || "",
        company: savedAddress.company || user?.company || "",
        address: savedAddress.address || "",
        suburb: savedAddress.suburb || "",
        state: savedAddress.state || "VIC",
        postcode: savedAddress.postcode || "",
        notes: savedAddress.notes || "",
      });
    } else if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || "",
        phone: prev.phone || user.phone || "",
        email: prev.email || user.email || "",
        company: prev.company || user.company || "",
      }));
    }
  }, [savedAddress, user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim() || !form.suburb.trim() || !form.postcode.trim()) {
      notify.info({
        title: "Required Fields Missing",
        message: "Please fill in full name, phone, street address, suburb and postcode.",
        sound: false,
      });
      return;
    }

    setSaving(true);
    try {
      const res = await updateProfile({
        shippingAddress: { ...form },
        address: { ...form },
      });
      if (res?.ok !== false) {
        notify.success({
          kicker: "PROFILE UPDATED",
          title: "Address Saved",
          message: "Your delivery address has been saved and will pre-fill at checkout.",
          icon: "login",
          sound: true,
        });
        await refetchAddresses();
        setIsEditing(false);
      } else {
        notify.info({ title: "Could not save", message: res?.msg || "Failed to update address." });
      }
    } catch (err) {
      notify.info({ title: "Error", message: err.message || "Failed to save address." });
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "w-full rounded-lg border border-line-dark bg-white px-3.5 py-2.5 text-sm outline-none placeholder:text-faint transition focus:border-navy focus:ring-2 focus:ring-gold/30";

  if (!user) return null;

  return (
    <div className="mb-6 rounded-2xl border border-line bg-white p-5 shadow-[0_10px_30px_rgba(0,32,73,0.07)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold/20 text-navy">
            <MapPin size={18} />
          </span>
          <div>
            <h3 className="text-[15px] font-extrabold text-ink">Saved Delivery Address</h3>
            <p className="text-xs text-steel">Pre-fills automatically during checkout</p>
          </div>
        </div>

        {savedAddress && !isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line-dark bg-white px-3 py-1.5 text-xs font-bold text-navy transition hover:bg-mist cursor-pointer"
          >
            <Edit2 size={13} />
            <span>Edit Address</span>
          </button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="mt-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-bold text-steel">
              {savedAddress ? "Update your saved delivery address:" : "Enter your delivery address:"}
            </p>
            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <CheckCircle2 size={12} /> Syncs to your account
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full name"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Phone (04XX XXX XXX) *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Mobile number"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Company Name (Optional)</label>
              <input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="Company / Fleet name"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Email (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email for dispatch updates"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Street Address *</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Street address (e.g. 18-24 National Boulevard)"
                className={inputCls}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Suburb *</label>
              <input
                required
                value={form.suburb}
                onChange={(e) => setForm({ ...form, suburb: e.target.value })}
                placeholder="Suburb / City"
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">State *</label>
                <ThemeSelect
                  value={form.state}
                  onChange={(v) => setForm({ ...form, state: v })}
                  options={STATES}
                  label="State"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Postcode *</label>
                <input
                  required
                  value={form.postcode}
                  onChange={(e) => setForm({ ...form, postcode: digits(e.target.value).slice(0, 4) })}
                  placeholder="3061"
                  maxLength={4}
                  className={`h-11 ${inputCls}`}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-steel">Delivery Notes (Optional)</label>
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. Forklift on site, gate code or warehouse bay"
                className={inputCls}
              />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2">
            {savedAddress && (
              <button
                type="button"
                disabled={saving}
                onClick={() => setIsEditing(false)}
                className="rounded-lg border border-line-dark px-4 py-2 text-xs font-bold text-steel hover:bg-mist cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-5 py-2 text-xs font-extrabold text-ink transition hover:bg-navy hover:text-white disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              <span>{saving ? "Saving…" : "Save Address"}</span>
            </button>
          </div>
        </form>
      ) : savedAddress ? (
        <div className="mt-4">
          <div className="rounded-xl border border-line bg-mist/60 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-faint">Recipient & Contact</span>
                <p className="mt-1 text-sm font-extrabold text-ink">{savedAddress.name || user.name}</p>
                {savedAddress.company && (
                  <p className="text-xs font-semibold text-steel flex items-center gap-1.5 mt-1">
                    <Building2 size={13} className="text-navy shrink-0" /> {savedAddress.company}
                  </p>
                )}
                {savedAddress.phone && (
                  <p className="text-xs text-steel flex items-center gap-1.5 mt-1">
                    <Phone size={13} className="text-navy shrink-0" /> {savedAddress.phone}
                  </p>
                )}
                {savedAddress.email && (
                  <p className="text-xs text-steel flex items-center gap-1.5 mt-1">
                    <Mail size={13} className="text-navy shrink-0" /> {savedAddress.email}
                  </p>
                )}
              </div>

              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-faint">Delivery Address</span>
                <p className="mt-1 text-sm font-bold text-ink">{savedAddress.address}</p>
                <p className="text-sm font-semibold text-steel">
                  {savedAddress.suburb}, {savedAddress.state} {savedAddress.postcode}
                </p>
                <p className="text-xs text-faint mt-0.5">Australia</p>
              </div>
            </div>

            {savedAddress.notes && (
              <div className="mt-3 border-t border-line/60 pt-2.5 text-xs text-steel">
                <span className="font-extrabold text-ink">Delivery instructions:</span> {savedAddress.notes}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border-2 border-dashed border-line-dark bg-mist/40 p-6 text-center">
          <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-white text-faint shadow-xs">
            <MapPin size={20} />
          </span>
          <h4 className="mt-2 text-sm font-extrabold text-ink">No delivery address saved yet</h4>
          <p className="mx-auto mt-0.5 max-w-sm text-xs text-steel">
            Save your primary workshop or delivery address for fast 1-click checkout.
          </p>
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-gold px-4 py-2 text-xs font-extrabold text-ink transition hover:bg-navy hover:text-white cursor-pointer"
          >
            <Plus size={14} />
            <span>Add Delivery Address</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function ProfileBody() {
  const { user, logout, openAuthModal, updateProfile, orders: ctxOrders, loadMyOrders } = useAuth();

  useEffect(() => {
    loadMyOrders?.();
    const onFocus = () => loadMyOrders?.();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadMyOrders]);

  const all = useMemo(() => {
    const local = listOrders();
    if (!ctxOrders || ctxOrders.length === 0) return local;
    const map = new Map();
    ctxOrders.forEach((o) => map.set(o.id || o.ref || o.orderNumber, o));
    local.forEach((o) => {
      const key = o.id || o.ref || o.orderNumber;
      if (!map.has(key)) map.set(key, o);
    });
    return Array.from(map.values());
  }, [ctxOrders]);

  const validOrders = useMemo(() => all.filter((o) => !isFailedOrder(o)), [all]);
  const reorder = useReorder();
  const [q, setQ] = useState("");
  const orders = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return all;
    return all.filter((o) => `${o.id} ${(o.items || o.lines || []).map((l) => `${l.sku} ${l.name}`).join(" ")}`.toLowerCase().includes(needle));
  }, [all, q]);

  return (
    <main className="bg-mist">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <p className="text-[12px] text-faint"><Link to="/" className="hover:text-navy hover:underline">Home</Link> / <span className="font-semibold text-ink">Profile</span></p>
        <div className="mt-3 grid grid-cols-1 items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="grid content-start gap-3 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-line bg-white p-5 text-center shadow-[0_10px_30px_rgba(0,32,73,0.07)]">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-navy text-2xl font-extrabold text-white">{(user?.name || "G")[0].toUpperCase()}</span>
              <h1 className="mt-2 truncate text-xl font-extrabold tracking-tight text-ink">{user ? user.name : "Guest Trader"}</h1>
              <p className="truncate text-[13px] text-steel">{user?.email || "Log in for trade pricing and order history."}{user?.company ? ` · ${user.company}` : ""}</p>
              <span className="mt-2 inline-block text-xs font-extrabold text-primary">
                {all.length} {all.length === 1 ? "ORDER" : "ORDERS"}
              </span>
              {user && <button onClick={logout} className="mt-3 w-full rounded-lg border border-line-dark py-2 text-sm font-bold text-steel transition hover:border-navy hover:text-navy">Logout</button>}
            </div>

            {!user && (
              <div className="rounded-2xl border border-gold bg-gold/15 p-4 text-center">
                <p className="text-[13px] text-steel"><span className="font-extrabold text-ink">Log in or create an account</span> to sync orders to your email across devices.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => openAuthModal("login")} className="rounded-lg bg-ink py-2 text-sm font-bold text-white hover:bg-navy">Login</button>
                  <button type="button" onClick={() => openAuthModal("signup")} className="rounded-lg bg-gold py-2 text-sm font-bold text-ink hover:bg-ink hover:text-white">Sign up</button>
                </div>
              </div>
            )}

            <div className="grid gap-2">
              <Link to="/orders" className="rounded-lg border border-ink bg-white py-2 text-center text-[13px] font-bold transition hover:bg-ink hover:text-white">All Orders</Link>
              <Link to="/track" className="rounded-lg border border-ink bg-white py-2 text-center text-[13px] font-bold transition hover:bg-ink hover:text-white">Track Order</Link>
              <Link to="/returns" className="rounded-lg border border-ink bg-white py-2 text-center text-[13px] font-bold transition hover:bg-ink hover:text-white">Returns Policy</Link>
            </div>
          </aside>

          <div>
            {/* SAVED DELIVERY ADDRESS */}
            <SavedAddressSection user={user} updateProfile={updateProfile} />

            <div className="flex flex-wrap items-center gap-3">
              <h2 className="flex items-center gap-2 text-xl font-extrabold"><Package size={19} className="text-gold" /> All orders</h2>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter orders…" className="h-10 min-w-0 flex-1 rounded-lg border border-line-dark bg-white px-3 font-mono text-[13px] uppercase outline-none placeholder:normal-case placeholder:text-faint focus:border-gold sm:max-w-xs" />
            </div>
            <div className="mt-3">
              {orders.length === 0
                ? <p className="rounded-2xl border border-line bg-white p-6 text-sm text-steel">No orders on this device yet. <Link to="/shop" className="font-bold text-navy underline">Shop now</Link>.</p>
                : <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">{orders.map((o) => <OrderCard key={o.id} order={o} onReorder={reorder} />)}</div>}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
