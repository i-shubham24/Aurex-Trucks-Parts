import { useState } from "react";
import { Link } from "react-router-dom";
import { NEWS } from "../data/content";
import { GUIDES } from "../data/guides";
import { blogImage } from "../data/images";
import { useBlogs } from "../hooks/api/useBlogs";
import SafeImage from "../components/SafeImage";
import { GuideCard } from "./Guides";

/* /blogs: unified hub showing weekly CMS blog posts alongside all existing buying & compliance guides. */
export default function NewsIndex() {
  const [tab, setTab] = useState("all");
  const { data } = useBlogs({ limit: 100 });
  const apiAll = (data?.blogs || []).filter((b) => b.slug);
  const apiPosts = apiAll.filter((b) => b.type !== "GUIDE");
  const apiGuides = apiAll.filter((b) => b.type === "GUIDE");
  const posts = [...apiPosts, ...NEWS.filter((n) => !apiPosts.some((b) => b.slug === n.slug))];
  const guides = apiGuides.length > 0 ? apiGuides : GUIDES;

  const showPosts = tab === "all" || tab === "articles";
  const showGuides = tab === "all" || tab === "guides";

  const tabs = [
    { id: "all", label: `All (${guides.length + posts.length})` },
    { id: "guides", label: `Technical Guides (${guides.length})` },
    { id: "articles", label: `Weekly Blogs (${posts.length})` },
  ];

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
            Weekly workshop notes, fleet maintenance updates and plain-English buying guides from our Campbellfield VIC trade team: VSB 12 compliance, ADR 84/00 side guards, cargo tracks, trailer hardware and tail lifts.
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
                          alt={n.title}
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
    </main>
  );
}
