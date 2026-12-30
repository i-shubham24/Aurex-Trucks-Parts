import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Search, X } from "lucide-react";
import { NEWS } from "../data/content";
import { GUIDES } from "../data/guides";
import { blogImage } from "../data/images";
import { useBlogs } from "../hooks/api/useBlogs";
import SafeImage from "../components/SafeImage";
import { GuideCard } from "./Guides";
import { useSite } from "../store/site";
import { useAuth } from "../store/auth";
import { useNotification } from "../store/notification";
import { makeMatcher } from "../utils/search";

/* /blogs: unified hub showing weekly CMS blog posts alongside all existing buying & compliance guides. */
export default function NewsIndex() {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");
  const [subBusy, setSubBusy] = useState(false);
  const [subDone, setSubDone] = useState(false);
  const [subError, setSubError] = useState(false);

  const { user } = useAuth();
  const { addEnquiry } = useSite();
  const { notify } = useNotification();
  const { data } = useBlogs({ limit: 100 });
  const apiAll = (data?.blogs || []).filter((b) => b.slug);
  const apiPosts = apiAll.filter((b) => b.type !== "GUIDE");
  const apiGuides = apiAll.filter((b) => b.type === "GUIDE");
  const allPosts = useMemo(
    () => [...apiPosts, ...NEWS.filter((n) => !apiPosts.some((b) => b.slug === n.slug))],
    [apiPosts]
  );
  const allGuides = useMemo(() => (apiGuides.length > 0 ? apiGuides : GUIDES), [apiGuides]);

  const trimmedQuery = query.trim();
  const matcher = useMemo(() => (trimmedQuery ? makeMatcher(trimmedQuery) : null), [trimmedQuery]);
  const matchesItem = (item) => {
    if (!matcher) return true;
    const hay = [item.title, item.excerpt, item.description, item.summary, item.tag, item.seo?.keywords]
      .filter(Boolean)
      .join(" ");
    return matcher(hay);
  };

  const posts = useMemo(() => allPosts.filter(matchesItem), [allPosts, matcher]);
  const guides = useMemo(() => allGuides.filter(matchesItem), [allGuides, matcher]);

  const showPosts = tab === "all" || tab === "articles";
  const showGuides = tab === "all" || tab === "guides";
  const hasVisibleResults = (showPosts && posts.length > 0) || (showGuides && guides.length > 0);

  const tabs = [
    { id: "all", label: `All (${guides.length + posts.length})` },
    { id: "guides", label: `Technical Guides (${guides.length})` },
    { id: "articles", label: `Weekly Blogs (${posts.length})` },
  ];

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (subBusy) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;
    setSubBusy(true);
    setSubError(false);
    const payload = {
      name: user?.name || "Weekly blog subscriber",
      email: cleanEmail,
      topic: "Weekly blog subscription",
      message: "Please send weekly Aurex workshop notes, compliance guides and stock updates.",
    };
    try {
      if (user) {
        await addEnquiry(payload);
      } else {
        try {
          await addEnquiry(payload);
        } catch {
          const raw = localStorage.getItem("aurex_newsletter_subscribers") || "[]";
          const subs = JSON.parse(raw);
          subs.push({ email: cleanEmail, source: "blogs", subscribedAt: new Date().toISOString() });
          localStorage.setItem("aurex_newsletter_subscribers", JSON.stringify(subs));
        }
      }
    } catch {
      setSubBusy(false);
      setSubError(true);
      return;
    }
    setSubBusy(false);
    setSubDone(true);
    setEmail("");
    notify.success({
      kicker: "WEEKLY BLOGS SUBSCRIBED",
      title: "Subscribed Successfully!",
      message: "You'll receive our weekly workshop notes and compliance guides.",
      icon: "mail",
      sound: true,
    });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <p className="text-[12px] text-faint">
        <Link to="/" className="hover:text-navy hover:underline">Home</Link> /{" "}
        <span className="font-semibold text-ink">Blogs</span>
      </p>
      <div className="mt-1 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            Truck &amp; Trailer Parts Blogs &amp; Guides
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-steel">
            Weekly workshop notes, fleet maintenance updates and plain-English buying guides from our Campbellfield VIC trade team: VSB 12 compliance, ADR 106/00 side guards, cargo tracks, trailer hardware and tail lifts.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2" role="tablist" aria-label="Filter blogs and guides">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-md border px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === t.id
                  ? "border-gold bg-gold text-ink"
                  : "border-line-dark bg-white text-steel hover:border-ink hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search blogs &amp; guides (e.g. VSB 12, tail lift, E-track)..."
            aria-label="Search blogs and technical guides"
            className="h-10 w-full rounded-md border border-line-dark bg-white pl-9 pr-9 text-sm text-ink outline-none transition placeholder:text-faint focus:border-navy"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-faint hover:bg-mist hover:text-ink"
            >
              <X size={15} />
            </button>
          )}
        </div>
        {trimmedQuery && (
          <p className="text-xs font-semibold text-steel">
            Showing {guides.length + posts.length} result{guides.length + posts.length === 1 ? "" : "s"} for &ldquo;{trimmedQuery}&rdquo;
          </p>
        )}
      </div>

      {!hasVisibleResults && (
        <div className="mt-8 rounded-md border border-line bg-mist/60 px-5 py-10 text-center">
          <p className="text-base font-extrabold text-ink">No matching blogs or guides found</p>
          <p className="mt-1 text-sm text-steel">Try another keyword like VSB 12, ADR 106/00, E-track, hinges or tail lift.</p>
          <button
            type="button"
            onClick={() => { setQuery(""); setTab("all"); }}
            className="mt-4 rounded-md bg-gold px-4 py-2 text-xs font-bold text-ink transition-colors hover:bg-navy hover:text-white"
          >
            Reset filters
          </button>
        </div>
      )}

      {showPosts && posts.length > 0 && (
        <section className="mt-8">
          {tab === "all" && (
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-extrabold tracking-tight">Latest Weekly Blogs &amp; Counter Notes</h2>
              <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-bold uppercase tracking-wider text-faint">
                {posts.length} articles
              </span>
            </div>
          )}
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((n) => {
              const img = blogImage(n);
              return (
                <li key={n.slug}>
                  <Link
                    to={`/blogs/${n.slug}`}
                    className="card-zoom group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white transition-all hover:-translate-y-1 hover:border-gold"
                  >
                    {img && (
                      <span className="block shrink-0 overflow-hidden bg-mist">
                        <SafeImage
                          src={img}
                          alt=""
                          loading="lazy"
                          className="aspect-[16/9] w-full object-cover"
                          fallbackIconSize={24}
                        />
                      </span>
                    )}
                    <span className="flex flex-1 flex-col p-4 sm:p-5">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
                        {[n.date, n.tag].filter(Boolean).join(" · ")}
                      </span>
                      <span className="mt-1 block break-words text-base font-extrabold leading-snug transition-colors group-hover:text-navy sm:text-lg">
                        {n.title}
                      </span>
                      {n.excerpt && <span className="mt-1.5 block flex-1 text-sm leading-6 text-steel">{n.excerpt}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {showGuides && (
        <section className="mt-10">
          {tab === "all" && (
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-extrabold tracking-tight">Parts &amp; Compliance Guides</h2>
              <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-bold uppercase tracking-wider text-faint">
                {guides.length} guides
              </span>
            </div>
          )}
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {guides.map((g) => (
              <li key={g.slug}>
                <GuideCard g={g} size="lg" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="weekly-blogs-subscribe" className="mt-12 rounded-md border border-line bg-mist p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              <Mail size={14} className="text-gold" /> Weekly Workshop Dispatch
            </p>
            <h2 id="weekly-blogs-subscribe" className="mt-1 text-xl font-extrabold tracking-tight text-ink">
              Subscribe for Weekly Blogs &amp; Compliance Updates
            </h2>
            <p className="mt-1 text-sm text-steel">
              Get new technical fitment guides, ADR / VSB 12 compliance notes and fresh Campbellfield VIC stock arrivals straight to your inbox.
            </p>
          </div>
          <div className="w-full max-w-md shrink-0">
            <form onSubmit={handleSubscribe} className="flex">
              <input
                type="email"
                required
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your work or personal email"
                aria-label="Email address for weekly blog updates"
                className="h-11 w-full rounded-l-md border border-line-dark bg-white px-3.5 text-sm text-ink outline-none placeholder:text-faint focus:border-navy"
              />
              <button
                type="submit"
                disabled={subBusy}
                className="h-11 shrink-0 rounded-r-md bg-gold px-5 text-sm font-bold text-ink transition-colors hover:bg-navy hover:text-white disabled:opacity-60"
              >
                {subBusy ? "Sending…" : "Subscribe"}
              </button>
            </form>
            {subError ? (
              <p role="alert" className="mt-2 text-xs font-semibold text-red-600">
                Could not subscribe right now. Please try again.
              </p>
            ) : subDone ? (
              <p className="mt-2 text-xs font-semibold text-green-700">
                Subscribed — you&apos;re on the list for weekly blogs and guides.
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-faint">
                No spam — unsubscribe anytime. We never share your email.
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
