import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Menu, Package, ShoppingCart, Tags, Tag, Users, MailQuestion, Settings, X, LogOut, Mail, Lock, Eye, EyeOff, Newspaper, Star } from "lucide-react";
import { useAuth } from "../../store/auth";

const GROUPS = [
  { label: "Overview", links: [{ to: "/admin", end: true, label: "Dashboard", Icon: LayoutDashboard }] },
  {
    label: "Sales",
    links: [
      { to: "/admin/orders", label: "Orders", Icon: ShoppingCart },
      { to: "/admin/enquiries", label: "Enquiries", Icon: MailQuestion },
      { to: "/admin/customers", label: "Customers", Icon: Users },
      { to: "/admin/marketing", label: "Coupons & Offers", Icon: Tag },
    ],
  },
  {
    label: "Catalog",
    links: [
      { to: "/admin/products", label: "Products", Icon: Package },
      { to: "/admin/categories", label: "Categories", Icon: Tags },
    ],
  },
  {
    label: "Content",
    links: [
      { to: "/admin/blogs", label: "Blogs & Guides", Icon: Newspaper },
      { to: "/admin/reviews", label: "Customer Reviews", Icon: Star },
    ],
  },
  { label: "System", links: [{ to: "/admin/settings", label: "Settings", Icon: Settings }] },
];

export function AdminTitle({ kicker, title, right }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-faint">{kicker}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-[28px]">{title}</h1>
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub }) {
  return (
    <div className="border-2 border-ink bg-white p-4">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-faint">{label}</p>
      <p className="tabular mt-1 text-2xl font-extrabold md:text-3xl">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-steel">{sub}</p>}
    </div>
  );
}

export const th = "border-b-2 border-ink bg-mist px-3 py-2.5 text-left font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-steel";
export const td = "border-b border-line px-3 py-2.5 text-[13px] align-top";

export function Modal({ close, children, wide }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center overflow-auto p-4">
      <div className="absolute inset-0 bg-black/55" onClick={close} />
      <div className={`popup-in relative my-8 w-full ${wide ? "max-w-4xl" : "max-w-xl"} rounded-xl border border-line-dark bg-white shadow-2xl`}>
        <button onClick={close} aria-label="Close" className="absolute right-4 top-4 z-10 text-faint hover:text-ink"><X size={20} /></button>
        <div className="p-5 md:p-6">{children}</div>
      </div>
    </div>
  );
}

export function Empty({ text }) {
  return <p className="border border-dashed border-line-dark bg-mist p-8 text-center text-sm text-steel">{text}</p>;
}

function StaffLogin() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const go = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const r = await login({ email, password });
      if (!r?.ok) setErr(r?.msg || "Login failed. Check your email and password.");
    } catch {
      setErr("Connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0d1117] px-4 py-12">
      {/* Title above center card */}
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-2.5 flex items-center justify-center gap-2.5">
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Aurex Truck Parts Admin Panel
          </h1>
        </div>
        <p className="text-sm text-gray-400">
          Sign in to manage your inventory, orders & enquiries
        </p>
      </div>

      {/* Center Card */}
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#161b26] p-7 shadow-2xl sm:p-8">
        <form onSubmit={go} className="space-y-4">
          {err && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300">
              {err}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@aurextruckparts.com.au"
                className="h-12 w-full rounded-xl border border-white/15 bg-white/5 pl-11 pr-4 text-sm font-medium text-white placeholder-gray-500 outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gray-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-12 w-full rounded-xl border border-white/15 bg-white/5 pl-11 pr-11 text-sm font-medium text-white placeholder-gray-500 outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-white"
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold font-bold text-ink transition hover:bg-gold-light hover:shadow-lg disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const go = useNavigate();
  const [open, setOpen] = useState(false);
  // React 19 hoists this into <head>; keeps the staff console (and its login) out of search indexes.
  const noIndex = <meta name="robots" content="noindex, nofollow" />;
  if (!user || !user.isAdmin) return <>{noIndex}<StaffLogin /></>;
  const nav = (
    <nav>
      {GROUPS.map((g) => (
        <div key={g.label} className="mt-5 first:mt-0">
          <p className="px-4 font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-gray-500">{g.label}</p>
          <div className="mt-1.5 grid gap-0.5">
            {g.links.map(({ to, end, label, Icon }) => (
              <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
                className={({ isActive }) => `flex items-center gap-2.5 px-4 py-2.5 text-sm font-bold transition-colors ${isActive ? "bg-gold text-ink" : "text-gray-300 hover:bg-white/10 hover:text-white"}`}>
                <Icon size={16} /> {label}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
  return (
    <div className="min-h-screen bg-mist flex flex-col lg:flex-row">
      {noIndex}
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden bg-ink text-white lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:z-40">
        <div className="border-b border-white/10 p-4 shrink-0">
          <Link to="/admin" className="inline-block rounded bg-white px-2 py-1"><img src="/logo.jpeg" alt="Aurex staff console" className="h-8 w-auto" /></Link>
        </div>
        <div className="flex-1 overflow-y-auto p-2 min-h-0">{nav}</div>
        <div className="border-t border-white/10 p-4 text-sm shrink-0">
          <p className="truncate font-bold text-white">{user.name}</p>
          <p className="truncate font-mono text-[11px] text-gray-400">{user.email}</p>
          <button
            onClick={() => { logout(); go("/admin"); }}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-red-600/90 py-2.5 text-xs font-extrabold text-white transition-colors hover:bg-red-600 shadow-sm"
          >
            <LogOut size={14} /> Log Out
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1 flex flex-col">
        {/* Top header bar for desktop & mobile */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-line bg-white px-4 py-3 shadow-xs md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setOpen(!open)} aria-label="Menu" className="grid h-9 w-9 shrink-0 place-items-center rounded border border-line-dark lg:hidden">{open ? <X size={18} /> : <Menu size={18} />}</button>
            <p className="truncate text-sm font-extrabold text-ink">Staff Console <span className="hidden sm:inline font-mono text-xs font-normal text-faint">· Internal Management</span></p>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Link to="/" target="_blank" className="hidden text-xs font-bold text-steel hover:text-navy underline sm:inline-flex">Storefront ↗</Link>
            <div className="hidden h-4 w-px bg-line sm:block" />
            <div className="hidden text-right sm:block">
              <p className="max-w-[120px] truncate text-xs font-extrabold text-ink sm:max-w-none">{user.name}</p>
              <p className="hidden font-mono text-[10px] text-faint md:block">{user.email}</p>
            </div>
            <button
              onClick={() => { logout(); go("/admin"); }}
              className="flex shrink-0 items-center gap-1.5 rounded-md bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-red-700 active:scale-95"
              title="Log out of Staff Console"
            >
              <LogOut size={13} />
              <span>Log Out</span>
            </button>
          </div>
        </header>
        {open && <div className="border-b border-line bg-ink p-2 text-white lg:hidden">{nav}</div>}
        <main className="w-full max-w-7xl px-4 py-6 md:px-6 mx-auto"><Outlet /></main>
      </div>
    </div>
  );
}

