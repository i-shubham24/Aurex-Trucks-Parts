/**
 * Build-time HTML for crawlers that don't run JavaScript (AI answer engines, parts of Bing, link previews).
 * Runs after `vite build` (see vite.config.js) and writes, into dist/:
 *   - app.html: the plain app shell. vercel.json rewrites every app route without its own file to it.
 *   - 404.html: the app shell with a "not found" snapshot, served for any other path with a 404 status.
 *   - sitemap-pages.xml: guides and type pages (the API's sitemap.xml covers the catalogue).
 *   - llms.txt: a plain-text map of the site and the business for AI assistants, from the same data as the pages.
 *   - <path>/index.html snapshots for products, categories, types, guides, articles and static pages, and
 *     index.html for the homepage. Each has the page's real <head> and a plain-HTML copy of its content.
 *
 * The live app is unchanged: index.html hides #seo-snapshot as soon as JavaScript runs, and React replaces
 * #root on load (createRoot, no hydration), so visitors never see it. Pages added after a deploy fall back to
 * app.html until the next build (the API triggers one on catalogue edits).
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getPageMeta, safeJsonLd, SITE } from "../src/seo/meta.js";
import { normalizeProduct } from "../src/api/normalizers/product.normalizer.js";
import { normalizeCategory } from "../src/api/normalizers/category.normalizer.js";
import { GUIDE_COVER, productImage } from "../src/data/images.js";
import { EXPANDED_ARTICLE_SLUGS, NEWS } from "../src/data/content.js";
import { COMPANY, CONTACT_LOCAL, FAQS } from "../src/data/company.js";
import { buildPolicies, POLICIES_UPDATED } from "../src/data/policies.js";
import { formatAUD } from "../src/data/products.js";
import { CATEGORY_CONTENT, CATEGORY_NAMES, HOME_CONTENT, SUB_CONTENT, subSlug } from "../src/data/seoContent.js";
import { EXPANDED_GUIDE_SLUGS, GUIDES, GUIDE_TABLE_CAPTIONS, guideFor } from "../src/data/guides.js";
import { guideContentFor } from "../src/data/guideBodies.js";
import { NEWS as ARTICLE_BODIES } from "../src/data/articleBodies.js";
import { EDITORIAL_REFERENCES } from "../src/data/editorialReferences.js";

const API = (process.env.PRERENDER_API_URL || "https://truck-parts-api.vercel.app/api/v1").replace(/\/$/, "");
const STATIC_PAGES = ["/about", "/contact", "/policies", "/shipping", "/returns", "/warranty", "/terms", "/privacy", "/tail-lift-enquiry", "/track", "/thank-you"];
const SAFE_SEGMENT = /^[A-Za-z0-9._-]+$/;

const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const jsonLd = (obj) => safeJsonLd(obj);
const priceText = (p) => {
  const formatted = formatAUD(p.price);
  return formatted === "Enquire Price" ? "Price on application: request a quote" : formatted;
};
const productLink = (p) => `<a href="/product/${encodeURIComponent(p.slug || p.sku)}" aria-label="${esc(p.name)} (part ${esc(p.sku)})">${esc(p.name)}</a> (${esc(p.sku)}) ${esc(priceText(p))}`;
const linkList = (links) => `<ul>${links.map(([label, to]) => `<li><a href="${esc(to)}">${esc(label)}</a></li>`).join("")}</ul>`;
const editorialReferenceList = (slug, existingUrls = []) => {
  const existing = new Set(existingUrls);
  const references = (EDITORIAL_REFERENCES[slug] || []).filter((reference) => !existing.has(reference.href));
  if (!references.length) return "";
  return `<section><h2>References and related parts</h2><ul>${references.map((reference) =>
    `<li><a href="${esc(reference.href)}"${reference.external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(reference.label)}</a></li>`
  ).join("")}</ul></section>`;
};
const crumbs = (trail) => `<nav aria-label="Breadcrumb">${trail.map(([label, to], i) => (i < trail.length - 1 ? `<a href="${esc(to)}">${esc(label)}</a>` : esc(label))).join(" › ")}</nav>`;
const publishedDate = (post) => {
  if (post.publishedAt) return String(post.publishedAt).slice(0, 10);
  if (!post.date) return "";
  const date = new Date(`${post.date} 12:00 UTC`);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};
const visibleDate = (iso) => {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
};

/* Retry with backoff: a busy or cold-redeploying API (rate limit, 503, cold start) shouldn't cost a page its snapshot. */
async function getJson(url, retries = 3, attempt = 0) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) {
      const retryAfter = Number(res.headers.get("retry-after"));
      const err = new Error(`${url} answered ${res.status}`);
      err.retryAfterMs = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 15000) : 0;
      throw err;
    }
    return await res.json();
  } catch (err) {
    if (retries <= 0) throw err;
    const waitMs = err.retryAfterMs || Math.min(1500 * 2 ** attempt, 8000);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    return getJson(url, retries - 1, attempt + 1);
  }
}

