import { blogImage } from "../data/images";
import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { EXPANDED_ARTICLE_SLUGS, NEWS } from "../data/content";
import { GUIDES } from "../data/guides";
import SafeImage from "../components/SafeImage";
import { useBlog, useBlogs } from "../hooks/api/useBlogs";
import { GuideCard } from "./Guides";
import { EDITORIAL_REFERENCES } from "../data/editorialReferences";

export default function Article() {
  const { slug } = useParams();
  const [staticArticleResult, setStaticArticleResult] = useState({ slug: null, article: null, error: false });

  const { data: blogData, isLoading: blogLoading } = useBlog(slug);
  const { data: allBlogsData } = useBlogs({ limit: 100 });

  const staticMetadata = NEWS.find((n) => n.slug === slug);
  const editorialReferences = EDITORIAL_REFERENCES[slug] || [];
  useEffect(() => {
    let active = true;
    if (!staticMetadata) return () => { active = false; };
    import("../data/articleBodies.js").then(({ NEWS: articles }) => {
      if (active) setStaticArticleResult({ slug, article: articles.find((article) => article.slug === slug) || null, error: false });
    }).catch((error) => {
      console.error("Could not load the article body.", error);
      if (active) setStaticArticleResult({ slug, article: null, error: true });
    });
    return () => {
      active = false;
    };
  }, [slug, staticMetadata]);

  const staticArticle = staticArticleResult.slug === slug ? staticArticleResult.article : null;
  const staticArticleError = staticArticleResult.slug === slug && staticArticleResult.error;
  const preferExpandedLocalBody = EXPANDED_ARTICLE_SLUGS.has(slug) && staticArticle?.body?.length > 0;
  const post = blogData?.blog
    ? {
        ...staticArticle,
        ...blogData.blog,
        ...(preferExpandedLocalBody
          ? { body: staticArticle.body }
          : !blogData.blog.body?.length && staticArticle?.body
            ? { body: staticArticle.body }
            : {}),
      }
    : staticArticle || staticMetadata;

  const nonGuideBlogs = (allBlogsData?.blogs || []).filter((b) => b.type !== "GUIDE");
  const others = (nonGuideBlogs.length > 0 ? nonGuideBlogs : NEWS)
    .filter((n) => n.slug !== slug)
    .slice(0, 3);

  if (blogLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <div className="shimmer h-4 w-32 rounded bg-line" />
        <div className="shimmer h-10 w-4/5 rounded bg-line" />
        <div className="shimmer aspect-[16/8] w-full rounded bg-line" />
        <div className="shimmer h-24 w-full rounded bg-line" />
      </main>
    );
  }

  if (!post) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold">Article not found</h1>
        <p className="mt-2 text-sm text-steel">That story is no longer on the counter.</p>
        <Link to="/" className="mt-5 inline-block rounded bg-gold px-6 py-3 text-sm font-bold text-ink">
          Back home
        </Link>
      </main>
    );
  }

  const imageSrc = blogImage(post);
  const parsedDate = post.date ? new Date(`${post.date} 12:00 UTC`) : null;
  const publishedDate = post.publishedAt
    ? String(post.publishedAt).slice(0, 10)
    : parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString().slice(0, 10)
      : "";
  const visibleDate = publishedDate
    ? new Date(`${publishedDate}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })
    : post.date;

  return (
    <main>
      <article className="mx-auto max-w-3xl px-4 pt-6">
        <p className="text-[12px] text-faint">
          <Link to="/" className="hover:text-navy hover:underline">Home</Link> / <Link to="/blogs" className="hover:text-navy hover:underline">Blogs</Link>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{post.tag}</span>
          {visibleDate && <time dateTime={publishedDate || undefined} className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-faint">{visibleDate}</time>}
        </div>
        <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight md:text-[40px]">{post.title}</h1>
        <p className="mt-2 text-[15px] leading-7 text-steel">{post.excerpt}</p>
        {imageSrc && (
          <div className="card-zoom mt-5 overflow-hidden rounded-md border border-line">
            <SafeImage src={imageSrc} alt="" width="1200" height="600" loading="eager" fetchPriority="high" className="aspect-[16/8] w-full object-cover" />
          </div>
        )}
        <div className="mt-6 space-y-5">
          {staticArticleError && <p role="alert" className="text-sm font-semibold text-red-600">The article body could not be loaded. Please refresh the page.</p>}
          {Array.isArray(post.body) && post.body.length > 0 ? (
            post.body.map((b, k) => (
              <section key={k}>
                {b.h && <h2 className="text-xl font-extrabold tracking-tight">{b.h}</h2>}
                {b.p && <p className="mt-2 text-[15px] leading-7 text-steel">{b.p}</p>}
                {b.list && (
                  <ul className="mt-3 grid gap-2 rounded-md border border-gold bg-gold/10 p-4">
                    {b.list.map((li) => (
                      <li key={li} className="flex items-start gap-2 text-sm font-semibold">
                        <span className="mt-0.5 text-gold">✓</span>
                        {li}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))
          ) : post.content ? (
            <div className="text-[15px] leading-7 text-steel whitespace-pre-line">{post.content}</div>
          ) : null}
        </div>
        {editorialReferences.length > 0 && (
          <section className="mt-8 border-t border-line pt-4 text-sm text-steel">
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
          <p className="text-[15px] font-extrabold">Talk specs with the counter?</p>
          <Link
            to="/contact"
            className="flex items-center gap-2 rounded bg-gold px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-white"
          >
            Contact the counter
          </Link>
        </div>
      </article>

      <section className="mx-auto max-w-7xl px-4 pt-10">
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight">More from the counter</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {others.map((n) => {
            const cardImg = blogImage(n);
            return (
              <Link
                key={n.slug || n.id}
                to={`/blogs/${n.slug}`}
                className="card-zoom group overflow-hidden rounded-md border border-line bg-white transition-all hover:-translate-y-1 hover:border-gold"
              >
                {cardImg && (
                  <span className="block overflow-hidden bg-mist">
                    <img src={cardImg} alt="" width="640" height="360" loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
                  </span>
                )}
                <span className="block p-4">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
                    {n.date} · {n.tag}
                  </span>
                  <span className="mt-1 block font-extrabold leading-snug transition-colors group-hover:text-navy">
                    {n.title}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-10 pb-4">
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Parts guides</h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {((allBlogsData?.blogs || []).filter((b) => b.type === "GUIDE" && b.slug).length > 0
            ? (allBlogsData?.blogs || []).filter((b) => b.type === "GUIDE" && b.slug)
            : GUIDES
          ).map((g) => <li key={g.slug}><GuideCard g={g} /></li>)}
        </ul>
        <Link
          to="/blogs"
          className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-navy hover:underline"
        >
          <ArrowLeft size={15} /> All blogs &amp; guides
        </Link>
      </section>
    </main>
  );
}
