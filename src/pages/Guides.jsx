import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { EXPANDED_GUIDE_SLUGS, GUIDES, GUIDE_TABLE_CAPTIONS, guideFor } from "../data/guides";
import { GUIDE_COVER } from "../data/images";
import { useBlog, useBlogs } from "../hooks/api/useBlogs";
import SafeImage from "../components/SafeImage";
import { EDITORIAL_REFERENCES } from "../data/editorialReferences";
import { NEWS } from "../data/content";

const updatedOn = (iso) => {
  if (!iso) return "";
  const clean = String(iso).slice(0, 10);
  const d = new Date(`${clean}T00:00:00`);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
};

function Block({ b, defaultCaption }) {
  if (b.h) return <h2 className="pt-3 text-xl font-extrabold tracking-tight">{b.h}</h2>;
  if (b.p) return <p className="text-[15px] leading-7 text-steel">{b.p}</p>;
  if (b.list) {
    return (
      <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-steel">
        {b.list.map((li) => <li key={li}>{li}</li>)}
      </ul>
    );
  }
  if (b.table) {
    return (
      <>
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead className="bg-mist text-ink">
              <tr>{b.table.head.map((h) => <th key={h} scope="col" className="px-3 py-2 font-bold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {b.table.rows.map((row) => (
                <tr key={row.join("|")} className="border-t border-line align-top">
                  {row.map((cell, i) => i === 0
                    ? <th key={i} scope="row" className="px-3 py-2 font-bold text-ink">{cell}</th>
                    : <td key={i} className="px-3 py-2 text-steel">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(b.caption || defaultCaption) && <p className="mt-1 text-xs text-faint">{b.caption || defaultCaption}</p>}
      </>
    );
  }
  if (b.note) return <aside className="rounded-md border-l-4 border-gold bg-gold/10 px-4 py-3 text-sm leading-6 text-ink">{b.note}</aside>;
  if (b.links) {
    return (
      <ul className="flex flex-wrap gap-2">
        {b.links.map((l) => (
          <li key={l.to}>
            <Link to={l.to} className="inline-block rounded-md border border-line-dark bg-white px-3 py-1.5 text-sm font-bold text-ink transition-colors hover:border-navy hover:text-navy">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  return null;
}

export function GuideCard({ g, size = "md" }) {
  const cover = GUIDE_COVER[g.slug];
  const imgSrc = g.coverImage || g.img || cover?.src;
  const imgAlt = cover?.alt || "";
  const descText = g.description || g.excerpt || g.summary;
  const dateIso = g.updated || (g.publishedAt ? String(g.publishedAt).slice(0, 10) : g.updatedAt ? String(g.updatedAt).slice(0, 10) : "");
  return (
    <Link to={`/guides/${g.slug}`} className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white transition-colors hover:border-navy">
      {imgSrc && <SafeImage src={imgSrc} alt={imgAlt} loading="lazy" decoding="async" className="aspect-[16/9] w-full shrink-0 object-cover transition-transform duration-300 group-hover:scale-[1.02]" fallbackIconSize={24} />}
      <span className={`flex flex-1 flex-col ${size === "lg" ? "p-5" : "p-4"}`}>
        <span className={`block break-words font-extrabold leading-snug text-ink ${size === "lg" ? "text-lg" : ""}`}>{g.title}</span>
        {descText && <span className={`mt-1.5 block flex-1 text-sm text-steel ${size === "lg" ? "leading-6" : ""}`}>{descText}</span>}
        {size === "lg" && dateIso && <span className="mt-3 block font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-faint">Updated {updatedOn(dateIso)}</span>}
      </span>
    </Link>
  );
}

export default function Guide() {
  const { slug } = useParams();
  const [staticGuideResult, setStaticGuideResult] = useState({ slug: null, guide: null, error: false });
  const { data: blogData } = useBlog(slug);
  const { data: allBlogsData } = useBlogs({ limit: 100 });
  const staticGuide = guideFor(slug);
  useEffect(() => {
    let active = true;
    if (!staticGuide) return () => { active = false; };
    import("../data/guideBodies.js").then(({ guideContentFor }) => {
      if (active) setStaticGuideResult({ slug, guide: guideContentFor(slug), error: false });
    }).catch((error) => {
      console.error("Could not load the guide body.", error);
      if (active) setStaticGuideResult({ slug, guide: null, error: true });
    });
    return () => {
      active = false;
    };
  }, [slug, staticGuide]);
  const staticGuideContent = staticGuideResult.slug === slug ? staticGuideResult.guide : null;
  const staticGuideError = staticGuideResult.slug === slug && staticGuideResult.error;
  const cmsGuide = blogData?.blog?.type === "GUIDE" ? blogData.blog : null;
  const preferExpandedLocalBody = EXPANDED_GUIDE_SLUGS.has(slug) && staticGuideContent?.body?.length > 0;
  const guide = cmsGuide
    ? {
        ...staticGuideContent,
        ...staticGuide,
        ...cmsGuide,
        ...(preferExpandedLocalBody
          ? { body: staticGuideContent.body }
          : !cmsGuide.body?.length && staticGuideContent?.body
            ? { body: staticGuideContent.body }
            : {}),
      }
    : staticGuideContent || staticGuide;

  if (!guide) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold">Guide not found</h1>
        <Link to="/blogs" className="mt-4 inline-block rounded bg-gold px-6 py-2.5 text-sm font-bold text-ink">All blogs &amp; guides</Link>
      </main>
    );
  }

  const cmsGuides = (allBlogsData?.blogs || []).filter((b) => b.type === "GUIDE" && b.slug);
  const guidePool = cmsGuides.length > 0 ? cmsGuides : GUIDES;
  const others = guidePool.filter((g) => g.slug !== guide.slug);
  // The weekly counter notes, so each one is linked from the guides as well as the blog index.
  const cmsPosts = (allBlogsData?.blogs || []).filter((b) => b.type !== "GUIDE" && b.slug);
  const posts = cmsPosts.length > 0 ? cmsPosts : NEWS;
  const cover = GUIDE_COVER[guide.slug];
  const heroSrc = guide.coverImage || guide.img || cover?.src;
  const heroAlt = cover?.alt || "";
  const guideDate = guide.updated || (guide.updatedAt ? String(guide.updatedAt).slice(0, 10) : guide.publishedAt ? String(guide.publishedAt).slice(0, 10) : "");
  const sources = guide.sources || staticGuide?.sources || [];
  const sourceUrls = new Set(sources.map((source) => source.url));
  const editorialReferences = (EDITORIAL_REFERENCES[slug] || [])
    .filter((reference) => !reference.external || !sourceUrls.has(reference.href));

  return (
    <main>
      <article className="mx-auto max-w-3xl px-4 pt-6">
        <p className="text-[12px] text-faint">
          <Link to="/" className="hover:text-navy hover:underline">Home</Link> /{" "}
          <Link to="/blogs" className="hover:text-navy hover:underline">Blogs</Link> /{" "}
          <span className="font-semibold text-ink">{guide.title}</span>
        </p>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight md:text-[40px]">{guide.title}</h1>
        <p className="mt-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-faint">
          {guideDate ? `Updated ${updatedOn(guideDate)} · ` : ""}Aurex trade counter, Campbellfield VIC
        </p>
        {heroSrc && <SafeImage src={heroSrc} alt={heroAlt} width="1600" height="900" loading="eager" fetchPriority="high" decoding="async" className="mt-5 aspect-[16/9] w-full rounded-md object-cover" fallbackIconSize={32} />}
        <div className="mt-6 space-y-4">
          {staticGuideError && <p role="alert" className="text-sm font-semibold text-red-600">The guide body could not be loaded. Please refresh the page.</p>}
          {Array.isArray(guide.body) && guide.body.map((b, k) => <Block key={k} b={b} defaultCaption={GUIDE_TABLE_CAPTIONS[slug]} />)}
        </div>
        {sources.length > 0 && (
          <div className="mt-8 border-t border-line pt-4 text-sm text-steel">
            <h2 className="font-extrabold text-ink">Source</h2>
            <ul className="mt-1 space-y-1">
              {sources.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-navy underline">{s.label}</a></li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-faint">This guide summarises the source document. Where they differ, the source document applies.</p>
          </div>
        )}
        {editorialReferences.length > 0 && (
          <section className="mt-6 border-t border-line pt-4 text-sm text-steel">
            <h2 className="font-extrabold text-ink">References and related parts</h2>
            <ul className="mt-2 space-y-1">
              {editorialReferences.map((reference) => (
                <li key={reference.href}>
                  {reference.external ? (
                    <a href={reference.href} target="_blank" rel="noopener noreferrer" className="text-navy underline">{reference.label}</a>
                  ) : (
                    <Link to={reference.href} className="text-navy underline">{reference.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-md bg-ink p-5 text-white">
          <p className="text-[15px] font-extrabold">Not sure which part fits?</p>
          <Link to="/contact" className="rounded bg-gold px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white">
            Ask the counter
          </Link>
        </div>
      </article>
      <section className="mx-auto max-w-5xl px-4 pb-12 pt-10">
        <h2 className="text-xl font-extrabold tracking-tight">More guides</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {others.map((g) => <li key={g.slug}><GuideCard g={g} /></li>)}
        </ul>
        {posts.length > 0 && (
          <>
            <h2 className="mt-8 text-xl font-extrabold tracking-tight">More from the counter</h2>
            <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link to={`/blogs/${p.slug}`} className="font-semibold text-navy underline-offset-2 hover:underline">{p.title}</Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}

export function GuidesIndex() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <p className="text-[12px] text-faint">
        <Link to="/" className="hover:text-navy hover:underline">Home</Link> / <span className="font-semibold text-ink">Guides</span>
      </p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">Truck &amp; Trailer Parts Guides</h1>
      <p className="mt-1 max-w-2xl text-sm text-steel">
        Plain-English buying and sizing guides from our Australian trade team: VSB 12 compliance, ADR 84/00 side guards, cargo restraint tracks, door hardware, tippers and tail lifts.
      </p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GUIDES.map((g) => <li key={g.slug}><GuideCard g={g} size="lg" /></li>)}
      </ul>
    </main>
  );
}