/* Swaps one attribute value in the built shell, failing loudly if the template no longer has the tag. */
function setTagContent(html, attr, key, value) {
  const rx = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`);
  if (!rx.test(html)) throw new Error(`index.html has no <meta ${attr}="${key}">`);
  return html.replace(rx, (_, open, close) => `${open}${esc(value)}${close}`);
}

const IS_NON_PROD = Boolean(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production");

function pageHtml(template, pathname, { product = null, blog = null, items = null, body, canonical = true }) {
  const meta = getPageMeta(pathname, { product, blog, items });
  const robots = IS_NON_PROD ? "noindex, nofollow" : meta.robots;
  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`);
  html = setTagContent(html, "name", "description", meta.desc);
  if (meta.keywords) html = setTagContent(html, "name", "keywords", meta.keywords);
  html = setTagContent(html, "name", "robots", robots);
  html = setTagContent(html, "property", "og:type", meta.ogType || "website");
  // The template's og:url points at the homepage: rewrite it in place (a second og:url later in <head> loses to
  // the first one) and drop it where the page has no canonical.
  html = canonical
    ? setTagContent(html, "property", "og:url", meta.canonical)
    : html.replace(/\s*<meta property="og:url" content="[^"]*" \/>/, "");
  html = setTagContent(html, "property", "og:title", meta.title);
  html = setTagContent(html, "property", "og:description", meta.desc);
  html = setTagContent(html, "property", "og:image", meta.image);
  html = setTagContent(html, "name", "twitter:title", meta.title);
  html = setTagContent(html, "name", "twitter:description", meta.desc);
  html = setTagContent(html, "name", "twitter:image", meta.image);
  // The homepage hero is the only page that needs its image preloaded.
  if (pathname !== "/") html = html.replace(/\s*<link rel="preload" as="image" href="\/images\/web\/aurex-tail-lift\.webp"[^>]*>/, "");

  const head = [
    canonical && `<link rel="canonical" href="${esc(meta.canonical)}" />`,
    pathname.startsWith("/guides/") && GUIDE_COVER[pathname.slice("/guides/".length)]?.src
      ? `<link rel="preload" as="image" href="${esc(GUIDE_COVER[pathname.slice("/guides/".length)].src)}" fetchpriority="high" />`
      : null,
    // A product page's main photo is its largest paint: fetch it with the HTML, not after the app starts.
    product && productImage(product)
      ? `<link rel="preload" as="image" href="${esc(productImage(product))}" fetchpriority="high" />`
      : null,
    // Same ids PageMeta uses, so the app updates these scripts instead of adding second copies.
    ...meta.schemas.map((s) => `<script type="application/ld+json" id="${s.id}">${jsonLd(s.data)}</script>`),
  ].filter(Boolean);
  html = html.replace("</head>", `    ${head.join("\n    ")}\n  </head>`);
  return withSnapshot(html, body);
}

function withSnapshot(html, body) {
  if (html.includes('<div id="root"><div id="seo-snapshot">')) {
    return html.replace(/<div id="root"><div id="seo-snapshot">[\s\S]*?<\/div><\/div>/, `<div id="root"><div id="seo-snapshot">${body}</div></div>`);
  }
  if (/<div id="root">[\s\S]*?<\/div>/.test(html)) {
    return html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root"><div id="seo-snapshot">${body}</div></div>`);
  }
  if (!html.includes('<div id="root"></div>')) throw new Error('index.html has no empty <div id="root">');
  return html.replace('<div id="root"></div>', `<div id="root"><div id="seo-snapshot">${body}</div></div>`);
}

