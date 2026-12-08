import { Link } from "react-router-dom";
import { NEWS } from "../data/content";
import { blogImage } from "../data/images";
import { useBlogs } from "../hooks/api/useBlogs";

/* /news: every Stock Notes story, newest first. CMS posts replace the built-in NEWS copy, as on the homepage. */
export default function NewsIndex() {
  const { data } = useBlogs({ limit: 50 });
  const apiPosts = (data?.blogs || []).filter((b) => b.slug);
  const posts = [...apiPosts, ...NEWS.filter((n) => !apiPosts.some((b) => b.slug === n.slug))];

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <p className="text-[12px] text-faint">
        <Link to="/" className="hover:text-navy hover:underline">Home</Link> / <span className="font-semibold text-ink">Stock Notes</span>
      </p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight md:text-4xl">Stock Notes: New Ranges &amp; Counter Updates</h1>
      <p className="mt-1 max-w-2xl text-sm text-steel">
        New truck and trailer parts on the shelf at our Campbellfield VIC counter, range updates and practical fitting notes from the Aurex trade team.
      </p>
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((n) => {
          const img = blogImage(n);
          return (
            <li key={n.slug}>
              <Link
                to={`/news/${n.slug}`}
                className="card-zoom group block h-full overflow-hidden rounded-md border border-line bg-white transition-all hover:-translate-y-1 hover:border-gold"
              >
                {img && (
                  <span className="block overflow-hidden bg-mist">
                    <img src={img} alt={n.title} loading="lazy" className="aspect-[16/9] w-full object-cover" />
                  </span>
                )}
                <span className="block p-4">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
                    {[n.date, n.tag].filter(Boolean).join(" · ")}
                  </span>
                  <span className="mt-1 block font-extrabold leading-snug transition-colors group-hover:text-navy">{n.title}</span>
                  {n.excerpt && <span className="mt-1 block text-sm leading-6 text-steel">{n.excerpt}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
