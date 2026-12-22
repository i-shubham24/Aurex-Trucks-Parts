import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, RefreshCw, Loader2, CheckCircle2, Clock, Truck, XCircle, Printer, ExternalLink, AlertCircle, FileDown, Package } from "lucide-react";
import { formatAUD } from "../../data/products";
import { ORDER_STATUSES } from "../../utils/orders";
import { downloadInvoice } from "../../utils/invoice";
import { AdminTitle, Empty, Modal } from "./AdminLayout";
import {
  updateAdminOrderStatusApi,
  getOrderTransdirectQuotesApi,
  bookOrderTransdirectApi,
  refreshOrderTransdirectApi,
  downloadOrderTransdirectLabelApi,
} from "../../api/endpoints/admin.api";
import { ADMIN_QUERY_KEYS, useAdminOrders } from "../../hooks/api/useAdminData";
import { useNotification } from "../../store/notification";

const STATUS_FILTERS = [
  "All",
  "Confirmed",
  "Packed",
  "Dispatched",
  "Delivered",
  "Pending payment",
  "Payment failed",
  "Cancelled",
];

export const getCanonicalStatus = (o) => {
  const raw = o.status || o.orderStatus || "";
  if (raw === "Packed in Campbellfield VIC") return "Confirmed";
  if (raw === "Courier booked" || raw === "In transit") return "Dispatched";
  return raw || "Pending payment";
};

// Status as preselected in the Manage modal (also what "unchanged" is compared against).
const manageStatusOf = (order) => {
  const raw = order.status || order.orderStatus || "Confirmed";
  if (raw === "Packed in Campbellfield VIC") return "Confirmed";
  if (raw === "Courier booked" || raw === "In transit") return "Dispatched";
  return raw;
};