function frame(categories, main) {
  const cats = categories
    .map((c) => `<li><a href="/shop/${encodeURIComponent(c.slug)}">${esc(c.name)}</a></li>`)
    .join("");
  return `<header><p><a href="/">${esc(COMPANY.name)}</a></p><nav aria-label="Main"><ul><li><a href="/shop">Shop all parts</a></li>${cats}<li><a href="/blogs">Blogs</a></li><li><a href="/tail-lift-enquiry">Tail lift enquiry</a></li><li><a href="/about">About</a></li><li><a href="/contact">Contact</a></li></ul></nav></header>`
    + (main ? `<main>${main}</main>` : "")
    + `<footer><p>${esc(COMPANY.name)} (${esc(COMPANY.legalName)}), ABN ${esc(COMPANY.abn)}</p>`
    + `<p>${esc(COMPANY.address)}</p>`
    + `<p>Phone <a href="${esc(COMPANY.phoneHref)}">${esc(COMPANY.phone)}</a> · Email <a href="mailto:${esc(COMPANY.email)}">${esc(COMPANY.email)}</a></p>`
    + `<p>Trading hours: ${esc(COMPANY.hours)}</p>`
    + `<nav aria-label="Policies"><ul><li><a href="/policies">All policies</a></li><li><a href="/shipping">Shipping policy</a></li><li><a href="/returns">Returns and refunds</a></li><li><a href="/warranty">Warranty policy</a></li><li><a href="/terms">Terms and conditions</a></li><li><a href="/privacy">Privacy Policy</a></li></ul></nav></footer>`;
}

/* Notes, FAQs and guide links, as on the category and type pages (ShelfContent in Shop.jsx). */
function shelfHtml(heading, content, typeLinks) {
  if (!content) return "";
  const guides = (content.guides || []).map(guideFor).filter(Boolean);
  return `<h2>${esc(heading)}</h2>${content.notes.map((n) => `<p>${esc(n)}</p>`).join("")}`
    + (content.faqs?.length ? `<h2>Common questions</h2><dl>${content.faqs.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("")}</dl>` : "")
    + (guides.length ? `<h2>Guides</h2>${linkList(guides.map((g) => [g.title, `/guides/${g.slug}`]))}` : "")
    + (typeLinks.length ? `<h2>Shop by type</h2>${linkList(typeLinks)}` : "");
}

function productBody(p, category, related) {
  const img = productImage(p);
  const specs = Object.entries(p.specs || {}).filter(([, v]) => typeof v === "string" || typeof v === "number");
  const sub = category && SUB_CONTENT[`${category.slug}/${subSlug(p.sub)}`];
  const trail = [["Home", "/"], ["Shop", "/shop"]];
  if (category) trail.push([category.name, `/shop/${category.slug}`]);
  if (sub) trail.push([sub.name, `/shop/${category.slug}/${subSlug(p.sub)}`]);
  trail.push([p.name]);
  return crumbs(trail)
    + `<h1>${esc(p.name)}</h1>`
    + `<p>Part number ${esc(p.sku)}${p.sub ? ` · ${esc(p.sub)}` : ""}</p>`
    + (img ? `<img src="${esc(img)}" alt="${esc(p.name)}" width="800" height="600" loading="eager" fetchpriority="high" decoding="async" />` : "")
    + `<p><strong>${esc(priceText(p))}</strong> · ${esc(p.stockStatus)}</p>`
    + (p.desc && p.desc !== p.name ? `<p>${esc(p.desc)}</p>` : "")
    + (p.fit ? `<p>Fits: ${esc(p.fit)}</p>` : "")
    + (specs.length ? `<h2>Specifications</h2><table><tbody>${specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>` : "")
    + (related.length ? `<h2>You May Also Need</h2><ul>${related.map((s) => `<li>${productLink(s)}</li>`).join("")}</ul>` : "");
}

/* The weekly counter notes, linked from every guide and story so none of them hangs off the blog index alone. */
const postLinks = (posts, exceptSlug) => {
  const others = posts.filter((p) => p.slug && p.slug !== exceptSlug);
  return others.length ? `<h2>More from the counter</h2>${linkList(others.map((p) => [p.title, `/blogs/${p.slug}`]))}` : "";
};

