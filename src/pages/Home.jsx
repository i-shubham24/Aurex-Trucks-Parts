import { Link } from "react-router-dom";
import { HOME_CONTENT } from "../data/homeContent";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, ClipboardCheck, Headset, Phone, Truck } from "lucide-react";
import { formatAUD } from "../data/products";
import { FAQS } from "../data/company";
import { useCompany, useSite } from "../store/site";
import { NEWS, TESTIMONIALS } from "../data/content";
import { PHOTO, blogImage, imgFor } from "../data/images";
import { useCart } from "../store/cart";
import ProductCard from "../components/ProductCard";
import LazySection from "../components/LazySection";
import { cld } from "../utils/img";
import SafeImage from "../components/SafeImage";
import { useCategories, DEFAULT_CATEGORIES } from "../hooks/api/useCategories";
import { CategoryTilesSkeleton } from "../components/CategorySkeleton";
import { useCarousel, DEFAULT_CAROUSEL_SLIDES } from "../hooks/api/useCarousel";
import { HeroSkeleton } from "../components/HeroSkeleton";
import { useProducts } from "../hooks/api/useProducts";
import { ProductGridSkeleton } from "../components/ProductCardSkeleton";
import { useBlogs } from "../hooks/api/useBlogs";
import { useTestimonials } from "../hooks/api/useReviews";

const HERO_LARGE = "/images/web/aurex-tail-lift.webp";
const HERO_SMALL = "/images/web/aurex-tail-lift-768.webp";


function SecHead({ title, link, linkLabel }) {
  const Cmp = link && link.startsWith("/") ? Link : "a";
  const props = link && link.startsWith("/") ? { to: link } : { href: link };
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="text-2xl font-extrabold tracking-tight md:text-[28px]">{title}</h2>
      {link && <Cmp {...props} className="flex shrink-0 items-center gap-1 text-[13px] font-bold text-steel transition-colors hover:text-navy">{linkLabel || "View all"} <ArrowRight size={14} /></Cmp>}
    </div>
  );
}

const NO_SLIDES = [];

