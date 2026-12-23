import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Printer, Truck, Loader2 } from "lucide-react";
import { formatAUD } from "../data/products";
import { downloadInvoice, hasInvoiceAmounts, openInvoice } from "../utils/invoice";
import { useCompany } from "../store/site";
import { findOrder, isFailedOrder, mergeTracking } from "../utils/orders";
import { useSite } from "../store/site";
import { useCart } from "../store/cart";
import { api, API_ON, normaliseOrder } from "../lib/api";
import { apiClient } from "../api/client";
import { trackPurchase } from "../utils/tracking";

export default function OrderSuccess() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const navigate = useNavigate();
  const { settings } = useSite();
  const COMPANY = useCompany();
  const { clear } = useCart();
  const [order, setOrder] = useState(() => findOrder(id));
  const [loading, setLoading] = useState(!order);
  const clearedRef = useRef(false);

  useEffect(() => {
    // Clear the cart once the order is real: paid / confirmed, or a method that settles later
    // (bank transfer, pay on pickup, trade terms). An unpaid card order keeps its cart so the
    // customer can go back and pay.
    if (clearedRef.current || !order) return;
    const confirmed = ["PAID", "AUTHORIZED"].includes(order.paymentStatus) || order.status === "Confirmed";
    const byCard = /card/i.test(order.payment || "");
    if (confirmed || (!byCard && !isFailedOrder(order))) {
      clearedRef.current = true;
      clear();
    }
  }, [order, clear]);

  // Google Ads / GA4 purchase conversion, once the order has loaded (card orders only once paid).
  useEffect(() => {
    if (loading || !order || isFailedOrder(order)) return;
    trackPurchase(order);
  }, [order, loading]);

  useEffect(() => {
    let active = true;

    async function initOrder() {
      let resolvedOrder = null;

      if (sessionId && API_ON) {
        try {
          const verifyRes = await api.get(`/payments/verify-session?sessionId=${encodeURIComponent(sessionId)}`);
          if (active && verifyRes?.paid) {
            resolvedOrder = verifyRes.order
              ? normaliseOrder(verifyRes.order)
              : { paymentStatus: "PAID", status: "Confirmed" };

            setOrder((prev) => (prev ? { ...prev, ...resolvedOrder, paymentStatus: "PAID", status: "Confirmed" } : resolvedOrder));

            // Sync updated PAID status to local storage
            try {
              const raw = localStorage.getItem("aurex_orders");
              if (raw) {
                const list = JSON.parse(raw);
                const targetId = id || verifyRes.orderNumber;
                const idx = list.findIndex((o) => (o.id || o.ref || o.orderNumber) === targetId);
                if (idx !== -1) {
                  list[idx] = { ...list[idx], paymentStatus: "PAID", status: "Confirmed" };
                  localStorage.setItem("aurex_orders", JSON.stringify(list));
                }
              }
              const guestRaw = localStorage.getItem("aurex_guest_orders");
              if (guestRaw) {
                const guestList = JSON.parse(guestRaw);
                const targetId = id || verifyRes.orderNumber;
                const idx = guestList.findIndex((o) => (o.id || o.ref || o.orderNumber) === targetId);
                if (idx !== -1) {
                  guestList[idx] = { ...guestList[idx], paymentStatus: "PAID", status: "Confirmed" };
                  localStorage.setItem("aurex_guest_orders", JSON.stringify(guestList));
                }
              }
            } catch {}
          }
        } catch {}
      }

      if (id && API_ON) {
        setLoading(true);
        try {
          const guestEmail = localStorage.getItem("aurex_last_guest_email") || searchParams.get("email");
          const emailParam = guestEmail ? `?email=${encodeURIComponent(guestEmail)}` : "";
          const sessionParam = sessionId ? `${emailParam ? '&' : '?'}sessionId=${encodeURIComponent(sessionId)}` : "";
          const res = await api.get(`/orders/${encodeURIComponent(id)}${emailParam}${sessionParam}`);
          const live = res?.order || res?.data?.order;
          if (live && active) {
            const normalised = normaliseOrder(live);
            setOrder((prev) => ({
              ...normalised,
              // If already marked PAID via session verify, preserve PAID
              paymentStatus: prev?.paymentStatus === "PAID" ? "PAID" : normalised.paymentStatus,
              status: prev?.status === "Confirmed" ? "Confirmed" : normalised.status
            }));
            setLoading(false);
            return;
          }
        } catch {
          try {
            const res2 = await api.get(`/orders/track/${encodeURIComponent(id)}`);
            const live2 = res2?.order || res2?.data?.order;
            if (live2 && active) {
              const normalised2 = normaliseOrder(live2);
              setOrder((prev) => ({
                ...mergeTracking(prev, normalised2),
                paymentStatus: prev?.paymentStatus || normalised2.paymentStatus,
                status: prev?.status || normalised2.status
              }));
            }
          } catch {}
        } finally {
          if (active) setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }

    initOrder();
    return () => {
      active = false;
    };
  }, [id, sessionId]);
  const printInvoice = async () => {
    if (hasInvoiceAmounts(order)) return downloadInvoice(order);
    // Only the price-less tracking view loaded: the Track page can ask for the checkout email.
    if ((await openInvoice({ ...order, id })) !== "ok") navigate(`/track?id=${encodeURIComponent(id)}`);
  };
  // An order is only "paid" once staff or the card gateway say so.
  const paid = ["PAID", "AUTHORIZED"].includes(order?.paymentStatus);
  // The public tracking view has no payment or price details: say nothing about either.
  const hasReceipt = hasInvoiceAmounts(order);
  const awaitingPayment = hasReceipt && !paid;
  const byTransfer = awaitingPayment && /bank|transfer/i.test(order.payment || "");
  const { data: payConfig, isLoading: bankLoading } = useQuery({
    queryKey: ["payment-config"],
    queryFn: () => apiClient.get("/payments/config").then((r) => r?.data || {}),
    staleTime: 5 * 60 * 1000,
    enabled: byTransfer,
  });
  // Only ever show the account the server gives us; never a built-in copy that could be out of date.
  const bank = payConfig?.directBankTransfer;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-2xl border border-line bg-white p-6 text-center shadow-[0_16px_40px_rgba(0,32,73,0.08)]">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-md bg-green-50 ring-1 ring-green-200"><CheckCircle2 size={32} className="text-green-700" /></span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">{paid ? "Order locked in" : "Order received"}</h1>
        <p className="mt-1 text-sm text-steel">
          {byTransfer ? "We pack and dispatch as soon as your transfer lands. Keep your order ID for tracking."
            : awaitingPayment ? "Pay when you collect from the Campbellfield counter. Keep your order ID for tracking."
            : paid ? "Order confirmed. Allocated for warehouse packing."
            : "Keep your order ID. Track this order to see its latest status."}
        </p>
        <p className="mt-3 font-mono text-xl font-extrabold text-navy">{id}</p>
        {hasReceipt && (order.isGuest || !order.user) && (
          <p className="mt-2 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 inline-block">
            ✓ <strong>Guest Order Saved:</strong> Saved to this browser for live tracking anytime without logging in.
          </p>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Link to={`/track?id=${id}`} className="rounded-lg bg-gold px-6 py-2.5 text-sm font-extrabold text-ink transition-colors hover:bg-navy hover:text-white">Track this order →</Link>
          <button onClick={printInvoice} className="flex items-center gap-2 rounded-lg border border-line-dark px-6 py-2.5 text-sm font-bold text-steel transition-colors hover:border-navy hover:text-navy"><Printer size={15} /> Print Tax Invoice</button>
          <Link to="/shop" className="rounded-lg border border-line-dark px-6 py-2.5 text-sm font-bold text-steel transition-colors hover:border-navy hover:text-navy">Keep shopping</Link>
        </div>
      </div>
      {loading ? (
        <div className="mt-5 flex items-center justify-center gap-2 rounded-md border border-line bg-mist p-8 text-sm font-semibold text-steel">
          <Loader2 className="animate-spin text-navy" size={18} />
          <span>Retrieving official tax invoice details…</span>
        </div>
      ) : hasReceipt ? (

        <>
        {byTransfer && (
          <div className="mt-5 rounded-md border border-gold bg-gold/15 p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink">How to pay</p>
            <p className="mt-1 text-sm text-steel">
              Transfer <strong className="tabular text-ink">{formatAUD(order.total)}</strong> and use your order ID <strong className="font-mono text-ink">{order.id}</strong> as the reference.
            </p>
            {bankLoading ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-steel"><Loader2 className="animate-spin text-navy" size={14} /> Loading our bank details…</p>
            ) : bank?.accountNumber ? (
              <dl className="tabular mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-3 sm:block"><dt className="text-steel">Account name</dt><dd className="font-bold">{bank.accountName}</dd></div>
                <div className="flex justify-between gap-3 sm:block"><dt className="text-steel">Bank</dt><dd className="font-bold">{bank.bankName}</dd></div>
                <div className="flex justify-between gap-3 sm:block"><dt className="text-steel">BSB</dt><dd className="font-mono font-bold">{bank.bsbOrRouting}</dd></div>
                <div className="flex justify-between gap-3 sm:block"><dt className="text-steel">Account number</dt><dd className="font-mono font-bold">{bank.accountNumber}</dd></div>
              </dl>
            ) : (
              <p className="mt-2 text-sm text-steel">For our bank details, call <a href={COMPANY.phoneHref} className="font-bold text-navy underline">{COMPANY.phone}</a>.</p>
            )}
          </div>
        )}
        <div className="mt-5 rounded-md border border-line bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-faint">Tax Invoice</p>
              <p className="mt-1 text-lg font-extrabold">Aurex Truck Parts Australia</p>
              <p className="font-mono text-[11px] text-faint">{settings.legalName || COMPANY.legalName || "Aurex Panels Pty Limited"} · {settings.abn || COMPANY.abn || "ABN 47 670 781 254"}</p>
            </div>
            <div className="text-right text-[13px] text-steel">
              <p className="font-mono font-bold text-ink">{order.id}</p>
              <p>{new Date(order.placedAt).toLocaleString("en-AU")}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-faint">Billed / deliver to</p>
              <p className="mt-1 font-bold">{order.address?.name}</p>
              <p className="text-steel">{order.address?.address}, {order.address?.suburb} {order.address?.state} {order.address?.postcode}</p>
              <p className="text-steel">{order.address?.phone} . {order.address?.email}</p>
              {order.address?.notes && <p className="mt-1 text-steel">Notes: {order.address.notes}</p>}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-faint">Freight + payment</p>
              <p className="mt-1 font-bold">{order.shipping}</p>
              <p className="text-steel">{order.payment}</p>
              <p className="mt-1 flex items-center gap-1.5 text-steel"><Truck size={14} className="text-green-600" /> {order.status}</p>
            </div>
          </div>
          <div className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            {(order.items || order.lines || []).map((l) => (
              <p key={l.sku} className="flex justify-between gap-3"><span>{l.qty} × {l.name} <span className="font-mono text-[11px] text-faint">{l.sku}</span></span><span className="tabular shrink-0 font-bold">{formatAUD(l.price * l.qty)}</span></p>
            ))}
          </div>
          <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
            <p className="flex justify-between text-steel"><span>Subtotal</span><span className="tabular font-bold text-ink">{formatAUD(order.subtotal)}</span></p>
            {order.discount > 0 && <p className="flex justify-between text-green-700"><span>Promo{order.promoCode ? ` (${order.promoCode})` : ""}</span><span className="tabular font-bold">−{formatAUD(order.discount)}</span></p>}
            <p className="flex justify-between text-steel"><span>Freight</span><span className="tabular font-bold text-ink">{order.shippingFee === 0 ? "FREE" : formatAUD(order.shippingFee)}</span></p>
            <p className="flex justify-between text-steel"><span>GST included (10%)</span><span className="tabular font-bold text-ink">{formatAUD(order.pricing?.tax ?? order.total / 11)}</span></p>
            <p className="tabular flex justify-between pt-1 text-lg font-extrabold"><span>{paid ? "Total paid" : "Total due"}</span><span>{formatAUD(order.total)}</span></p>
          </div>
        </div>
        </>
      ) : (
        <p className="mt-5 rounded-md border border-line bg-mist p-5 text-center text-sm text-steel">Your receipt isn't saved on this device. Choose “Print Tax Invoice” and enter the email used at checkout to open it.</p>
      )}
      <p className="mt-4 text-center text-[13px] text-steel">Questions? <Link to="/contact" className="font-bold text-navy underline">Contact the counter</Link></p>
    </main>
  );
}