function guideBody(g, posts = []) {
  const localGuide = guideContentFor(g.slug);
  g = EXPANDED_GUIDE_SLUGS.has(g.slug) && localGuide?.body?.length
    ? { ...g, body: localGuide.body }
    : g.body?.length ? g : localGuide || g;
  const block = (b) => {
    if (b.h) return `<h2>${esc(b.h)}</h2>`;
    if (b.p) return `<p>${esc(b.p)}</p>`;
    if (b.list) return `<ul>${b.list.map((li) => `<li>${esc(li)}</li>`).join("")}</ul>`;
    if (b.table) {
      const caption = b.caption || GUIDE_TABLE_CAPTIONS[g.slug];
      return `<table><thead><tr>${b.table.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>${caption ? `<p>${esc(caption)}</p>` : ""}`;
    }
    if (b.note) return `<aside><p>${esc(b.note)}</p></aside>`;
    if (b.links) return linkList(b.links.map((l) => [l.label, l.to]));
    return "";
  };
  const sources = Array.isArray(g.sources) ? g.sources : Array.isArray(localGuide?.sources) ? localGuide.sources : [];
  return crumbs([["Home", "/"], ["Blogs", "/blogs"], [g.title]])
    + `<article><h1>${esc(g.title)}</h1><p>Updated ${esc(g.updated)} · Aurex trade counter, Campbellfield VIC</p>`
    + (GUIDE_COVER[g.slug] ? `<img src="${esc(GUIDE_COVER[g.slug].src)}" alt="${esc(GUIDE_COVER[g.slug].alt)}" width="1600" height="900" loading="eager" fetchpriority="high" decoding="async" />` : "")
    + g.body.map(block).join("")
    + (sources.length ? `<h2>Source</h2>${linkList(sources.map((s) => [s.label, s.url]))}` : "")
    + editorialReferenceList(g.slug, sources.map((source) => source.url))
    + "</article>"
    + postLinks(posts);
}

function articleBody(post, posts = []) {
  const localPost = ARTICLE_BODIES.find((item) => item.slug === post.slug);
  const fullPost = EXPANDED_ARTICLE_SLUGS.has(post.slug) && localPost?.body?.length
    ? { ...post, body: localPost.body }
    : post.body?.length ? post : localPost || post;
  const sections = (Array.isArray(fullPost.body) ? fullPost.body : []).map((b) =>
    (b.h ? `<h2>${esc(b.h)}</h2>` : "")
    + (b.p ? `<p>${esc(b.p)}</p>` : "")
    + (Array.isArray(b.list) ? `<ul>${b.list.map((li) => `<li>${esc(li)}</li>`).join("")}</ul>` : ""));
  const date = publishedDate(fullPost);
  return `<article><h1>${esc(fullPost.title)}</h1>`
    + (date ? `<p><time datetime="${esc(date)}">${esc(visibleDate(date))}</time></p>` : "")
    + ((fullPost.summary || fullPost.excerpt) ? `<p>${esc(fullPost.summary || fullPost.excerpt)}</p>` : "")
    + (sections.length ? sections.join("") : fullPost.content ? `<p>${esc(fullPost.content)}</p>` : "")
    + editorialReferenceList(fullPost.slug)
    + "</article>"
    + postLinks(posts, fullPost.slug)
    // Mirrors Article.jsx, which ends each story with the parts guides.
    + `<h2>Parts guides</h2>${linkList(GUIDES.map((g) => [g.title, `/guides/${g.slug}`]))}`;
}

function sitemapXml(entries) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + entries.map(([p, lastmod]) => `  <url><loc>${esc(SITE + p)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`).join("\n")
    + "\n</urlset>\n";
}
/* The API's sitemap.xml lists /policies and dynamic catalogue routes; single-policy pages, /blogs and guides live here too. */
const guideSitemapEntries = (posts = [], guides = GUIDES) => [
  ["/blogs", [...guides.map((g) => g.updated), ...posts.map((p) => p.updatedAt ? String(p.updatedAt).slice(0, 10) : "")].filter(Boolean).sort().pop() || null],
  ...guides.filter((g) => g.slug).map((g) => [`/guides/${g.slug}`, g.updated || null]),
  ...posts
    .filter((p) => p.slug)
    .map((p) => [
      `/blogs/${p.slug}`,
      p.updatedAt ? String(p.updatedAt).slice(0, 10) : p.publishedAt ? String(p.publishedAt).slice(0, 10) : null,
    ]),
  ...["/shipping", "/returns", "/warranty", "/terms", "/privacy"].map((p) => [p, null]),
];

async function write(outDir, pathname, html) {
  const dir = path.join(outDir, ...pathname.split("/").filter(Boolean));
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), html);
}

/**
 * Writes the files the routing in vercel.json depends on: app.html (the app shell), 404.html and
 * sitemap-pages.xml (guides only until prerender() adds the type pages). Needs no API, and the build fails if
 * this fails, so a deployment without them is never published. Run before prerender(), on the untouched shell.
 */
