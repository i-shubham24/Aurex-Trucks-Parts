import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useProduct } from "../hooks/api/useProducts";
import { useBlog } from "../hooks/api/useBlogs";
import { guideFor } from "../data/guides.js";
import { NEWS } from "../data/content.js";
// seo/meta.js carries every product's and category's SEO text, so it is loaded on demand rather than in
// the bundle every visitor downloads first. Each page's prerendered HTML already holds these tags.
const loadMeta = () => import("../seo/meta.js");

const safeDecode = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

function setMetaTag(selector, attr, value) {
  let tag = document.querySelector(selector);
  if (!tag && selector.startsWith("meta[")) {
    tag = document.createElement("meta");
    const nameMatch = selector.match(/name="([^"]+)"/);
    const propMatch = selector.match(/property="([^"]+)"/);
    if (nameMatch) tag.setAttribute("name", nameMatch[1]);
    if (propMatch) tag.setAttribute("property", propMatch[1]);
    document.head.appendChild(tag);
  }
  if (tag) tag.setAttribute(attr, value);
}

export default function PageMeta() {
  const { pathname } = useLocation();
  const skuMatch = pathname.match(/^\/product\/([^/]+)/);
  const { data: productData, error: productError } = useProduct(skuMatch ? safeDecode(skuMatch[1]) : null);
  const metaProduct = productData?.product || null;
  const productMissing = Boolean(skuMatch) && productError?.status === 404;

  const blogMatch = pathname.match(/^\/(?:blogs|news|guides)\/([^/]+)/);
  const blogSlug = blogMatch ? safeDecode(blogMatch[1]) : null;
  const isKnownStaticBlog = Boolean(blogSlug && (guideFor(blogSlug) || NEWS.some((n) => n.slug === blogSlug)));
  const { data: blogData, error: blogError } = useBlog(blogSlug);
  const metaBlog = blogData?.blog || null;
  const blogMissing = Boolean(blogSlug && !isKnownStaticBlog && blogError?.status === 404);

  useEffect(() => {
    let cancelled = false;
    loadMeta().then(({ getPageMeta, SCHEMA_IDS, safeJsonLd }) => {
      if (cancelled) return;
      /* Same values the build-time prerender wrote into this page's raw HTML (see src/seo/meta.js). */
      const { title, desc, ogType, keywords, image: pageImage, robots, canonical: canonicalUrl, schemas } =
        getPageMeta(pathname, { product: metaProduct, productMissing, blog: metaBlog, blogMissing });

      // Title, Description & Keywords
      document.title = title;
      setMetaTag('meta[name="description"]', "content", desc);
      if (keywords) setMetaTag('meta[name="keywords"]', "content", keywords);
      setMetaTag('meta[name="robots"]', "content", robots);

      // Canonical & Open Graph. index.html ships no canonical: a static one would point every route at the homepage.
      let canon = document.querySelector('link[rel="canonical"]');
      if (!canon) {
        canon = document.createElement("link");
        canon.setAttribute("rel", "canonical");
        document.head.appendChild(canon);
      }
      canon.setAttribute("href", canonicalUrl);

      setMetaTag('meta[property="og:type"]', "content", ogType || "website");
      setMetaTag('meta[property="og:url"]', "content", canonicalUrl);
      setMetaTag('meta[property="og:title"]', "content", title);
      setMetaTag('meta[property="og:description"]', "content", desc);
      setMetaTag('meta[property="og:image"]', "content", pageImage);

      // Twitter Card
      setMetaTag('meta[name="twitter:title"]', "content", title);
      setMetaTag('meta[name="twitter:description"]', "content", desc);
      setMetaTag('meta[name="twitter:image"]', "content", pageImage);

      // JSON-LD blocks for this page (Product, BreadcrumbList, Article); drop any left over from the previous page
      for (const id of SCHEMA_IDS) {
        const schema = schemas.find((s) => s.id === id);
        let scriptTag = document.getElementById(id);
        if (schema) {
          if (!scriptTag) {
            scriptTag = document.createElement("script");
            scriptTag.id = id;
            scriptTag.type = "application/ld+json";
            document.head.appendChild(scriptTag);
          }
          scriptTag.textContent = safeJsonLd(schema.data);
        } else if (scriptTag) {
          scriptTag.remove();
        }
      }
    }).catch(() => { /* keep the prerendered tags */ });
    return () => {
      cancelled = true;
    };
  }, [pathname, metaProduct, productMissing, metaBlog, blogMissing]);

  return null;
}