// The API flattens `shipping` to its method label and returns courier details at the top
// level; older payloads nested them under `shipping`.
const carrierOf = (order) => order?.carrier || order?.shipping?.carrier || "";
const trackingOf = (order) => order?.trackingNumber || order?.shipping?.trackingNumber || "";
// Transdirect fields live at the top level of normalised orders, or under shipping on raw ones.
const tdField = (order, key) => order?.[key] ?? order?.shipping?.[key];
const courierName = (key = "") =>
  String(key)
    .split("_")
    .filter(Boolean)
    .map((w) => (/^(tnt|dhl|ups|fedex)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
const shippingLabelOf = (order) =>
  (typeof order?.shipping === "string" ? order.shipping : order?.shipping?.shippingMethod) || "Standard road freight";

export default function Orders() {
  const { notify } = useNotification();
  const queryClient = useQueryClient();
  const { data: ordersData, isLoading, isFetching, error: ordersError, refetch } = useAdminOrders();
  const orders = ordersData?.orders || [];
  const loading = isLoading && !ordersData;
  const setOrders = (updater) => {
    queryClient.setQueryData(ADMIN_QUERY_KEYS.orders(), (prev) => {
      const prevOrders = prev?.orders || [];
      const nextOrders = typeof updater === "function" ? updater(prevOrders) : updater;
      return { ...(prev || {}), orders: nextOrders, total: nextOrders.length };
    });
    queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.dashboard() });
  };
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [targetStatus, setTargetStatus] = useState("");
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [note, setNote] = useState("");
  const [tdQuotes, setTdQuotes] = useState([]);
  const [tdBookingId, setTdBookingId] = useState("");
  const [tdSelectedCourier, setTdSelectedCourier] = useState("");
  const [tdPickupDate, setTdPickupDate] = useState("");
  const [tdTailgate, setTdTailgate] = useState(false);
  const [tdTotalWeight, setTdTotalWeight] = useState(0);
  const [tdLoadingQuotes, setTdLoadingQuotes] = useState(false);
  const [tdBooking, setTdBooking] = useState(false);
  const [tdRefreshing, setTdRefreshing] = useState(false);
  const [tdDownloadingLabel, setTdDownloadingLabel] = useState("");
  const [tdError, setTdError] = useState("");

  const loadOrders = async () => {
    try {
      const res = await refetch();
      if (res.error) throw res.error;
    } catch (err) {
      console.error("[admin-orders] Error loading orders:", err);
      notify.error({
        title: "Could not load orders",
        message: err?.message || "Failed to fetch orders from backend.",
      });
    }
  };

  const statusCounts = useMemo(() => {
    const counts = { All: orders.length };
    STATUS_FILTERS.forEach((s) => {
      if (s !== "All") counts[s] = 0;
    });

    orders.forEach((o) => {
      const canonical = getCanonicalStatus(o);
      counts[canonical] = (counts[canonical] || 0) + 1;
    });
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return orders.filter((o) => {
      const canonical = getCanonicalStatus(o);
      if (statusFilter !== "All" && canonical !== statusFilter) return false;
      if (!needle) return true;

      const itemsStr = (o.items || o.lines || []).map((l) => `${l.sku || ""} ${l.name || ""}`).join(" ");
      const haystack = `${o.id || o.ref || ""} ${o.email || ""} ${o.address?.name || ""} ${itemsStr}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [orders, q, statusFilter]);

  const openManage = (order) => {
    setSelectedOrder(order);
    setTargetStatus(manageStatusOf(order));
    setCarrier(carrierOf(order));
    setTrackingNumber(trackingOf(order));
    setNote("");
    setTdQuotes([]);
    setTdBookingId(order.transdirectBookingId || order.shipping?.transdirectBookingId || "");
    setTdSelectedCourier(order.transdirectCourier || order.shipping?.transdirectCourier || "");
    setTdPickupDate(order.transdirectPickupDate || order.shipping?.transdirectPickupDate || "");
    // null = let the server apply the checkout rule (heavy/long freight without a forklift needs a tail-lift).
    setTdTailgate(null);
    setTdTotalWeight(order.pricing?.totalWeightKg || 0);
    setTdError("");
  };

  const handleFetchTransdirectQuotes = async () => {
    if (!selectedOrder) return;
    const orderRef = selectedOrder.id || selectedOrder.ref || selectedOrder.orderNumber;
    setTdLoadingQuotes(true);
    setTdError("");
    try {
      const res = await getOrderTransdirectQuotesApi(orderRef, tdTailgate === null ? {} : { tailgateDelivery: tdTailgate });
      // "demo" is Transdirect's test courier: never something to book for a real order.
      res.quotes = (res.quotes || []).filter((q) => q.courier !== "demo");
      setTdQuotes(res.quotes);
      setTdBookingId(String(res.bookingId || ""));
      setTdTotalWeight(res.totalWeightKg || 0);
      setTdTailgate(Boolean(res.tailgateDelivery));
      if (res.quotes?.length) {
        // Pre-select the courier the customer paid for at checkout, if it is still quoting.
        const paidCourier = selectedOrder.transdirectCourier || selectedOrder.shipping?.transdirectCourier || "";
        const first = res.quotes.find((q) => q.courier === paidCourier) || res.quotes[0];
        setTdSelectedCourier(first.courier);
        setTdPickupDate(first.pickupDates?.[0] || "");
      } else {
        setTdError("No couriers returned for this destination/package dimensions.");
      }
      if (res.order) {
        setOrders((prev) => prev.map((o) => ((o.id || o.ref) === orderRef ? { ...o, ...res.order } : o)));
        setSelectedOrder((prev) => (prev ? { ...prev, ...res.order } : null));
      }
    } catch (err) {
      setTdError(err.message || "Could not fetch Transdirect quotes.");
    } finally {
      setTdLoadingQuotes(false);
    }
  };

  const handleBookTransdirect = async () => {
    if (!selectedOrder || !tdBookingId || !tdSelectedCourier) return;
    const picked = tdQuotes.find((q) => q.courier === tdSelectedCourier);
    const orderRef = selectedOrder.id || selectedOrder.ref || selectedOrder.orderNumber;
    if (
      !window.confirm(
        `Confirm Transdirect booking #${tdBookingId} with ${picked?.service || tdSelectedCourier}${picked ? ` (${formatAUD(picked.total)})` : ""}?`
      )
    ) {
      return;
    }
    setTdBooking(true);
    setTdError("");
    try {
      const updated = await bookOrderTransdirectApi(orderRef, {
        bookingId: tdBookingId,
        courier: tdSelectedCourier,
        pickupDate: tdPickupDate || undefined,
        service: picked?.service,
        quotedTotal: picked?.total,
      });
      setOrders((prev) => prev.map((o) => ((o.id || o.ref) === orderRef ? { ...o, ...updated } : o)));
      setSelectedOrder((prev) => (prev ? { ...prev, ...updated } : null));
      setCarrier(carrierOf(updated));
      setTrackingNumber(trackingOf(updated));
      setTargetStatus(manageStatusOf(updated));
      notify.success({
        title: "Transdirect Courier Booked",
        message: `Booked ${carrierOf(updated)} (${trackingOf(updated) || `Booking #${tdBookingId}`}).`,
      });
    } catch (err) {
      setTdError(err.message || "Failed to confirm Transdirect booking.");
    } finally {
      setTdBooking(false);
    }
  };

  const handleDownloadLabel = async (format) => {
    if (!selectedOrder) return;
    const orderRef = selectedOrder.id || selectedOrder.ref || selectedOrder.orderNumber;
    setTdDownloadingLabel(format);
    setTdError("");
    try {
      await downloadOrderTransdirectLabelApi(orderRef, format);
    } catch (err) {
      setTdError(err.message || "Label is not ready yet. Please try again in a few seconds.");
    } finally {
      setTdDownloadingLabel("");
    }
  };

  const handleRefreshTransdirect = async () => {
    if (!selectedOrder) return;
    const orderRef = selectedOrder.id || selectedOrder.ref || selectedOrder.orderNumber;
    setTdRefreshing(true);
    setTdError("");
    try {
      const updated = await refreshOrderTransdirectApi(orderRef);
      setOrders((prev) => prev.map((o) => ((o.id || o.ref) === orderRef ? { ...o, ...updated } : o)));
      setSelectedOrder((prev) => (prev ? { ...prev, ...updated } : null));
      if (trackingOf(updated)) setTrackingNumber(trackingOf(updated));
      if (updated.transdirectPickupDate) setTdPickupDate(updated.transdirectPickupDate);
      notify.success({
        title: "Transdirect Status Updated",
        message: updated.transdirectStatus
          ? `Booking status: ${String(updated.transdirectStatus).replace(/_/g, " ")}.`
          : "Booking details refreshed.",
      });
    } catch (err) {
      setTdError(err.message || "Could not refresh Transdirect booking status.");
    } finally {
      setTdRefreshing(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder) return;
    // Every status call re-sends the customer's status email, so skip no-op saves and
    // confirm the ones that would re-send it or cancel the order.
    const statusChanged = targetStatus !== manageStatusOf(selectedOrder);
    const detailsChanged =
      carrier.trim() !== carrierOf(selectedOrder) ||
      trackingNumber.trim() !== trackingOf(selectedOrder) ||
      Boolean(note.trim());
    if (!statusChanged && !detailsChanged) {
      notify.info({
        title: "No Changes",
        message: `Order is already "${targetStatus}". Nothing was sent.`,
      });
      return;
    }
    if (
      !statusChanged &&
      !window.confirm(
        `The status is still "${targetStatus}". Saving the carrier, tracking or note re-sends this status update, which can email the customer again. Continue?`
      )
    ) {
      return;
    }
    if (
      statusChanged &&
      targetStatus === "Cancelled" &&
      !window.confirm(`Change order ${selectedOrder.id || selectedOrder.ref} to Cancelled?`)
    ) {
      return;
    }

    setUpdating(true);
    try {
      const orderRef = selectedOrder.id || selectedOrder.ref || selectedOrder.orderNumber;
      const updated = await updateAdminOrderStatusApi(orderRef, {
        status: targetStatus,
        carrier: carrier.trim(),
        trackingNumber: trackingNumber.trim(),
        note: note.trim() || undefined,
      });

      setOrders((prev) =>
        prev.map((o) => ((o.id || o.ref) === orderRef ? { ...o, ...updated, status: targetStatus, orderStatus: targetStatus } : o))
      );
      setSelectedOrder((prev) => (prev ? { ...prev, ...updated, status: targetStatus, orderStatus: targetStatus } : null));

      notify.success({
        title: "Order Fulfilment Updated",
        message: `Order #${orderRef} marked as "${targetStatus}".`,
      });
      setSelectedOrder(null);
    } catch (err) {
      console.error("[admin-orders] Update error:", err);
      notify.error({
        title: "Update Failed",
        message: err.message || "Could not update order status.",
      });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div>
      <AdminTitle
        kicker="Sales & Fulfilment"
        title={`Customer Orders (${orders.length})`}
        right={
          <button
            onClick={loadOrders}
            disabled={isFetching}
            className="flex items-center gap-1.5 rounded-lg border border-line-dark bg-white px-3.5 py-2 text-xs font-bold text-steel hover:border-navy hover:text-navy disabled:opacity-50"
          >
            <RefreshCw size={14} className={isFetching ? "animate-spin text-navy" : ""} />
            <span>{isFetching ? "Updating…" : "Refresh"}</span>
          </button>
        }
      />

      {/* Status Filter Pills & Search Toolbar */}
      <div className="mb-5 space-y-3">
        {/* Horizontal scrollable Status Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {STATUS_FILTERS.map((s) => {
            const count = statusCounts[s] || 0;
            const isSelected = statusFilter === s;

            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-navy text-white shadow-xs ring-1 ring-navy"
                    : "border border-line-dark bg-white text-steel hover:border-navy hover:text-ink"
                }`}
              >
                <span>{s === "All" ? "All Orders" : s}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                    isSelected ? "bg-white/20 text-white" : "bg-mist text-steel"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input Bar + Counter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search size={15} className="absolute left-3 top-2.5 text-steel" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by Order ID, Customer Name, Email, SKU…"
              className="h-10 w-full rounded-lg border border-line-dark bg-white pl-9 pr-3 text-xs outline-none focus:border-navy"
            />
          </div>
          <span className="font-mono text-xs text-faint">
            Showing {filtered.length} of {orders.length} orders
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[40vh] items-center justify-center gap-2 rounded-2xl border border-line bg-white p-12 text-sm font-semibold text-steel">
          <Loader2 className="animate-spin text-navy" size={20} />
          <span>Retrieving sales orders…</span>
        </div>
      ) : !ordersData && ordersError ? (
        <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-10 text-center">
          <AlertCircle className="text-red-600" size={22} />
          <p className="text-sm font-bold text-red-700">{ordersError?.message || "Failed to load sales orders."}</p>
          <button onClick={loadOrders} className="rounded-lg border border-red-300 bg-white px-4 py-1.5 text-xs font-bold text-red-700 hover:border-red-500">Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <Empty text="No customer orders match this filter." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="border-b border-line bg-mist text-[11px] font-extrabold uppercase tracking-wider text-steel">
                  <th className="px-5 py-3">Order Number</th>
                  <th className="px-5 py-3">Customer & Address</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Total Amount</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[13px]">
                {filtered.map((o) => {
                  const id = o.id || o.ref || o.orderNumber;
                  const isPaid = /paid/i.test(o.paymentStatus || "");
                  const isFailed = /cancel|fail/i.test(o.paymentStatus || o.status || "");
                  const items = o.items || o.lines || [];
                  return (
                    <tr key={id} className="hover:bg-mist/40 transition-colors">
                      <td className="px-5 py-3.5 font-mono font-bold text-navy">
                        {id}
                        <span className="block font-sans text-[11px] font-normal text-steel">
                          {items.length} {items.length === 1 ? "line item" : "line items"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-ink">{o.address?.name || o.shippingAddress?.fullName || "Customer"}</span>
                          {(o.isGuest || !o.user) && (
                            <span className="rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold px-1.5 py-0.5 uppercase tracking-wider">
                              Guest
                            </span>
                          )}
                        </div>
                        <span className="block font-mono text-[11px] text-steel truncate max-w-[200px]">{o.email || o.guestEmail || o.shippingAddress?.email || "-"}</span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-steel">
                        {new Date(o.placedAt || o.createdAt || Date.now()).toLocaleString("en-AU", { dateStyle: "short", timeStyle: "short" })}
                      </td>
                      <td className="px-5 py-3.5 tabular font-bold text-ink">
                        {formatAUD(o.total)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                            isPaid
                              ? "bg-green-50 text-green-700 ring-1 ring-green-200"
                              : isFailed
                              ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                              : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                          }`}
                        >
                          {isPaid ? "PAID" : isFailed ? "FAILED" : "PENDING"} · {o.payment || "Card"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-bold ${
                            isFailed
                              ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                              : isPaid
                              ? "bg-blue-50 text-navy ring-1 ring-blue-200"
                              : "bg-gold/20 text-ink ring-1 ring-gold/40"
                          }`}
                        >
                          {getCanonicalStatus(o)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => downloadInvoice(o)}
                            title="Print or Download Australian Tax Invoice"
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-bold text-steel hover:border-gold hover:text-ink transition shadow-xs cursor-pointer"
                          >
                            <Printer size={13} />
                            <span>Invoice</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openManage(o)}
                            className="rounded-lg bg-mist px-3 py-1.5 text-xs font-bold text-navy hover:bg-navy hover:text-white transition cursor-pointer"
                          >
                            Manage →
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail & Fulfilment Modal */}
      {selectedOrder && (() => {
        const rawCurrent = selectedOrder.status || selectedOrder.orderStatus || "Confirmed";
        const currentStatus = rawCurrent === "Packed in Campbellfield VIC" ? "Confirmed" : rawCurrent;
        const statusPillBg =
          currentStatus === "Confirmed" ? "bg-blue-50 text-blue-800 border-blue-200" :
          currentStatus === "Packed" ? "bg-amber-50 text-amber-800 border-amber-200" :
          currentStatus === "Dispatched" ? "bg-purple-50 text-purple-800 border-purple-200" :
          currentStatus === "Delivered" ? "bg-green-50 text-green-800 border-green-200" :
          currentStatus === "Pending payment" ? "bg-yellow-50 text-yellow-800 border-yellow-200" :
          "bg-red-50 text-red-800 border-red-200";

        return (
          <Modal close={() => setSelectedOrder(null)} wide>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-faint">Order Invoice</p>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide border ${statusPillBg}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                    Current Status: {currentStatus}
                  </span>
                </div>
                <h2 className="text-2xl font-extrabold text-navy font-mono mt-1">
                  {selectedOrder.id || selectedOrder.ref}
                </h2>
                <p className="text-xs text-steel mt-0.5">
                  Placed on {new Date(selectedOrder.placedAt || selectedOrder.createdAt || Date.now()).toLocaleString("en-AU")}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2 text-right">
                <div>
                  <span className="tabular text-xl font-extrabold text-ink">{formatAUD(selectedOrder.total)}</span>
                  <p className="text-xs text-steel font-bold">{selectedOrder.payment || "Card"} · {selectedOrder.paymentStatus || "PENDING"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadInvoice(selectedOrder)}
                  className="flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-ink transition"
                  title="Download and print physical Tax Invoice / Packing Slip to attach to physical order"
                >
                  <Printer size={13} />
                  <span>Download Invoice</span>
                </button>
              </div>
            </div>

          {/* Customer & Address Details */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl bg-mist p-4 text-xs">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-faint">Delivery Address</p>
                {(selectedOrder.isGuest || !selectedOrder.user) && (
                  <span className="rounded bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-extrabold px-1.5 py-0.2 uppercase tracking-wider">
                    Guest Order
                  </span>
                )}
              </div>
              <p className="mt-1 font-bold text-ink">{selectedOrder.address?.name || selectedOrder.shippingAddress?.fullName || "Customer"}</p>
              <p className="text-steel">{selectedOrder.address?.address || ""}</p>
              <p className="text-steel">
                {selectedOrder.address?.suburb} {selectedOrder.address?.state} {selectedOrder.address?.postcode}
              </p>
              <p className="text-steel mt-1 font-mono">{selectedOrder.address?.phone || selectedOrder.phone || ""}</p>
              <p className="text-steel font-mono">{selectedOrder.address?.email || selectedOrder.email || ""}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-faint">Freight Details</p>
              <p className="mt-1 font-bold text-ink">{shippingLabelOf(selectedOrder)}</p>
              {carrierOf(selectedOrder) && (
                <p className="text-steel mt-0.5">Carrier: <strong className="text-ink">{carrierOf(selectedOrder)}</strong></p>
              )}
              {trackingOf(selectedOrder) && (
                <p className="text-steel font-mono">Tracking: <strong className="text-ink">{trackingOf(selectedOrder)}</strong></p>
              )}
            </div>
          </div>

          {/* Order Items */}
          <div className="mt-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-faint mb-2">Order Line Items</p>
            <div className="divide-y divide-line rounded-xl border border-line overflow-hidden">
              {(selectedOrder.items || selectedOrder.lines || []).map((l, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 text-xs bg-white">
                  <div>
                    <p className="font-bold text-ink">{l.qty || l.quantity || 1} × {l.name}</p>
                    <p className="font-mono text-[11px] text-faint">{l.sku}</p>
                  </div>
                  <span className="tabular font-extrabold text-ink">
                    {formatAUD((l.price ?? l.unitPrice ?? 0) * (l.qty || l.quantity || 1))}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Transdirect Freight Dispatch & Label Panel (delivery orders only) */}
          {!/click|collect|pickup/i.test(shippingLabelOf(selectedOrder)) && (
            <div className="mt-4 rounded-xl border border-line-dark bg-mist/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="flex items-center gap-1.5 font-extrabold text-sm text-navy">
                    <Package size={15} className="text-gold" />
                    <span>Transdirect Courier Dispatch</span>
                  </p>
                  <p className="text-[11px] text-steel mt-0.5">
                    Quote couriers from Campbellfield VIC using product dimensions &amp; book consignment labels.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-steel cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(tdTailgate)}
                      onChange={(e) => setTdTailgate(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-navy"
                    />
                    <span>Tail-lift delivery{tdTailgate === null ? " (auto)" : ""}</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleFetchTransdirectQuotes}
                    disabled={tdLoadingQuotes || Boolean(selectedOrder.transdirectBookedAt || selectedOrder.shipping?.transdirectBookedAt)}
                    className="flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white hover:bg-ink transition disabled:opacity-50"
                  >
                    {tdLoadingQuotes ? <Loader2 size={13} className="animate-spin" /> : <Truck size={13} />}
                    <span>{tdQuotes.length ? "Refresh Quotes" : "Get Transdirect Quotes"}</span>
                  </button>
                </div>
              </div>

              {/* What the customer chose and paid at checkout: book this unless there is a reason not to */}
              {tdField(selectedOrder, "transdirectCourier") ? (
                <div className="mt-3 rounded-lg border border-navy/30 bg-white p-3 text-xs">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-faint">Customer's choice at checkout</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-extrabold text-ink">
                      {/express/i.test(shippingLabelOf(selectedOrder)) ? "Express Delivery" : "Standard Delivery"}
                    </span>
                    <span className="text-steel">via</span>
                    <span className="font-extrabold text-navy">{courierName(tdField(selectedOrder, "transdirectCourier"))}</span>
                    {tdField(selectedOrder, "transdirectService") && (
                      <span className="text-[11px] text-steel">({tdField(selectedOrder, "transdirectService")})</span>
                    )}
                    <span className="ml-auto tabular font-extrabold text-ink">
                      Paid {formatAUD(Number(tdField(selectedOrder, "transdirectQuotedTotal") ?? selectedOrder.shippingFee) || 0)}
                    </span>
                  </p>
                  <p className="mt-1 text-[11px] text-steel">
                    {selectedOrder.pricing?.totalWeightKg ? `${selectedOrder.pricing.totalWeightKg} kg · ` : ""}
                    {selectedOrder.address?.hasForkliftOnSite ? "Forklift/dock on site" : "No forklift on site"}
                    {" · "}Get quotes, then book the highlighted courier.
                  </p>
                </div>
              ) : (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <p className="font-extrabold">
                    Customer paid {Number(selectedOrder.shippingFee) > 0 ? formatAUD(selectedOrder.shippingFee) : "nothing"} for{" "}
                    {shippingLabelOf(selectedOrder)}: a flat rate, not a live courier price.
                  </p>
                  <p className="mt-1">
                    Checkout couldn't price this address (often a misspelt suburb or wrong postcode). Check the address with the
                    customer before booking: the real freight may cost more than they paid.
                    {" · "}
                    {selectedOrder.address?.hasForkliftOnSite ? "Forklift/dock on site" : "No forklift on site"}
                  </p>
                </div>
              )}
              {!/paid|authori[sz]ed/i.test(selectedOrder.paymentStatus || "") && (
                <p className="mt-2 flex items-center gap-1.5 rounded-lg border border-yellow-200 bg-yellow-50 px-2.5 py-1.5 text-[11px] font-bold text-yellow-800">
                  <AlertCircle size={13} className="shrink-0" />
                  <span>Payment is {String(selectedOrder.paymentStatus || "pending").toLowerCase()}: check funds have cleared before booking a courier.</span>
                </p>
              )}

              {(selectedOrder.transdirectBookedAt || selectedOrder.shipping?.transdirectBookedAt) && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs">
                  <div>
                    <p className="font-extrabold text-emerald-900">
                      Confirmed Booking #{selectedOrder.transdirectBookingId || selectedOrder.shipping?.transdirectBookingId} ·{" "}
                      {selectedOrder.transdirectService || carrierOf(selectedOrder)}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-800">
                      Connote: {selectedOrder.consignmentId || trackingOf(selectedOrder)}
                      {selectedOrder.transdirectPickupDate ? ` · Pickup: ${selectedOrder.transdirectPickupDate}` : ""}
                    </p>
                    {/pending/i.test(selectedOrder.transdirectStatus || "") && (
                      <p className="mt-1 text-[11px] font-bold text-yellow-800">
                        Transdirect status: {String(selectedOrder.transdirectStatus).replace(/_/g, " ")}. Labels become available once Transdirect approves the booking.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={tdRefreshing}
                      onClick={handleRefreshTransdirect}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-700 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-700 hover:text-white transition disabled:opacity-50"
                    >
                      {tdRefreshing ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                      <span>Refresh Status</span>
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(tdDownloadingLabel) || /pending/i.test(selectedOrder.transdirectStatus || "")}
                      onClick={() => handleDownloadLabel("a4")}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-700 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-700 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {tdDownloadingLabel === "a4" ? <Loader2 size={12} className="animate-spin" /> : <FileDown size={12} />}
                      <span>A4 Label PDF</span>
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(tdDownloadingLabel) || /pending/i.test(selectedOrder.transdirectStatus || "")}
                      onClick={() => handleDownloadLabel("a6")}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-700 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-900 hover:bg-emerald-700 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {tdDownloadingLabel === "a6" ? <Loader2 size={12} className="animate-spin" /> : <FileDown size={12} />}
                      <span>A6 Thermal</span>
                    </button>
                  </div>
                </div>
              )}

              {tdError && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{tdError}</span>
                </div>
              )}

              {tdQuotes.length > 0 && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-steel">
                    <span>
                      Draft Booking #{tdBookingId} · Est. Weight: {tdTotalWeight} kg
                    </span>
                    <span>{tdQuotes.length} couriers returned</span>
                  </div>
                  {tdField(selectedOrder, "transdirectCourier") &&
                    !tdQuotes.some((q) => q.courier === tdField(selectedOrder, "transdirectCourier")) && (
                      <p className="rounded-lg border border-yellow-200 bg-yellow-50 px-2.5 py-1.5 text-[11px] font-bold text-yellow-800">
                        {courierName(tdField(selectedOrder, "transdirectCourier"))} (the customer's choice) didn't quote this time. Pick
                        another courier.
                      </p>
                    )}
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                    {tdQuotes.map((q) => {
                      const active = tdSelectedCourier === q.courier;
                      const isCustomerChoice = q.courier === tdField(selectedOrder, "transdirectCourier");
                      const paidFreight = Number(tdField(selectedOrder, "transdirectQuotedTotal") ?? selectedOrder.shippingFee) || 0;
                      const diff = Math.round((Number(q.total) - paidFreight) * 100) / 100;
                      return (
                        <label
                          key={q.courier}
                          onClick={() => {
                            setTdSelectedCourier(q.courier);
                            if (q.pickupDates?.length) setTdPickupDate(q.pickupDates[0]);
                          }}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                            active ? "border-navy bg-white ring-1 ring-navy" : "border-line bg-white/80 hover:border-line-dark"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="tdCourier"
                              checked={active}
                              onChange={() => setTdSelectedCourier(q.courier)}
                              className="accent-navy"
                            />
                            <div>
                              <span className="font-extrabold text-ink uppercase">{q.courier.replace(/_/g, " ")}</span>
                              {isCustomerChoice && (
                                <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-emerald-800">
                                  Customer's choice
                                </span>
                              )}
                              <span className="ml-2 text-[11px] text-steel">{q.service} · {q.transitTime}</span>
                            </div>
                          </div>
                          <span className="text-right">
                            <span className="tabular block font-extrabold text-navy">{formatAUD(q.total)}</span>
                            {paidFreight > 0 && diff !== 0 && (
                              <span className={`tabular block text-[10px] font-bold ${diff > 0 ? "text-red-600" : "text-emerald-700"}`}>
                                {diff > 0 ? "+" : "−"}{formatAUD(Math.abs(diff))} vs paid
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-steel">Pickup Date:</span>
                      <select
                        value={tdPickupDate}
                        onChange={(e) => setTdPickupDate(e.target.value)}
                        className="h-8 rounded border border-line-dark bg-white px-2 text-xs"
                      >
                        {(tdQuotes.find((q) => q.courier === tdSelectedCourier)?.pickupDates || []).map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={tdBooking || !tdSelectedCourier}
                      onClick={handleBookTransdirect}
                      className="flex items-center gap-1.5 rounded-lg bg-gold px-4 py-1.5 text-xs font-extrabold text-ink hover:bg-navy hover:text-white transition disabled:opacity-50"
                    >
                      {tdBooking && <Loader2 size={13} className="animate-spin" />}
                      <span>Book Selected Courier</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Fulfilment Status Update Form */}
          <div className="mt-6 rounded-xl border border-line bg-white p-4">
            <h3 className="font-bold text-sm text-ink mb-2">Update Order Status</h3>
            <p className="text-xs text-steel mb-3">
              Changing this status updates warehouse fulfillment, registers inventory tracking, and syncs to the customer tracking portal.
            </p>

            <div className="space-y-3 mb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-steel mb-1.5">Fulfillment Pipeline</p>
                <div className="flex flex-wrap gap-2">
                  {["Confirmed", "Packed", "Dispatched", "Delivered"].map((s) => {
                    const isSelected = targetStatus === s || (s === "Packed" && targetStatus === "Packed in Campbellfield VIC");
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTargetStatus(s)}
                        className={`rounded-lg px-4 py-2 text-xs font-extrabold transition-all ${
                          isSelected
                            ? "bg-navy text-white shadow-sm ring-2 ring-navy/30"
                            : "border border-line-dark bg-white text-steel hover:border-navy hover:text-navy"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-line">
                <p className="text-[11px] font-bold uppercase tracking-wider text-steel mb-1.5">Exception / Hold</p>
                <div className="flex flex-wrap gap-2">
                  {["Pending payment", "Cancelled", "Payment failed"].map((s) => {
                    const isSelected = targetStatus === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTargetStatus(s)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                          isSelected
                            ? "bg-red-700 text-white shadow-sm"
                            : "border border-line-dark bg-white text-steel hover:border-red-600 hover:text-red-600"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 mt-3">
              <div>
                <label className="block text-[11px] font-bold text-steel mb-1">Carrier Name (Optional)</label>
                <input
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  placeholder="e.g. TNT Express, Toll, AusPost"
                  className="h-9 w-full rounded-md border border-line-dark bg-white px-3 text-xs outline-none focus:border-navy"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-steel mb-1">Consignment / Tracking # (Optional)</label>
                <input
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. TRK-9832749"
                  className="h-9 w-full rounded-md border border-line-dark bg-white px-3 text-xs font-mono outline-none focus:border-navy"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-steel mb-1">Status Note (Optional)</label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Saved to this order's status history"
                  className="h-9 w-full rounded-md border border-line-dark bg-white px-3 text-xs outline-none focus:border-navy"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => downloadInvoice(selectedOrder)}
                className="flex items-center gap-1.5 rounded-lg border border-line-dark bg-mist px-3.5 py-2 text-xs font-bold text-navy hover:bg-navy hover:text-white transition"
              >
                <Printer size={13} />
                <span>Download Physical Invoice</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg border border-line-dark px-4 py-2 text-xs font-bold text-steel hover:bg-mist"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={handleUpdateStatus}
                  className="flex items-center gap-1.5 rounded-lg bg-gold px-5 py-2 text-xs font-extrabold text-ink hover:bg-navy hover:text-white transition disabled:opacity-50"
                >
                  {updating && <Loader2 size={13} className="animate-spin" />}
                  <span>Save Status Change</span>
                </button>
              </div>
            </div>
          </div>
        </Modal>
      );
    })()}
    </div>
  );
}