export async function writeShellPages(outDir) {
  let template = await readFile(path.join(outDir, "index.html"), "utf8");
  template = template.replace(/<!-- Organization & Local Business Schema -->[\s\S]*?<\/script>\s*/, "");
  if (/<div id="root">[\s\S]*?<\/div>/.test(template)) {
    template = template.replace(/<div id="root">[\s\S]*?<\/div>/, '<div id="root"></div>');
  }
  await writeFile(path.join(outDir, "app.html"), template);
  const body = frame([], `<h1>Page not found</h1><p>This page doesn't exist or has moved.</p><p><a href="/shop">Shop all parts</a> · <a href="/contact">Contact the counter</a></p>`);
  // An unknown path gets the same title and noindex the app gives it, and no canonical.
  await writeFile(path.join(outDir, "404.html"), pageHtml(template, "/404-not-found", { body, canonical: false }));
  await writeFile(path.join(outDir, "sitemap-pages.xml"), sitemapXml(guideSitemapEntries()));
  await writeFile(path.join(outDir, "llms.txt"), llmsTxt());
}

/* https://llmstxt.org: what the business is, how to reach it, and where each part of the range lives. */
function llmsTxt() {
  const link = (label, p) => `- [${label}](${SITE}${p}): ${getPageMeta(p).desc}`;
  return [
    `# ${COMPANY.name}`,
    "",
    "> Trade counter in Campbellfield, Melbourne supplying hydraulic tail lifts, truck and trailer body hardware and fleet accessories, shipped Australia-wide.",
    "",
    `- Business: ${COMPANY.legalName}, ABN ${COMPANY.abn}`,
    `- Address: ${COMPANY.address}`,
    `- Hours: ${COMPANY.hours} (closed weekends)`,
    `- Phone: ${COMPANY.phone} · Email: ${COMPANY.email}`,
    "- Prices are in AUD (A$) and include GST. Freight is quoted live at checkout; free Click & Collect from Campbellfield. Tail lifts and some panels are priced on application.",
    "",
    "## Shop",
    link("All products", "/shop"),
    ...Object.entries(CATEGORY_NAMES).map(([slug, name]) => link(name, `/shop/${slug}`)),
    "",
    "## Part types",
    ...Object.entries(SUB_CONTENT).map(([key, e]) => link(e.title, `/shop/${key}`)),
    "",
    "## Blogs & Guides",
    link("Truck & Trailer Blogs & Guides", "/blogs"),
    ...GUIDES.map((g) => link(g.title, `/guides/${g.slug}`)),
    "",
    "## Help",
    link("Tail lift quote", "/tail-lift-enquiry"),
    link("Contact the counter", "/contact"),
    link("Shipping, returns and policies", "/policies"),
    link("About Aurex", "/about"),
    "",
  ].join("\n");
}

