import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../store/auth";
import { AdminTitle, Empty, Modal, td, th } from "./AdminLayout";
import { api, API_ON } from "../../lib/api";
import { formatAUD } from "../../data/products";
import { ADMIN_QUERY_KEYS, useAdminCustomers } from "../../hooks/api/useAdminData";
import { useNotification } from "../../store/notification";
import {
  AlertTriangle,
  Building2,
  Calendar,
  ExternalLink,
  History,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  UserCheck,
  UserX,
  Loader2,
  X,
} from "lucide-react";

const isStaffRole = (role) => /^(admin|super_admin|sales_rep|warehouse_manager)$/i.test(String(role || ""));
const formatSpend = (amount) => {
  const n = Number(amount) || 0;
  return n > 0 ? formatAUD(n) : "$0.00";
};

const STATUS_BADGE_STYLE = {
  Confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  Packed: "bg-amber-50 text-amber-800 border-amber-200",
  Dispatched: "bg-indigo-50 text-indigo-800 border-indigo-200",
  Delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Pending payment": "bg-yellow-50 text-yellow-800 border-yellow-200",
  "Payment failed": "bg-red-50 text-red-700 border-red-200",
  Cancelled: "bg-red-50 text-red-700 border-red-200",
};

export default function Customers() {
  const { notify } = useNotification();
  const queryClient = useQueryClient();
  const { users: localUsers, setUsers } = useAuth();
  const {
    data: remoteCustomers,
    isLoading,
    isFetching,
    error: loadError,
    refetch,
  } = useAdminCustomers({ enabled: API_ON });

  const customers = useMemo(() => {
    if (API_ON) return remoteCustomers || [];
    return (localUsers || []).map((u) => ({
      ...u,
      id: u.id || u._id || u.email,
      isGuest: false,
      accountType: "Registered",
      phone: u.phone || "",
      orderCount: 0,
      totalSpent: 0,
      orderStatuses: [],
      orders: [],
    }));
  }, [remoteCustomers, localUsers]);

  const loading = API_ON && isLoading && !remoteCustomers;
  const [q, setQ] = useState("");
  const [accountFilter, setAccountFilter] = useState("ALL"); // ALL | REGISTERED | GUEST
  const [historyTarget, setHistoryTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const accountCounts = useMemo(() => {
    let registered = 0;
    let guest = 0;
    for (const c of customers) {
      if (c.isGuest) guest += 1;
      else registered += 1;
    }
    return { ALL: customers.length, REGISTERED: registered, GUEST: guest };
  }, [customers]);

  const list = useMemo(() => {
    const query = q.toLowerCase().trim();
    return customers.filter((c) => {
      if (accountFilter === "REGISTERED" && c.isGuest) return false;
      if (accountFilter === "GUEST" && !c.isGuest) return false;
      if (!query) return true;
      const orderNums = (c.orders || []).map((o) => o.orderNumber).join(" ");
      return `${c.name || ""} ${c.email || ""} ${c.phone || ""} ${c.company || ""} ${orderNums}`
        .toLowerCase()
        .includes(query);
    });
  }, [customers, q, accountFilter]);

  const confirmDelete = async () => {
    if (!deleteTarget || deleteTarget.isGuest) return;
    const { email, name, id, _id } = deleteTarget;
    setDeleting(true);

    try {
      if (API_ON) {
        const identifier = id || _id || email;
        await api.del(`/admin/customers/${encodeURIComponent(identifier)}`);
        queryClient.setQueryData(ADMIN_QUERY_KEYS.customers(), (prev = []) =>
          prev.filter((u) => (u.id || u._id || u.email) !== identifier || isStaffRole(u.role))
        );
        queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.dashboard() });
      } else {
        setUsers((all) => all.filter((u) => u.email !== email || isStaffRole(u.role)));
      }

      notify.success({
        title: "Customer Deleted",
        message: `${name || email} has been removed.`,
      });

      if (historyTarget && (historyTarget.id || historyTarget.email) === (id || email)) {
        setHistoryTarget(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      console.error("[Customers] Delete error:", err);
      notify.error({
        title: "Could Not Delete Customer",
        message: err.message || "Failed to remove customer account.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <AdminTitle
        kicker="Sales & CRM"
        title={`Customers & Guests (${customers.length})`}
        right={
          API_ON && (
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="flex items-center gap-1.5 rounded-lg border border-line-dark bg-white px-3.5 py-2 text-xs font-bold text-steel hover:border-navy hover:text-navy disabled:opacity-50"
            >
              <RefreshCw size={14} className={isFetching ? "animate-spin text-navy" : ""} />
              <span>{isFetching ? "Updating…" : "Refresh"}</span>
            </button>
          )
        }
      />

      {/* Account Type Categorisation */}
      <div className="mb-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "ALL", label: "All Customers", count: accountCounts.ALL },
            { key: "REGISTERED", label: "Registered Accounts", count: accountCounts.REGISTERED },
            { key: "GUEST", label: "Guest Buyers", count: accountCounts.GUEST },
          ].map((tab) => {
            const active = accountFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setAccountFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? "bg-navy text-white shadow-xs"
                    : "border border-line-dark bg-white text-steel hover:border-navy hover:text-ink"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-mist text-steel"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search size={15} className="absolute left-3 top-3 text-steel" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email, mobile number, company, order #…"
              className="h-10 w-full rounded-lg border border-line-dark bg-white pl-9 pr-3 text-xs outline-none placeholder:text-faint focus:border-navy"
            />
          </div>
          <span className="font-mono text-xs text-faint">
            Showing {list.length} of {customers.length}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center gap-2 rounded-xl border border-line bg-white p-10 text-sm font-semibold text-steel">
          <Loader2 className="animate-spin text-navy" size={18} />
          <span>Loading customer & guest records…</span>
        </div>
      ) : API_ON && !remoteCustomers && loadError ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-bold text-red-700">{loadError?.message || "Failed to load customers."}</p>
          <button
            onClick={() => refetch()}
            className="rounded-lg border border-red-300 bg-white px-4 py-1.5 text-xs font-bold text-red-700"
          >
            Retry
          </button>
        </div>
      ) : list.length === 0 ? (
        <Empty text="No customers or guests match this filter." />
      ) : (
        <div className="overflow-hidden rounded-xl border-2 border-ink bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse">
              <thead>
                <tr>
                  <th className={th}>Customer</th>
                  <th className={th}>Email &amp; Mobile</th>
                  <th className={th}>Company</th>
                  <th className={th}>Orders &amp; Status</th>
                  <th className={th}>Total Spent</th>
                  <th className={th}>Last Activity / Joined</th>
                  <th className={th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => {
                  const rowKey = u.id || u._id || u.email;
                  const lastDate = u.latestOrderAt || u.createdAt;
                  const latestBadge = u.latestOrderStatus
                    ? STATUS_BADGE_STYLE[u.latestOrderStatus] || "bg-mist text-steel border-line"
                    : "bg-mist text-faint border-line";

                  return (
                    <tr key={rowKey} className="hover:bg-mist/40 transition-colors">
                      <td className={td}>
                        <div className="font-bold text-ink">{u.name}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {u.isGuest ? (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                              GUEST
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-navy">
                              <UserCheck size={10} /> ACCOUNT
                            </span>
                          )}
                          {isStaffRole(u.role) && (
                            <span className="bg-ink px-1.5 py-0.5 font-mono text-[10px] font-bold text-gold">
                              ADMIN
                            </span>
                          )}
                          {u.isTradeApproved && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                              TRADE
                            </span>
                          )}
                        </div>
                      </td>

                      <td className={td}>
                        <div className="text-xs font-medium text-ink">{u.email || "-"}</div>
                        {u.phone ? (
                          <a
                            href={`tel:${u.phone.replace(/\s+/g, "")}`}
                            className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-navy hover:underline"
                          >
                            <Phone size={11} className="text-gold" />
                            <span>{u.phone}</span>
                          </a>
                        ) : (
                          <span className="mt-0.5 block text-[11px] text-faint">No mobile</span>
                        )}
                      </td>

                      <td className={td}>{u.company || "-"}</td>

                      <td className={td}>
                        <div className="font-bold text-ink tabular">
                          {u.orderCount || 0} {u.orderCount === 1 ? "order" : "orders"}
                        </div>
                        <span
                          className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${latestBadge}`}
                        >
                          {u.latestOrderStatus || "No orders"}
                        </span>
                      </td>

                      <td className={td}>
                        <span className="tabular font-extrabold text-ink">{formatSpend(u.totalSpent)}</span>
                        {u.paidSpent > 0 && u.paidSpent !== u.totalSpent && (
                          <span className="block text-[10px] text-emerald-700 font-semibold tabular">
                            Paid: {formatSpend(u.paidSpent)}
                          </span>
                        )}
                      </td>

                      <td className={td}>
                        <span className="font-mono text-xs text-steel">
                          {lastDate ? new Date(lastDate).toLocaleDateString("en-AU") : "-"}
                        </span>
                      </td>

                      <td className={td}>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setHistoryTarget(u)}
                            className="inline-flex items-center gap-1 rounded-md border border-navy bg-white px-2.5 py-1 text-xs font-bold text-navy transition hover:bg-navy hover:text-white cursor-pointer"
                          >
                            <History size={12} />
                            <span>History</span>
                          </button>

                          {!u.isGuest && !isStaffRole(u.role) && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(u)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 transition underline cursor-pointer"
                              title={`Delete ${u.name || u.email}`}
                            >
                              <Trash2 size={12} />
                              <span>Delete</span>
                            </button>
                          )}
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

      {/* Full Customer History & Profile Modal */}
      {historyTarget && (
        <Modal wide close={() => setHistoryTarget(null)}>
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4 pr-8">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-faint">
                    Customer History &amp; Summary
                  </span>
                  {historyTarget.isGuest ? (
                    <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                      GUEST CHECKOUT
                    </span>
                  ) : (
                    <span className="rounded bg-blue-50 border border-blue-200 px-2 py-0.5 font-mono text-[10px] font-bold text-navy">
                      REGISTERED ACCOUNT
                    </span>
                  )}
                  {historyTarget.isTradeApproved && (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                      TRADE ({historyTarget.tradeDiscountPercent || 0}% OFF)
                    </span>
                  )}
                </div>
                <h2 className="mt-1 text-xl font-extrabold text-ink">{historyTarget.name}</h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-steel">
                  {historyTarget.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail size={13} className="text-faint" /> {historyTarget.email}
                    </span>
                  )}
                  {historyTarget.phone && (
                    <a
                      href={`tel:${historyTarget.phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1 font-mono font-bold text-navy hover:underline"
                    >
                      <Phone size={13} className="text-gold" /> {historyTarget.phone}
                    </a>
                  )}
                  {historyTarget.company && (
                    <span className="inline-flex items-center gap-1">
                      <Building2 size={13} className="text-faint" /> {historyTarget.company}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={13} className="text-faint" />
                    Since {historyTarget.createdAt ? new Date(historyTarget.createdAt).toLocaleDateString("en-AU") : "-"}
                  </span>
                </div>
              </div>
            </div>

            {/* Key Spend & Order Metrics */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-line bg-mist/40 p-3">
                <p className="font-mono text-[10px] font-bold uppercase text-faint">Total Orders</p>
                <p className="tabular mt-1 text-xl font-extrabold text-ink">{historyTarget.orderCount || 0}</p>
              </div>
              <div className="rounded-lg border border-line bg-mist/40 p-3">
                <p className="font-mono text-[10px] font-bold uppercase text-faint">Total Spent</p>
                <p className="tabular mt-1 text-xl font-extrabold text-navy">
                  {formatSpend(historyTarget.totalSpent)}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-mist/40 p-3">
                <p className="font-mono text-[10px] font-bold uppercase text-faint">Confirmed / Paid</p>
                <p className="tabular mt-1 text-xl font-extrabold text-emerald-700">
                  {formatSpend(historyTarget.paidSpent)}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-mist/40 p-3">
                <p className="font-mono text-[10px] font-bold uppercase text-faint">Latest Status</p>
                <p className="mt-1 text-sm font-extrabold text-ink">
                  {historyTarget.latestOrderStatus || "No orders"}
                </p>
              </div>
            </div>

            {/* Latest Saved / Checkout Address */}
            {historyTarget.latestAddress && (
              <div className="mt-4 rounded-lg border border-line bg-white p-3 text-xs">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-faint">
                  <MapPin size={12} className="text-gold" /> Latest Delivery / Contact Address
                </p>
                <p className="mt-1 font-semibold text-ink">
                  {[
                    historyTarget.latestAddress.addressLine1 || historyTarget.latestAddress.address,
                    historyTarget.latestAddress.suburbOrCity || historyTarget.latestAddress.suburb,
                    historyTarget.latestAddress.state,
                    historyTarget.latestAddress.postalCode || historyTarget.latestAddress.postcode,
                  ]
                    .filter(Boolean)
                    .join(", ") || "No street address on file"}
                </p>
              </div>
            )}

            {/* Complete Order History */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                  <ShoppingBag size={15} className="text-navy" /> Order History ({historyTarget.orders?.length || 0})
                </h3>
                <Link
                  to="/admin/orders"
                  onClick={() => setHistoryTarget(null)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-navy hover:underline"
                >
                  <span>Open Orders Console</span>
                  <ExternalLink size={12} />
                </Link>
              </div>

              {!historyTarget.orders || historyTarget.orders.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line-dark bg-mist/40 p-6 text-center text-xs text-steel">
                  This customer has not placed any orders yet.
                </p>
              ) : (
                <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
                  {historyTarget.orders.map((ord) => {
                    const badge =
                      STATUS_BADGE_STYLE[ord.status] || "bg-mist text-steel border-line";
                    return (
                      <div
                        key={ord.orderNumber}
                        className="rounded-lg border border-line bg-white p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-extrabold text-navy">{ord.orderNumber}</span>
                            <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${badge}`}>
                              {ord.status}
                            </span>
                            <span className="rounded bg-mist px-2 py-0.5 font-mono text-[10px] font-bold text-steel">
                              {ord.paymentMethod} · {ord.paymentStatus}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="tabular text-sm font-extrabold text-ink">
                              {formatAUD(ord.total)}
                            </span>
                            <span className="ml-2 font-mono text-[11px] text-faint">
                              {new Date(ord.createdAt).toLocaleString("en-AU", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 space-y-1 border-t border-line/70 pt-2">
                          {(ord.items || []).map((it, idx) => (
                            <div key={`${ord.orderNumber}-${idx}`} className="flex justify-between gap-2 text-[11px]">
                              <span className="text-steel truncate">
                                <Package size={11} className="mr-1 inline text-faint" />
                                <strong className="font-mono text-ink">{it.sku}</strong> — {it.name} × {it.qty}
                              </span>
                              <span className="tabular shrink-0 font-bold text-ink">
                                {formatAUD(it.total || it.unitPrice * it.qty)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-1.5 text-[11px] text-faint">
                          <span>
                            Freight: {ord.shippingMethod || "Standard"} ({ord.shippingFee === 0 ? "FREE" : formatAUD(ord.shippingFee)})
                          </span>
                          {ord.trackingNumber && (
                            <span className="font-mono text-steel">
                              {ord.carrier ? `${ord.carrier} · ` : ""}Tracking: {ord.trackingNumber}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Floating Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto p-4 animate-in fade-in duration-200"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => !deleting && setDeleteTarget(null)}
          />
          <div className="relative w-full max-w-md rounded-2xl border border-line-dark bg-white p-6 shadow-2xl transition-all">
            <button
              onClick={() => !deleting && setDeleteTarget(null)}
              disabled={deleting}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-steel hover:bg-mist hover:text-ink disabled:opacity-50 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 ring-8 ring-red-50 mb-4">
              <AlertTriangle size={24} />
            </div>

            <h3 className="text-xl font-extrabold text-ink">Delete Customer Account?</h3>
            <p className="mt-1.5 text-xs text-steel leading-relaxed">
              This will permanently remove the customer account{" "}
              <strong className="text-ink font-semibold">{deleteTarget.name || deleteTarget.email}</strong> (
              <span className="font-mono">{deleteTarget.email}</span>).
            </p>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-900">
              <UserX size={16} className="shrink-0 mt-0.5 text-amber-700" />
              <span>
                Historical orders and invoices linked to this account will remain in your records, but they will no longer be able to log in.
              </span>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-4">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-line-dark px-4 py-2 text-xs font-bold text-steel hover:bg-mist hover:text-ink transition disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-red-700 transition disabled:opacity-60 cursor-pointer"
              >
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>{deleting ? "Deleting…" : "Confirm Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
