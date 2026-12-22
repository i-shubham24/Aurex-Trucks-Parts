import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Power, Trash2, X } from "lucide-react";
import { useSite } from "../../store/site";
import { AdminTitle } from "./AdminLayout";
import { api, API_ON } from "../../lib/api";
import { ADMIN_QUERY_KEYS, useAdminPromos } from "../../hooks/api/useAdminData";
import { useNotification } from "../../store/notification";

export default function Marketing() {
  const { notify } = useNotification();
  const queryClient = useQueryClient();
  const { promos: sitePromos, setPromos: updateSitePromos } = useSite();
  const { data: remotePromos, isLoading, refetch } = useAdminPromos({ enabled: API_ON });
  const promos = API_ON ? (remotePromos || []) : sitePromos;
  const loading = API_ON && isLoading && !remotePromos;
  const [code, setCode] = useState("");
  const [pct, setPct] = useState("");
  const [desc, setDesc] = useState("");
  const [editingCode, setEditingCode] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [err, setErr] = useState("");
  const [busyCode, setBusyCode] = useState("");

  const reload = async () => {
    if (!API_ON) return;
    const res = await refetch();
    if (Array.isArray(res.data)) updateSitePromos(res.data);
  };

  const add = async (e) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) { setErr("Code is required."); return; }
    if (promos.some((p) => p.code === c)) { setErr("That code already exists."); return; }
    const n = Number(pct);
    if (!(n > 0 && n <= 90)) { setErr("Percent must be 1 to 90."); return; }

    const finalLabel = desc.trim() || `${n}% off`;

    setBusyCode("__add__");
    try {
      if (API_ON) {
        await api.post("/promos", { code: c, label: finalLabel, pct: n, active: true });
        await reload();
        notify.success({ title: "Promo Added", message: `${c} (${n}% off) created.` });
      } else {
        const next = [...promos, { code: c, label: finalLabel, pct: n, active: true }];
        updateSitePromos(next);
      }
      setCode("");
      setPct("");
      setDesc("");
      setErr("");
    } catch (e2) {
      setErr(e2?.message || "Failed to create promo");
    } finally {
      setBusyCode("");
    }
  };

  const startEdit = (p) => {
    setEditingCode(p.code);
    setEditDesc(p.label || "");
  };

  const cancelEdit = () => {
    setEditingCode("");
    setEditDesc("");
  };

  const saveEdit = async (p) => {
    if (busyCode) return;
    const nextLabel = editDesc.trim() || (p.type === "FIXED" ? `$${p.pct} off` : `${p.pct}% off`);
    setBusyCode(p.code);
    try {
      if (API_ON) {
        await api.put(`/promos/${encodeURIComponent(p.code)}`, { label: nextLabel });
        await reload();
      } else {
        const next = promos.map((x) => (x.code === p.code ? { ...x, label: nextLabel } : x));
        updateSitePromos(next);
        queryClient.setQueryData(ADMIN_QUERY_KEYS.promos(), next);
      }
      notify.success({ title: "Promo Updated", message: `Updated description for ${p.code}.` });
      cancelEdit();
    } catch (e2) {
      notify.error({ title: "Update Failed", message: e2?.message || `Could not update ${p.code}.` });
    } finally {
      setBusyCode("");
    }
  };

  const toggle = async (p) => {
    if (busyCode) return;
    setBusyCode(p.code);
    try {
      if (API_ON) {
        await api.put(`/promos/${encodeURIComponent(p.code)}`, { active: !p.active });
        await reload();
      } else {
        const next = promos.map((x) => (x.code === p.code ? { ...x, active: !x.active } : x));
        updateSitePromos(next);
      }
    } catch (e2) {
      notify.error({ title: "Update Failed", message: e2?.message || `Could not update ${p.code}.` });
    } finally {
      setBusyCode("");
    }
  };

  const remove = async (p) => {
    if (busyCode || !window.confirm(`Delete ${p.code}?`)) return;
    setBusyCode(p.code);
    try {
      if (API_ON) {
        await api.del(`/promos/${encodeURIComponent(p.code)}`);
        await reload();
        notify.success({ title: "Promo Deleted", message: `${p.code} removed.` });
      } else {
        const next = promos.filter((x) => x.code !== p.code);
        updateSitePromos(next);
        queryClient.setQueryData(ADMIN_QUERY_KEYS.promos(), next);
      }
    } catch (e2) {
      notify.error({ title: "Delete Failed", message: e2?.message || `Could not delete ${p.code}.` });
    } finally {
      setBusyCode("");
    }
  };

  const input = "h-11 rounded-md border border-line-dark bg-white px-3 text-sm outline-none placeholder:text-faint focus:border-gold";
  return (
    <div>
      <AdminTitle kicker="Sales" title="Coupons & Offers" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="border-2 border-ink bg-white">
          <p className="border-b-2 border-ink px-4 py-2.5 text-sm font-extrabold">Promo codes</p>
          {loading && promos.length === 0 && <p className="p-4 text-sm text-steel">Loading promos…</p>}
          {!loading && promos.length === 0 && <p className="p-4 text-sm text-steel">No codes. Add one below.</p>}
          {promos.map((p) => {
            const isEditing = editingCode === p.code;
            return (
              <div key={p.code} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                <span className="bg-ink px-2.5 py-1 font-mono text-[12px] font-bold text-gold">{p.code}</span>
                {isEditing ? (
                  <div className="min-w-[200px] flex-1">
                    <input
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); saveEdit(p); }
                        if (e.key === "Escape") cancelEdit();
                      }}
                      placeholder="Coupon description (shown to staff & customers)"
                      className="h-9 w-full rounded border border-gold bg-white px-2.5 text-sm outline-none"
                      autoFocus
                    />
                  </div>
                ) : (
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{p.label}</span>
                    <span className="tabular text-xs text-steel">
                      {p.type === "FIXED" ? `$${p.pct} off` : `${p.pct}% off`} · {p.active ? "Active" : "Paused"}
                    </span>
                  </span>
                )}
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => saveEdit(p)}
                      disabled={Boolean(busyCode)}
                      aria-label="Save description"
                      className="grid h-9 w-9 place-items-center border border-emerald-600 bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <Check size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      disabled={Boolean(busyCode)}
                      aria-label="Cancel editing"
                      className="grid h-9 w-9 place-items-center border border-line-dark text-steel transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
                    >
                      <X size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      disabled={Boolean(busyCode)}
                      aria-label={`Edit ${p.code} description`}
                      title="Edit description"
                      className="grid h-9 w-9 place-items-center border border-line-dark text-steel transition-colors hover:border-navy hover:text-navy disabled:opacity-50"
                    >
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => toggle(p)} disabled={Boolean(busyCode)}
                      aria-label="Toggle active" className={`grid h-9 w-9 place-items-center border transition-colors disabled:opacity-50 ${p.active ? "border-navy bg-navy text-white" : "border-line-dark text-faint hover:border-navy hover:text-navy"}`}>
                      <Power size={15} />
                    </button>
                    <button onClick={() => remove(p)} disabled={Boolean(busyCode)}
                      aria-label="Delete" className="grid h-9 w-9 place-items-center border border-line-dark text-steel transition-colors hover:border-red-500 hover:text-red-600 disabled:opacity-50">
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
        <div className="h-fit border-2 border-ink bg-white p-4">
          <p className="text-sm font-extrabold">Add code</p>
          <form onSubmit={add} className="mt-2 grid gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CODE" className={`${input} font-mono`} />
            <input value={pct} onChange={(e) => setPct(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" placeholder="% off" className={input} />
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description (optional)" className={input} />
            {err && <p className="text-[13px] font-semibold text-red-600">{err}</p>}
            <button disabled={Boolean(busyCode)} className="rounded bg-gold py-2.5 text-sm font-bold text-ink transition-colors hover:bg-navy hover:text-white disabled:opacity-50">
              {busyCode === "__add__" ? "Adding…" : "Add Promo"}
            </button>
          </form>
          <p className="mt-3 border-t border-line pt-3 text-xs leading-5 text-steel">Active codes apply at checkout.</p>
        </div>
      </div>
    </div>
  );
}