/** Writes the snapshots into outDir (the Vite build output). Returns the number of pages written. */
export async function prerender(outDir) {
  const template = await readFile(path.join(outDir, "app.html"), "utf8");
  // Fail before writing anything if the template has drifted from what the helpers expect.
  pageHtml(template, "/about", { body: "" });

  const [productsRes, categoriesRes, blogsRes, settingsRes] = await Promise.allSettled([
    getJson(`${API}/products?limit=500`),
    getJson(`${API}/categories`),
    getJson(`${API}/blogs?limit=100`),
    getJson(`${API}/settings`),
  ]);
  const catalogueOk = productsRes.status === "fulfilled" && categoriesRes.status === "fulfilled";
  if (!catalogueOk) {
    if (process.env.VERCEL) throw new Error(`catalogue unavailable: ${(productsRes.reason || categoriesRes.reason)?.message}`);
    console.warn(`[prerender] catalogue unavailable, skipping shop and product pages: ${(productsRes.reason || categoriesRes.reason)?.message}`);
  }

  const raw = (res, ...keys) => {
    if (res.status !== "fulfilled") return [];
    const j = res.value;
    for (const k of keys) {
      const v = k.split(".").reduce((o, part) => o?.[part], j);
      if (Array.isArray(v)) return v;
    }
    return [];
  };
  const products = raw(productsRes, "data.products", "products", "items")
    .map(normalizeProduct)
    .filter((p) => p && SAFE_SEGMENT.test(p.sku))
    .sort((a, b) => a.sku.localeCompare(b.sku, undefined, { numeric: true }));
  const categories = raw(categoriesRes, "data.categories", "categories", "items")
    .map(normalizeCategory)
    .filter((c) => c && SAFE_SEGMENT.test(c.slug))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  if (process.env.VERCEL && (!products.length || !categories.length)) throw new Error("catalogue came back empty");
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));

  // Split CMS content into articles (/blogs/:slug) and guides (/guides/:slug), keeping local fallbacks.
  const apiAll = raw(blogsRes, "data.blogs", "blogs").filter((b) => b.slug && SAFE_SEGMENT.test(b.slug));
  const apiBlogs = apiAll.filter((b) => b.type !== "GUIDE");
  const apiGuides = apiAll.filter((b) => b.type === "GUIDE");
  const posts = [...apiBlogs, ...NEWS.filter((n) => !apiBlogs.some((b) => b.slug === n.slug))];
  const guides = [
    ...apiGuides.map((g) => {
      const fallback = guideFor(g.slug);
      return {
        ...fallback,
        ...g,
        description: g.excerpt || g.summary || fallback?.description || "",
        updated: g.updatedAt ? String(g.updatedAt).slice(0, 10) : g.publishedAt ? String(g.publishedAt).slice(0, 10) : fallback?.updated || "",
        sources: Array.isArray(g.sources) && g.sources.length > 0 ? g.sources : fallback?.sources || [],
      };
    }),
    ...GUIDES.filter((fg) => !apiGuides.some((ag) => ag.slug === fg.slug)),
  ];

  const settings = settingsRes.status === "fulfilled" ? settingsRes.value?.data?.settings || settingsRes.value?.settings || {} : {};
  const policySections = buildPolicies({ company: COMPANY, settings });
  const renderPolicySection = (sec) =>
    `<section><h2>${esc(sec.title)}</h2><p>${esc(sec.intro)}</p>`
    + sec.body.map(([h, paras]) => `<h3>${esc(h)}</h3>${paras.map((para) => `<p>${esc(para)}</p>`).join("")}`).join("")
    + `</section>`;

  let count = 0;
  for (const pathname of STATIC_PAGES) {
    const { title, desc } = getPageMeta(pathname);
    let extra = "";
    if (pathname === "/about") {
      extra = `<h2>Australian Truck &amp; Trailer Parts, Tail Lifts &amp; Heavy Vehicle Spares</h2>`
        + (HOME_CONTENT.subsections || []).map((sub) => `<h3>${esc(sub.title)}</h3><p>${esc(sub.content)}</p>`).join("")
        + `<h2>Melbourne Trade Counter &amp; Local Pickup</h2><p>Visit our trade counter and warehouse at 77 Capital Link Drive, Campbellfield VIC 3061 (Melbourne Northern Transport Corridor). Open Monday – Friday: 9:00 AM – 5:00 PM AEST. Phone: +61 414 730 467. Free Click &amp; Collect available for transport fleets and mechanics.</p>`;
    }
    if (pathname === "/contact") {
      extra = `<h2>${esc(CONTACT_LOCAL.heading)}</h2>` + CONTACT_LOCAL.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
    }
    if (pathname === "/tail-lift-enquiry") {
      extra = `<h2>Tail Lift Capacities &amp; Fitment Checklist</h2>`
        + `<p>Aurex supplies 24V hydraulic cantilever tail lifts across Melbourne, Victoria and Australia-wide in 1.5T aluminium, 2T aluminium and 3T steel configurations (2450mm platform width, 2200mm to 2600mm platform depths), plus 12V 2.2kW hydraulic power units.</p>`
        + `<ul><li><strong>Chassis &amp; body details:</strong> truck make and model, GVM, rear overhang, chassis rail width and bed height from ground.</li>`
        + `<li><strong>Load &amp; platform specs:</strong> heaviest pallet weight, load centre, platform width/depth and whether aluminium or steel platform suits your freight.</li>`
        + `<li><strong>Electrical &amp; mounting:</strong> 12V or 24V system voltage, rear door or curtain clearance, and Campbellfield VIC pickup or Australia-wide depot delivery.</li></ul>`
        + `<p><a href="/shop/tail-lifts">Browse all hydraulic tail lifts</a> · <a href="/guides/choosing-a-tail-lift">Read our tail lift buying guide</a></p>`;
    }
    if (pathname === "/policies") {
      extra = policySections.map(renderPolicySection).join("") + `<p>Last updated ${esc(POLICIES_UPDATED)}.</p>`;
    } else if (/^\/(shipping|returns|warranty|terms|privacy)$/.test(pathname)) {
      const id = pathname.slice(1);
      const sec = policySections.find((s) => s.id === id);
      if (sec) {
        const otherPolicies = policySections.filter((s) => s.id !== id).map((s) => [s.title, `/${s.id}`]);
        extra = renderPolicySection(sec) + `<h2>Other store policies</h2>${linkList(otherPolicies)}<p>Last updated ${esc(POLICIES_UPDATED)}.</p>`;
      }
    }
    await write(outDir, pathname, pageHtml(template, pathname, {
      body: frame(categories, `<h1>${esc(title.split(" | ")[0])}</h1><p>${esc(desc)}</p>${extra}`),
    }));
    count++;
  }

  await write(outDir, "/blogs", pageHtml(template, "/blogs", {
    items: [...posts, ...guides.map((g) => ({ ...g, type: "GUIDE" }))],
    body: frame(categories, crumbs([["Home", "/"], ["Blogs"]]) + `<h1>Truck &amp; Trailer Parts Blogs &amp; Guides</h1>`
      + `<h2>Latest Weekly Blogs &amp; Counter Notes</h2>`
      + `<ul>${posts.map((n) => `<li><a href="/blogs/${encodeURIComponent(n.slug)}">${esc(n.title)}</a>${n.excerpt ? `: ${esc(n.excerpt)}` : ""}</li>`).join("")}</ul>`
      + `<h2>Parts &amp; Compliance Guides</h2>`
      + `<ul>${guides.map((g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a>: ${esc(g.description)}</li>`).join("")}</ul>`),
  }));
  count++;
  for (const post of posts) {
    const pathname = `/blogs/${post.slug}`;
    await write(outDir, pathname, pageHtml(template, pathname, {
      blog: post,
      body: frame(categories, articleBody(post, posts)),
    }));
    count++;
  }

  // Individual guides stay on their canonical /guides/:slug URLs even when the catalogue is skipped.
  for (const g of guides) {
    await write(outDir, `/guides/${g.slug}`, pageHtml(template, `/guides/${g.slug}`, {
      blog: g,
      body: frame(categories, guideBody(g, posts)),
    }));
    count++;
  }

  const typePages = [];
  if (catalogueOk && products.length && categories.length) {
    // Keep category hubs within a clean internal link budget (<100 links/page); every line is linked in full on its /shop/:category/:type page.
    const allTypeLinks = Object.entries(SUB_CONTENT).map(([key, e]) => [e.name, `/shop/${key}`]);
    const shopMain = crumbs([["Home", "/"], ["Shop"]]) + `<h1>Shop All Products</h1><p>All commercial lines across tail lifts, trailer parts and accessories.</p>`
      + categories.map((c) => `<h2><a href="/shop/${encodeURIComponent(c.slug)}">${esc(c.name)}</a></h2><ul>${products.filter((p) => p.categorySlug === c.slug).slice(0, 6).map((p) => `<li>${productLink(p)}</li>`).join("")}</ul>`).join("")
      + `<h2>Shop by part type</h2>${linkList(allTypeLinks)}`;
    await write(outDir, "/shop", pageHtml(template, "/shop", { body: frame(categories, shopMain), items: products }));
    count++;

    // Type pages exist for types with their own copy and at least one product on the shelf.
    for (const [key, entry] of Object.entries(SUB_CONTENT)) {
      const [catSlug] = key.split("/");
      const category = catBySlug.get(catSlug);
      const items = products.filter((p) => p.categorySlug === catSlug && p.sub === entry.name);
      if (!category || !items.length) continue;
      const pathname = `/shop/${key}`;
      const siblings = Object.entries(SUB_CONTENT).filter(([k]) => k !== key && k.startsWith(`${catSlug}/`)).map(([k, e]) => [e.name, `/shop/${k}`]);
      const main = crumbs([["Home", "/"], ["Shop", "/shop"], [category.name, `/shop/${catSlug}`], [entry.name]])
        + `<h1>${esc(entry.title)}</h1><p>${esc(entry.intro)}</p>`
        + `<ul>${items.map((p) => `<li>${productLink(p)}</li>`).join("")}</ul>`
        + shelfHtml(`${entry.title}: what to know`, entry, siblings);
      await write(outDir, pathname, pageHtml(template, pathname, { body: frame(categories, main), items }));
      typePages.push([pathname, null]); // the public product list carries no updatedAt to date it by
      count++;
    }
    const liveTypes = new Set(typePages.map(([p]) => p));

    for (const c of categories) {
      const pathname = `/shop/${c.slug}`;
      const catItems = products.filter((p) => p.categorySlug === c.slug);
      const visibleCatItems = catItems.length > 24 ? catItems.slice(0, 24) : catItems;
      const typeLinks = Object.entries(SUB_CONTENT).filter(([k]) => k.startsWith(`${c.slug}/`) && liveTypes.has(`/shop/${k}`)).map(([k, e]) => [e.name, `/shop/${k}`]);
      const main = crumbs([["Home", "/"], ["Shop", "/shop"], [c.name]])
        + `<h1>${esc(CATEGORY_CONTENT[c.slug]?.h1 || c.name)}</h1>` + (c.blurb ? `<p>${esc(c.blurb)}</p>` : "")
        + `<ul>${visibleCatItems.map((p) => `<li>${productLink(p)}</li>`).join("")}</ul>`
        + shelfHtml(CATEGORY_CONTENT[c.slug]?.heading || c.name, CATEGORY_CONTENT[c.slug], typeLinks);
      await write(outDir, pathname, pageHtml(template, pathname, { body: frame(categories, main), items: catItems }));
      count++;
    }

    // Product pages use the detail endpoint, as the app does: the list carries a shorter description.
    const queue = products.map((p) => p.sku);
    let failed = 0;
    const worker = async () => {
      for (let sku = queue.shift(); sku; sku = queue.shift()) {
        try {
          const j = await getJson(`${API}/products/${encodeURIComponent(sku)}`);
          const p = normalizeProduct(j.data?.product || j.product);
          if (!p || p.sku !== sku) throw new Error("unexpected payload");
          const related = (j.data?.relatedProducts || j.relatedProducts || []).map(normalizeProduct).filter((r) => r && SAFE_SEGMENT.test(r.sku));
          const slug = p.slug || (p.name ? String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : sku);
          const pathname = `/product/${slug}`;
          await write(outDir, pathname, pageHtml(template, pathname, {
            product: p,
            body: frame(categories, productBody(p, catBySlug.get(p.categorySlug), related)),
          }));
          count++;
        } catch {
          failed++; // that page falls back to the plain app shell
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));
    if (failed) console.warn(`[prerender] ${failed} product page(s) skipped`);
    // A skipped product is served by the noindex fallback until the next build, so don't publish many of them.
    if (process.env.VERCEL && failed > Math.max(3, products.length * 0.05)) {
      throw new Error(`${failed} of ${products.length} product pages could not be rendered`);
    }
  }

  // Homepage: index.html is only served for "/", since app routes are rewritten to app.html.
  // Same free-freight amount the app puts into the FAQ answers (Home.jsx).
  const freeOver = formatAUD(settings.freeFreightOver || 200);
  const homeMain = `<h1>${esc(HOME_CONTENT.h1)}</h1><h2>${esc(HOME_CONTENT.heading)}</h2>`
    + HOME_CONTENT.paragraphs.map((p) => `<p>${esc(p.replace("{address}", COMPANY.address))}</p>`).join("")
    + `<p><a href="/about">About Aurex Truck Parts</a> · <a href="/contact">Campbellfield trade counter</a> · <a href="/policies">Shipping and returns policies</a></p>`
    + linkList(HOME_CONTENT.links)
    + `<h2>Guides</h2>${linkList(guides.map((g) => [g.title, `/guides/${g.slug}`]))}`
    + `<h2>Straight Answers</h2><dl>${FAQS.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a.split("$500").join(freeOver))}</dd>`).join("")}</dl>`;
  await writeFile(path.join(outDir, "index.html"), pageHtml(template, "/", { body: frame(categories, homeMain) }));
  count++;
  // The app shell also serves new products and app-only routes, so it gets site-wide content only.
  await writeFile(path.join(outDir, "app.html"), withSnapshot(template, frame(categories, "")));
  await writeFile(path.join(outDir, "sitemap-pages.xml"), sitemapXml([...guideSitemapEntries(posts, guides), ...typePages]));
  if (IS_NON_PROD) {
    await writeFile(path.join(outDir, "robots.txt"), "User-agent: *\nDisallow: /\n");
  }
  return count;
}