function Hero() {
  const { data, isLoading, isError } = useCarousel();
  // A failed request (rate limit, timeout) shows the built-in slides instead of no hero at all.
  const slides = data?.length ? data : isError ? DEFAULT_CAROUSEL_SLIDES : data || NO_SLIDES;
  const [i, setI] = useState(0);

  const nextSlide = () => {
    if (slides.length === 0) return;
    setI((v) => (v + 1) % slides.length);
  };

  const prevSlide = () => {
    if (slides.length === 0) return;
    setI((v) => (v - 1 + slides.length) % slides.length);
  };

  useEffect(() => {
    if (!slides || slides.length === 0) return;
    const id = setInterval(() => setI((v) => (v + 1) % slides.length), 4000);
    return () => clearInterval(id);
  }, [slides]);

  if (slides.length === 0 && isLoading) {
    return <HeroSkeleton />;
  }

  if (!slides || slides.length === 0) {
    return null;
  }

  const s = slides[i] || slides[0];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-4">
      {/* Permanent, semantic H1 matching prerender and search intent */}
      <h1 className="sr-only">{HOME_CONTENT.h1}</h1>
      <div className="relative grid grid-cols-1 overflow-hidden rounded-lg bg-mist md:grid-cols-2 md:items-center">
        <div className="px-6 py-12 md:px-12 md:py-16" key={`t-${i}-${s.id || s.title}`}>
          <h2 className="text-4xl font-extrabold leading-[1.05] tracking-tight md:text-[56px]">{s.title}</h2>
          <p className="mt-3 max-w-sm text-[15px] leading-6 text-steel">{s.subtitle || s.sub}</p>
          <div className="mt-6 flex gap-2.5 sm:gap-3">
            <Link
              to={s.buttonLink || s.href || "/shop"}
              className="flex-1 whitespace-nowrap bg-gold px-4 py-3 text-center text-[13px] font-bold text-ink transition-colors hover:bg-navy hover:text-white sm:flex-none sm:px-7 sm:text-sm"
            >
              {s.buttonText || "Explore Products"}
            </Link>
            <Link
              to={s.enquiryHref || "/tail-lift-enquiry"}
              className="flex-1 whitespace-nowrap border border-ink px-4 py-3 text-center text-[13px] font-bold transition-colors hover:bg-ink hover:text-white sm:flex-none sm:px-7 sm:text-sm"
            >
              Enquiry
            </Link>
          </div>
          <div className="mt-7 flex items-center gap-3">
            <div className="flex gap-0.5">
              {slides.map((x, k) => (
                <button
                  key={x.id || x.img || k}
                  onClick={() => setI(k)}
                  aria-label={`Slide ${k + 1}`}
                  aria-current={k === i}
                  className="group/dot flex h-8 min-w-6 items-center justify-center px-0.5"
                >
                  <span className={`block h-1.5 rounded-sm transition-all ${k === i ? "w-8 bg-gold" : "w-2.5 bg-line-dark group-hover/dot:bg-faint"}`} />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 pl-2">
              <button
                onClick={prevSlide}
                aria-label="Previous slide"
                className="flex h-9 w-9 items-center justify-center rounded border border-line bg-white text-ink transition-colors hover:border-gold hover:bg-gold md:h-8 md:w-8"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={nextSlide}
                aria-label="Next slide"
                className="flex h-9 w-9 items-center justify-center rounded border border-line bg-white text-ink transition-colors hover:border-gold hover:bg-gold md:h-8 md:w-8"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
        <div className="relative h-[260px] min-h-[260px] md:h-auto md:min-h-[380px]">
          <div className="hero-slide absolute inset-y-3 inset-x-4 rounded-md bg-gold/50 blur-[1px] md:inset-y-4 md:right-6 md:left-24" />
          {slides.map((slide, idx) => {
            const isCurrent = idx === i;
            const src = slide.image?.url || slide.img;
            if (!src) return null;

            return (
              <img
                key={slide.id || slide.title || idx}
                src={cld(src, 1400)}
                // Phones get the 768px copy of the default hero (same pair as the preload in index.html).
                {...(src === HERO_LARGE && { srcSet: `${HERO_SMALL} 768w, ${HERO_LARGE} 1280w`, sizes: "(min-width: 768px) 50vw, 100vw" })}
                alt={slide.title}
                loading={idx === 0 ? "eager" : "lazy"}
                fetchPriority={idx === 0 ? "high" : "auto"}
                decoding={idx === 0 ? "sync" : "async"}
                className={`hero-slide absolute inset-0 h-full w-full rounded-b-lg object-cover object-center [clip-path:none] md:rounded-bl-none md:rounded-r-lg md:[clip-path:polygon(12%_0,100%_0,100%_100%,0_100%)] transition-opacity duration-700 ease-in-out ${
                  isCurrent ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Tiles() {
  const { data, isLoading, isError } = useCategories();
  // Fall back to the built-in categories if the request fails, rather than dropping the section.
  const categories = data?.length ? data : isError ? DEFAULT_CATEGORIES : data || [];

  if (isLoading) {
    return <CategoryTilesSkeleton count={3} />;
  }

  if (!categories || categories.length === 0) {
    return null;
  }

  return (
    <section id="categories" className="mx-auto grid max-w-7xl scroll-mt-24 gap-4 px-4 pt-6 grid-cols-1 md:grid-cols-3">
      {categories.slice(0, 3).map((c) => {
        const imageSrc = c.image?.url || c.imageUrl;
        const lineCount = c.count ?? c.productCount ?? 0;
        return (
          <Link
            key={c.slug || c.id}
            to={`/shop/${c.slug}`}
            className="card-zoom group grid grid-cols-2 items-center overflow-hidden rounded-md border border-line bg-mist transition-colors hover:border-gold"
          >
            <span className="p-4 md:p-5">
              <span className="block text-xl font-extrabold leading-tight md:text-2xl">{c.name}</span>
              <span className="tabular mt-1.5 block text-sm font-extrabold text-primary">
                {c.tag || `${lineCount} lines`}
              </span>
              <span className="mt-2.5 inline-block text-xs font-bold text-steel transition-colors group-hover:text-navy">
                {lineCount} lines →
              </span>
            </span>
            <span className="block h-full min-h-[110px] overflow-hidden bg-mist">
              {imageSrc ? (
                <img
                  src={cld(imageSrc, 640)}
                  alt={c.name}
                  width={400}
                  height={250}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-line/40" />
              )}
            </span>
          </Link>
        );
      })}
    </section>
  );
}

const TABS = [
  { id: "best", label: "Best Sellers" },
  { id: "trailer-parts", label: "Trailer Parts" },
  { id: "accessories", label: "Accessories" },
  { id: "tail-lifts", label: "Tail Lifts" },
];

/* Category grids fetch popular hardware first, excluding signage tapes/marker plates so metal and
   rubber trailer parts headline the homepage. */
const HOME_POOL = 40;
const isSignagePart = (p) => /signage|marker/i.test(p?.sub || "");

/* One of each part type, then a second of each, and so on, so a grid reads as a wide range rather than ten
   of one thing. Signage stays out unless a caller leaves it in, in which case it goes last. */
function mixTypes(list) {
  const groups = new Map();
  for (const p of list) {
    const key = isSignagePart(p) ? "~signage" : p.sub || p.category;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  const queues = [...groups].sort(([a], [b]) => (a === "~signage") - (b === "~signage")).map(([, items]) => items);
  const out = [];
  for (let round = 0; out.length < list.length; round++) {
    for (const q of queues) if (q[round]) out.push(q[round]);
  }
  return out;
}

function Arrivals() {
  const [tab, setTab] = useState("best");

  // Best sellers are the parts ticked "Best Seller" in the admin (the API's popular sort puts them first).
  const queryParams = tab === "best"
    ? { sort: "popular", limit: 20 }
    : { category: tab, sort: "popular", limit: HOME_POOL };

  const { data, isLoading } = useProducts(queryParams);
  const items = useMemo(() => {
    const raw = (data?.products || []).filter((p) => !isSignagePart(p));
    return mixTypes(raw).slice(0, 10);
  }, [data]);

  return (
    <section id="bestsellers" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-10">
      <div className="mb-4 text-center">
        <h2 className="text-2xl font-extrabold tracking-tight md:text-[28px]">Hot Deals</h2>
        <div className="mt-2.5 flex flex-wrap justify-center gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`border px-4 py-1.5 text-[13px] font-bold transition-colors ${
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

      {isLoading && items.length === 0 ? (
        <ProductGridSkeleton count={10} />
      ) : items.length > 0 ? (
        <div className={`cap-6 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-5 transition-opacity duration-200 ${isLoading ? "opacity-75" : "opacity-100"}`}>
          {items.map((p, idx) => (
            <ProductCard key={p.sku || p.id} p={p} bare joined badges={false} eager={idx < 5} />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-steel">No products found in this category.</div>
      )}
    </section>
  );
}


function LiftsBand() {
  const ref = useRef(null);
  const { data, isLoading } = useProducts({ category: "tail-lifts", limit: 10 });
  const items = data?.products || [];

  return (
    <section className="mt-10 bg-ink py-10 text-white">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-gold">
              <span className="inline-block h-4 w-1.5 bg-gold" />Tail lifts
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-white md:text-[22px]">
              Sized for Aussie Bodies
            </h2>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              aria-label="Previous"
              onClick={() => ref.current?.scrollBy({ left: -480, behavior: "smooth" })}
              className="grid h-8 w-8 place-items-center rounded-md border border-gray-600 text-white transition-colors hover:border-gold hover:text-gold"
            >
              ←
            </button>
            <button
              aria-label="Next"
              onClick={() => ref.current?.scrollBy({ left: 480, behavior: "smooth" })}
              className="grid h-8 w-8 place-items-center rounded-md bg-gold font-bold text-ink transition-colors hover:bg-white"
            >
              →
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="w-[270px] shrink-0 rounded-md border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-3 md:w-[300px]">
                <div className="shimmer aspect-[4/3] w-full rounded bg-zinc-800" />
                <div className="shimmer h-3.5 w-24 rounded bg-zinc-800" />
                <div className="shimmer h-5 w-3/4 rounded bg-zinc-800" />
                <div className="shimmer h-3 w-1/2 rounded bg-zinc-800" />
                <div className="flex items-center justify-between pt-2">
                  <div className="shimmer h-6 w-24 rounded bg-zinc-800" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div ref={ref} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1">
            {items.map((p, idx) => (
              <div key={p.sku || p.id} className="w-[270px] shrink-0 snap-start md:w-[300px]">
                <ProductCard key={p.sku || p.id} p={p} bare badges={false} eager={idx < 4} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function TrailerBlock() {
  // Show popular metal & rubber hardware parts across trailer sub-categories (never signage tapes).
  const { data, isLoading } = useProducts({ category: "trailer-parts", sort: "popular", limit: HOME_POOL });
  const { data: categories = [] } = useCategories();
  const trailerCat = categories.find((c) => c.slug === "trailer-parts");
  const parts = useMemo(() => {
    const hardware = (data?.products || []).filter((p) => !isSignagePart(p));
    return mixTypes(hardware).slice(0, 10);
  }, [data]);
  const totalCount = trailerCat?.count ?? trailerCat?.productCount ?? data?.pagination?.total ?? (parts.length > 0 ? parts.length : 114);

  return (
    <section id="cat-trailer-parts" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight md:text-[28px]">Commercial Trailer Parts & Hardware</h2>
          <p className="mt-1 max-w-xl text-[13px] text-steel">
            Heavy-duty hinges, locks, door seals, rollers, and fasteners in stock VIC. Shipped Australia-wide from Campbellfield.
          </p>
        </div>
        <Link
          to="/shop/trailer-parts"
          className="btn-fill border border-ink px-5 py-2.5 text-sm font-bold transition-colors hover:bg-navy hover:border-navy hover:text-white"
        >
          View All {totalCount} Trailer Parts →
        </Link>
      </div>

      {isLoading ? (
        <ProductGridSkeleton count={10} />
      ) : parts.length > 0 ? (
        <div className="cap-6 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-5">
          {parts.map((p) => (
            <ProductCard key={p.sku || p.id} p={p} joined badges={false} />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center text-steel">No trailer parts currently available.</div>
      )}
    </section>
  );
}

function CounterBand() {
  const { data: categories = [] } = useCategories();
  const totalLines = categories.reduce((sum, c) => sum + (c.count ?? c.productCount ?? 0), 0) || 136;

  return (
    <section className="mt-12 bg-mist border-y border-line">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-primary">Campbellfield Trade Desk & Warehouse</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink md:text-4xl">
              {totalLines}+ Commercial Lines in Stock. Pick Up Today.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-steel">
              Our Campbellfield hub holds complete inventory for heavy transport fleets, commercial bodybuilders, and repair workshops. Walk in for trade counter collection or order online for courier delivery.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-line bg-white p-3.5 shadow-xs">
                <p className="font-mono text-xs font-bold uppercase text-primary">Trade Desk Hours</p>
                <p className="mt-1 text-sm font-bold text-ink">Mon – Fri: 9:00am – 5:00pm</p>
                <p className="text-xs text-steel">Closed weekends</p>
              </div>
              <div className="rounded-md border border-line bg-white p-3.5 shadow-xs">
                <p className="font-mono text-xs font-bold uppercase text-primary">Freight</p>
                <p className="mt-1 text-sm font-bold text-ink">Courier Delivery Aus-Wide</p>
                <p className="text-xs text-steel">Live rates at checkout</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/contact"
                className="inline-flex items-center gap-1.5 rounded-md bg-ink px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-navy"
              >
                Directions & Hours <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-lg border-2 border-ink bg-white shadow-[0_16px_36px_rgba(0,32,73,0.14)]">
              <img
                src={PHOTO.tradeCounter}
                alt="Aurex Truck Parts Campbellfield Trade Counter and Warehouse"
                width={800}
                height={500}
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full object-cover"
              />
              <p className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider">
                <span className="text-primary">Melbourne Warehouse · VIC 3061</span>
                <span className="text-steel">{totalLines}+ lines in stock</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const TAG_LINKS = { "Tail Lifts": "/shop/tail-lifts", "Trailer Parts": "/shop/trailer-parts", "Accessories": "/shop/accessories", "Tool Boxes": "/shop/accessories" };

const articleHref = (n) => (n.slug ? `/blogs/${n.slug}` : TAG_LINKS[n.tag] || "/shop");

function Blog() {
  const { data: blogData, isLoading } = useBlogs({ limit: 20 });
  const nonGuidePosts = (blogData?.blogs || []).filter((b) => b.type !== "GUIDE");
  const posts = nonGuidePosts.length > 0 ? nonGuidePosts.slice(0, 4) : NEWS.slice(0, 4);
  const [lead, ...rest] = posts;

  if (isLoading) {
    return (
      <section className="mx-auto max-w-7xl px-4 pt-12">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="shimmer aspect-[16/9] w-full rounded-md bg-mist" />
          <div className="grid gap-4">
            <div className="shimmer h-24 w-full rounded-md bg-mist" />
            <div className="shimmer h-24 w-full rounded-md bg-mist" />
            <div className="shimmer h-24 w-full rounded-md bg-mist" />
          </div>
        </div>
      </section>
    );
  }

  if (!lead) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-faint">From the counter</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight md:text-[28px]">Stock Notes &amp; Workshop News</h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <Link to="/blogs" className="text-[13px] font-bold text-navy underline underline-offset-4 hover:text-gold">
            All blogs &amp; guides →
          </Link>
          <span className="font-mono text-[11px] font-bold text-faint">N01 / N{String(posts.length).padStart(2, "0")}</span>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Link to={articleHref(lead)} className="card-zoom group flex flex-col border-2 border-ink bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,32,73,0.18)]">
          <span className="relative block overflow-hidden bg-mist">
            <SafeImage
              src={blogImage(lead)}
              alt={lead.title}
              loading="lazy"
              className="aspect-[16/9] w-full object-cover"
              fallbackIconSize={32}
            />
          </span>
          <span className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-2 p-4 sm:p-5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-faint">
              <span className="text-primary">{lead.tag || "News"}</span>{lead.date ? ` · ${lead.date}` : ""}
            </span>
            <span className="min-w-0 basis-full sm:basis-auto sm:flex-1">
              <span className="block break-words text-xl font-extrabold leading-snug transition-colors group-hover:text-navy md:text-2xl">{lead.title}</span>
            </span>
            <span className="text-[13px] font-bold text-navy underline underline-offset-4 transition-all group-hover:gap-2 group-hover:text-gold">Read →</span>
          </span>
        </Link>
        <div className="grid content-start gap-4">
          {rest.map((n, k) => (
            <Link key={n.slug || n.id || n.title} to={articleHref(n)} className="card-zoom group grid grid-cols-1 border-2 border-ink bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(0,32,73,0.18)] sm:grid-cols-[200px_minmax(0,1fr)]">
              <span className="relative block aspect-[16/9] overflow-hidden bg-mist sm:aspect-auto sm:min-h-[120px]">
                <SafeImage
                  src={blogImage(n)}
                  alt={n.title}
                  loading="lazy"
                  className="h-full w-full object-cover sm:absolute sm:inset-0"
                  fallbackIconSize={20}
                />
              </span>
              <span className="flex min-w-0 flex-col justify-center gap-1.5 p-4">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-faint">
                  <span className="text-gold">N{String(k + 2).padStart(2, "0")}</span>
                  <span>{[n.date, n.tag].filter(Boolean).join(" · ").toUpperCase()}</span>
                </span>
                <span className="break-words text-[16px] font-extrabold leading-snug transition-colors group-hover:text-navy">{n.title}</span>
                <span className="text-[13px] font-bold text-navy underline underline-offset-4 transition-colors group-hover:text-gold">Read →</span>
              </span>
            </Link>
          ))}
          <Link to="/contact" className="flex items-center justify-between gap-3 rounded-md border border-gold bg-gold/15 px-5 py-4 transition-colors hover:bg-gold/25">
            <span className="text-[15px] font-extrabold text-ink">After something older? Ask the counter.</span>
            <ArrowRight size={16} className="shrink-0 text-navy" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Trust() {
  const { settings } = useSite();
  const items = [
    [Truck, "Melbourne & AU Freight", "Live courier rates by weight, size and postcode, plus free Campbellfield pickup."],
    [ClipboardCheck, "VIN-Matched Quotes", "Send VIN or photos for an exact price from our Melbourne counter."],
    [BadgeCheck, "VIN Matched Catalogue", "Every line crossed to make, model and OEM."],
    [Headset, "Talk to a Specialist", "Real advice from the Campbellfield VIC counter, no scripts."],
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 pt-10">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([Icon, t, d]) => (
          <div key={t} className="group rounded-md border border-line bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-gold hover:shadow-[0_10px_24px_rgba(0,0,0,0.08)]">
            <span className="grid h-10 w-10 place-items-center rounded-md bg-gold text-ink transition-colors group-hover:bg-navy group-hover:text-white"><Icon size={19} /></span>
            <p className="mt-3 text-sm font-bold">{t}</p>
            <p className="mt-1 text-[13px] leading-5 text-steel">{d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* The same testimonial saved more than once would make the carousel look stuck on one slide. */
const uniqueTestimonials = (list) => {
  const seen = new Set();
  return list.filter((t) => {
    const key = `${t.name}|${t.quote}`.toLowerCase().replace(/\s+/g, " ").trim();
    if (!t.quote || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

function Reviews() {
  const { data: dbTestimonials } = useTestimonials();
  const fromDb = uniqueTestimonials(dbTestimonials || []);
  const items = fromDb.length > 0 ? fromDb : TESTIMONIALS;
  const [current, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const i = current % items.length;
  // Advances on its own; a click on an arrow or dot restarts the countdown from that slide.
  useEffect(() => {
    if (paused || items.length < 2) return;
    const id = setTimeout(() => setI((i + 1) % items.length), 4000);
    return () => clearTimeout(id);
  }, [i, paused, items.length]);
  const r = items[i];
  const initials = (r?.name || 'Aurex').split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <section id="reviews" className="mt-12 scroll-mt-24 overflow-hidden bg-ink py-14 text-white">
      {/* Holds still only while a keyboard user is on the controls; mouse hover and taps don't stop it. */}
      <div className="mx-auto max-w-4xl px-4 text-center" onFocus={(e) => setPaused(e.target.matches(":focus-visible"))} onBlur={() => setPaused(false)}>

        <p className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-gold"><span className="inline-block h-4 w-1.5 bg-gold" />Reviews</p>
        <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white md:text-[28px]">Trusted at Counters Across the Country</h2>
        <div key={i} className="fade-in mt-6">
          <p className="font-serif text-6xl leading-none text-gold">“</p>
          <blockquote className="-mt-4 text-xl font-medium leading-8 text-white md:text-2xl md:leading-10">{r.quote}</blockquote>
          <div className="mt-5 flex items-center justify-center gap-1 text-gold">
            {Array.from({ length: r.rating || 5 }).map((_, idx) => (
              <span key={idx}>★</span>
            ))}
          </div>
          <p className="mt-3 flex items-center justify-center gap-2.5">
            <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-md bg-gold text-sm font-extrabold text-ink ring-2 ring-gold/60">
              {initials}
              {r.img && <img src={r.img} alt={r.name} width={44} height={44} loading="lazy" decoding="async" onError={(e) => e.currentTarget.remove()} className="absolute inset-0 h-full w-full object-cover" />}
            </span>
            <span className="text-left"><span className="block text-sm font-bold text-white">{r.name}</span><span className="block text-xs text-gray-400">{r.role}</span></span>
          </p>
        </div>
        <div className="mt-7 flex items-center justify-center gap-4">
          <button onClick={() => setI((i + items.length - 1) % items.length)} aria-label="Previous review" className="grid h-8 w-8 place-items-center rounded-md border border-gray-600 text-white transition-colors hover:border-gold hover:text-gold">←</button>
          <div className="flex gap-1.5">
            {items.map((x, k) => <button key={x.id || x.name || k} onClick={() => setI(k)} aria-label={`Review ${k + 1}`} aria-current={k === i} className="group/dot flex h-8 min-w-6 items-center justify-center px-0.5"><span className={`block h-1.5 rounded-sm transition-all ${k === i ? "w-8 bg-gold" : "w-2.5 bg-gray-600 group-hover/dot:bg-gray-400"}`} /></button>)}
          </div>
          <button onClick={() => setI((i + 1) % items.length)} aria-label="Next review" className="grid h-8 w-8 place-items-center rounded-md bg-gold font-bold text-ink transition-colors hover:bg-white">→</button>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">FAQ</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight md:text-[28px]">Straight Answers</h2>
          <p className="mt-2 text-sm leading-6 text-steel">The questions we hear at the counter every week. Anything else, call and ask.</p>
          <Link to="/contact" className="mt-4 block rounded-md bg-ink py-3 text-center text-sm font-bold text-white transition-colors hover:bg-navy">Contact Page →</Link>
        </div>
        <div className="divide-y divide-line rounded-md border border-line bg-white">
          {FAQS.map((f, k) => {
            const isOpen = open === k;
            return (
              <div key={f.q}>
                <button onClick={() => setOpen(isOpen ? -1 : k)} className="flex w-full items-center gap-3 px-5 py-4 text-left">
                  <span className={`font-mono text-xs ${isOpen ? "text-primary" : "text-faint"}`}>{String(k + 1).padStart(2, "0")}</span>
                  <span className={`flex-1 text-[15px] font-bold ${isOpen ? "text-primary" : ""}`}>{f.q}</span>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md text-lg font-bold leading-none transition-all duration-200 ${isOpen ? "rotate-45 bg-primary text-white" : "bg-mist text-ink"}`}>+</span>
                </button>
                <div className={`grid transition-all duration-300 ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <div className="overflow-hidden"><p className="px-5 pb-5 pl-[52px] text-sm leading-6 text-steel">{f.a}</p></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* Overview of the range: the copy on the left, a photo tile per part type on the right linking into the type
   pages. Not lazy: crawlers should see the text and links. */
function HomeIntro() {
  const COMPANY = useCompany();
  const tiles = HOME_CONTENT.links.filter(([, , sku]) => sku);
  const extras = HOME_CONTENT.links.filter(([, , sku]) => !sku);
  return (
    <section className="mx-auto max-w-7xl px-4 pt-12">
      <div className="grid grid-cols-1 gap-8 rounded-lg bg-mist p-5 md:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-10">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-primary"><span className="inline-block h-4 w-1.5 bg-gold" />The Range</p>
          <h2 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight md:text-[28px]">{HOME_CONTENT.heading}</h2>
          {HOME_CONTENT.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="mt-3 text-sm leading-6 text-steel">{p.replace("{address}", COMPANY.address)}</p>
          ))}
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 text-[12px] font-bold text-ink">
            <li className="rounded border border-line bg-white px-3 py-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-navy">Nationwide Road Freight</span>
              Live courier rates at checkout
            </li>
            <li className="rounded border border-line bg-white px-3 py-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-navy">Click &amp; Collect</span>
              Free from Campbellfield VIC
            </li>
            <li className="rounded border border-line bg-white px-3 py-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-navy">Delivery Estimate</span>
              Shown before you pay
            </li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/shop" className="inline-flex items-center gap-1.5 rounded-md bg-gold px-5 py-3 text-sm font-bold text-ink transition-colors hover:bg-navy hover:text-white">
              Shop all parts <ArrowRight size={15} />
            </Link>
            {extras.map(([label, to]) => (
              <Link key={to} to={to} className="inline-flex items-center rounded-md border border-ink bg-white px-5 py-3 text-sm font-bold text-ink transition-colors hover:border-navy hover:bg-navy hover:text-white">
                Read our {label.toLowerCase()}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-steel">
            Learn more <Link to="/about" className="font-bold text-navy underline hover:text-ink">about Aurex Truck Parts</Link>, visit our{" "}
            <Link to="/contact" className="font-bold text-navy underline hover:text-ink">Campbellfield trade counter</Link>, or view{" "}
            <Link to="/policies" className="font-bold text-navy underline hover:text-ink">shipping and returns policies</Link>.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {tiles.map(([label, to, sku]) => (
            <li key={to}>
              <Link to={to} className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white transition-colors hover:border-gold">
                <span className="block aspect-square overflow-hidden bg-white">
                  <img src={imgFor(sku)} alt={label} width={240} height={240} loading="lazy" decoding="async" className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-105" />
                </span>
                <span className="flex flex-1 items-center justify-between gap-1.5 border-t border-line px-3 py-2.5 text-[13px] font-extrabold leading-tight text-ink">
                  {label}
                  <ArrowRight size={14} className="shrink-0 text-faint transition-colors group-hover:text-navy" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main>
      <Hero />
      <Tiles />
      <Arrivals />
      <LazySection minHeight={520}><LiftsBand /></LazySection>
      <LazySection id="cat-trailer-parts" minHeight={760}><TrailerBlock /></LazySection>
      <LazySection minHeight={520}><CounterBand /></LazySection>
      <LazySection minHeight={560}><Blog /></LazySection>
      <LazySection minHeight={220}><Trust /></LazySection>
      <LazySection id="reviews" minHeight={460}><Reviews /></LazySection>
      <HomeIntro />
      <LazySection id="faq" minHeight={520}><Faq /></LazySection>
    </main>
  );
}
