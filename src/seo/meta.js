/* Page titles, descriptions, robots, canonicals and JSON-LD (Product, BreadcrumbList, Article), shared by PageMeta
   (in the browser) and the build-time prerender (scripts/prerender.js), so crawlers' raw HTML and the live app agree.
   Node imports this file directly: keep it free of React/Vite code and keep the explicit .js extensions. */
import { NEWS } from "../data/content.js";
import { productImage } from "../data/images.js";
import { PRODUCT_SEO } from "../data/productSeo.js";
import { CATEGORY_NAMES, CATEGORY_CONTENT, subContentFor, subSlug } from "../data/seoContent.js";
import { guideFor } from "../data/guides.js";
import { COMPANY, FAQS } from "../data/company.js";

export const BASE = "Aurex Truck Parts Australia";
/* The www host is the one Vercel serves; the bare domain 308-redirects to it. */
export const SITE = "https://www.aurextruckparts.com.au";
const ORGANIZATION_ID = `${SITE}/#organization`;
/* One type set for the business on every page: search engines merge nodes by @id, and a node that is an
   Organization on one page and a LocalBusiness on another leaves them guessing which is right. */
const ORGANIZATION_TYPES = ["Organization", "LocalBusiness", "AutoPartsStore"];
/* Default share image (1200 x 630, as index.html declares); the logo stays the Organization logo. */
export const DEFAULT_IMAGE = `${SITE}/images/web/aurex-og.jpg`;

/* What SEO tools accept before flagging a tag: titles of at most 60 characters that also fit Google's title
   width (Screaming Frog flags over 561px), and descriptions of 120 to 155 characters. */
const TITLE_MIN = 30;
const TITLE_MAX = 60;
const TITLE_PX_MAX = 561;
const DESC_MIN = 120;
const DESC_MAX = 155;

/* Width of a title in Google's results (Arial 20px), from Arial's character widths in 1/1000 em. Capitals and
   digits are wide, so a 60-character title can still be cut off. Anything not listed counts as 556. */
const CHAR_WIDTHS = {
  ...Object.fromEntries([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((c, i) =>
    [c, [667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611][i]])),
  ...Object.fromEntries([..."abcdefghijklmnopqrstuvwxyz"].map((c, i) =>
    [c, [556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500][i]])),
  " ": 278, "'": 191, ",": 278, ".": 278, ":": 278, ";": 278, "!": 278, "/": 278, "|": 260, "(": 333, ")": 333, "-": 333, "&": 667, "%": 889, "—": 1000,
};
const titleWidth = (t) => [...t].reduce((w, c) => w + (CHAR_WIDTHS[c] ?? 556), 0) / 50;
const titleFits = (t) => t.length <= TITLE_MAX && titleWidth(t) <= TITLE_PX_MAX;

/* "Page | brand" with the longest form of the brand that still fits; never duplicates the brand name. */
const BRAND_SUFFIXES = [` | ${BASE}`, " | Aurex Truck Parts", " | Aurex", ""];
const branded = (name) => {
  const clean = String(name || "").trim();
  if (/aurex/i.test(clean)) return clean;
  return BRAND_SUFFIXES.map((s) => clean + s).find(titleFits) || clean;
};

/** Serializes JSON-LD safely for <script type="application/ld+json"> by escaping `<` to prevent breakout. */
export const safeJsonLd = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c");

/* Closing sentences for a description that comes out short (a brief article excerpt, say), longest first. */
const DESC_PADDING = [
  "Stocked at our Campbellfield VIC trade counter and shipped Australia-wide.",
  "Stocked in Campbellfield VIC and shipped Australia-wide.",
  "Shipped Australia-wide from Campbellfield VIC.",
  "Aurex Truck Parts, Campbellfield VIC.",
  "Shipped Australia-wide.",
];

/* For a short description that already says the part is collected from Campbellfield: neutral closers that
   make no freight or delivery promise. */
const PICKUP_PADDING = [
  "Sold by Aurex Truck Parts Australia.",
  "Sold by Aurex Truck Parts.",
  "Sold by Aurex.",
];

/* "02 Sep 2026" -> "2026-09-02"; null when the date can't be read. */
function isoDate(text) {
  const d = new Date(`${text} 12:00 UTC`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

/* Brings any description into DESC_MIN..DESC_MAX: a short one gets a closing sentence, a long one is cut at
   its last full sentence, else its last clause (";" or ","), and ends with a full stop. It is never cut
   mid-phrase with an ellipsis: a result page then shows a stump like "delivery by…". */
function fitDescription(text, { noShippingPadding = false } = {}) {
  let d = String(text || "").replace(/\s+/g, " ").trim();
  if (d.length > DESC_MAX) {
    const head = d.slice(0, DESC_MAX + 1);
    const lastOf = (...marks) => Math.max(...marks.map((m) => head.lastIndexOf(m)));
    const sentenceEnd = lastOf(". ", "! ", "? ");
    const clauseEnd = lastOf("; ", ", ", " - ", " – ");
    const stop = (s) => `${s.replace(/[\s,;:.–-]+$/, "")}.`;
    if (sentenceEnd + 1 >= DESC_MIN) d = d.slice(0, sentenceEnd + 1);
    else if (clauseEnd >= DESC_MIN - 1) d = stop(d.slice(0, clauseEnd));
    else if (sentenceEnd > 0) d = d.slice(0, sentenceEnd + 1);
    else d = stop(d.slice(0, d.lastIndexOf(" ", DESC_MAX - 1)));
  }
  const saysPickup = /campbellfield vic/i.test(d) && /pickup|pick up/i.test(d);
  if (d.length < DESC_MIN) {
    const options = noShippingPadding || saysPickup ? PICKUP_PADDING : DESC_PADDING;
    const pad = options.find((p) => d.length + 1 + p.length <= DESC_MAX);
    if (pad) d = `${/[.!?…]$/.test(d) ? d : `${d}.`} ${pad}`;
  }
  return d;
}

const DEFAULT_KEYWORDS =
  "Truck & Trailer Parts Australia, Tail Lift Parts & Accessories, Shop Heavy Vehicle Spares, Australian Truck & Trailer Parts, Trailer Parts & Accessories Online Australia, buy online trailer parts in australia, Trailer Spare parts Australia, Trailer parts Melbourne, truck and trailer parts online, commercial truck parts, truck parts campbellfield";

const ROUTE_KEYWORDS = [
  [/^\/$/, DEFAULT_KEYWORDS],
  [/^\/shop\/tail-lifts$/, "Tail Lift Parts & Accessories, tail lift truck parts in australia, tail lift truck parts melbourne, hydraulic tail lifts Australia, tailgate lift suppliers, taillift, lorry tail lift, 1.5T tail lift, 2T aluminium tail lift, 3T steel tail lift, fleet truck parts supplier, truck parts campbellfield"],
  [/^\/shop\/trailer-parts/, "Trailer Parts & Accessories Online Australia, trailer parts online, buy online trailer parts in australia, Trailer Spare parts Australia, trailer parts Melbourne, truck body parts, truck hardware, cam locks, door seals, cargo tracks, commercial truck parts, heavy vehicle spare parts, truck parts campbellfield"],
  [/^\/shop\/accessories/, "truck accessories australia, trailer accessories australia, Australian Truck & Trailer Parts, heavy vehicle spare parts, commercial truck parts, truck body parts, FRP honeycomb panels, XPS insulated panels, truck toolboxes, truck parts melbourne, truck parts victoria"],
  [/^\/shop/, "truck parts online, trailer parts online, truck and trailer parts australia, buy truck parts online australia, Shop Heavy Vehicle Spares, truck and trailer parts online, commercial truck parts, truck parts supplier, fleet truck parts supplier"],
  [/^\/tail-lift-enquiry$/, "Tail Lift Parts & Accessories, tail lift truck parts in australia, tail lift truck parts melbourne, hydraulic tail lift quote, truck parts trade counter, truck parts campbellfield"],
  [/^\/(about|contact)$/, "Aurex Truck Parts Australia, truck parts trade counter, truck parts campbellfield, truck parts melbourne, truck parts victoria, truck parts supplier, fleet truck parts supplier"],
  [/^\/(blogs|guides)/, "truck parts blog Australia, trailer hardware guides, VSB 12 rear marking plates, ADR 106 side guards, cargo restraint track guide, tail lift buying guide, Aurex Truck Parts"],
];

const META = [
  [/^\/$/, ["Truck & Trailer Parts Melbourne & Australia | Aurex", "Buy truck and trailer parts online in Melbourne VIC and Australia-wide at Aurex. Hydraulic tail lifts, trailer hardware and truck accessories from Campbellfield."]],
  [/^\/shop\/tail-lifts$/, ["Hydraulic Tail Lifts Melbourne & Australia | Aurex", "Hydraulic truck tail lifts (tailgate lifts) in 1.5T, 2T and 3T aluminium and steel, quoted to suit your truck. Supplied across Melbourne, Victoria and Australia."]],
  [/^\/shop\/trailer-parts$/, ["Trailer Parts & Truck Hardware Melbourne VIC | Aurex", "Shop OEM-spec truck and trailer body hardware and components in Melbourne VIC: door locks, hinges, cargo tracks, seals, side guards and latches at Aurex."]],
  [/^\/shop\/accessories$/, ["Truck Body Accessories Melbourne & Australia | Aurex", "Shop truck body and fleet accessories in Victoria and Australia-wide: steel toolboxes, rubber buffers, wheel nut covers and composite panels at Aurex."]],
  [/^\/shop(\/|$)/, ["Truck & Trailer Parts Online Australia | Buy Now", "Browse hydraulic tail lifts, trailer hardware and truck accessories in one place. Pickup in Campbellfield VIC or fast freight across Melbourne and Australia."]],
  [/^\/tail-lift-enquiry$/, [branded("Tail Lift Quote & Fitment Enquiry"), "Request a quote and fitment advice for a hydraulic tail lift. Send your chassis and body details for a tailored Melbourne & Australia-wide quote."]],
  [/^\/about$/, ["About Aurex Truck Parts | Melbourne & Campbellfield VIC", "Get to know Aurex Truck Parts, a Melbourne & Victoria supplier of OEM-spec truck and trailer components, hydraulic tail lifts and body hardware."]],
  [/^\/contact$/, ["Contact Aurex | Truck Parts Campbellfield & Melbourne VIC", "Contact Aurex Truck Parts in Campbellfield VIC for OEM-spec truck parts, trailer body hardware, hydraulic tail lifts and accessories across Melbourne and Victoria."]],
  [/^\/checkout$/, [branded("Checkout"), "Secure checkout for Aurex Truck Parts orders, with road and express freight Australia-wide or click-and-collect from our Campbellfield VIC counter."]],
  [/^\/track$/, [branded("Track Your Order"), "Track your Aurex Truck Parts order by order number or consignment ID and see its freight status from dispatch in Campbellfield VIC to delivery."]],
  [/^\/orders$/, [branded("My Orders"), "Your Aurex Truck Parts order history, with dispatch updates and freight tracking for every order placed on your account, all in one place."]],
  [/^\/profile$/, [branded("Trade Account Profile"), "Manage your Aurex Truck Parts trade account: contact and delivery details, fleet information, saved vehicles and your commercial trading terms."]],
  [/^\/login$/, [branded("Login"), "Log in to your Aurex Truck Parts account for faster checkout, order tracking and saved delivery details, plus trade pricing on trade accounts."]],
  [/^\/signup$/, [branded("Create Trade Account"), "Join Aurex Truck Parts free for trade counter pricing, 30-day fleet terms and saved vehicles, plus faster checkout and online order tracking."]],
  [/^\/reset$/, [branded("Reset Password"), "Reset the password for your Aurex Truck Parts trade account securely, then log back in to check your orders, freight tracking and trade pricing."]],
  [/^\/forgot-password$/, [branded("Forgot Password"), "Forgot your password? Enter your email for a secure reset link to your Aurex Truck Parts account and get back to your orders and freight tracking."]],
  [/^\/reset-password$/, [branded("Set New Password"), "Set a new password for your Aurex Truck Parts account, then log back in to check your orders, freight tracking and trade pricing in one place."]],
  [/^\/order-success(\/|$)/, [branded("Order Confirmed"), "Thank you for your order with Aurex Truck Parts Australia. Your commercial truck parts are being prepared for dispatch from Campbellfield VIC."]],
  [/^\/thank-you$/, [branded("Thank You"), "Thank you for contacting Aurex Truck Parts Australia. Your quotation enquiry has been received and our Campbellfield team will be in touch shortly."]],
  [/^\/policies$/, [branded("Shipping, Returns & Policies"), "Plain-English policies for Aurex Truck Parts orders in Australia: shipping and freight, returns, warranty claims, terms of sale and privacy."]],
  [/^\/shipping$/, [branded("Shipping & Delivery Policy"), "Shipping from Campbellfield VIC across Australia. Live courier freight rates at checkout, express options where available, and free click & collect."]],
  [/^\/returns$/, [branded("Returns & Refund Policy"), "30-day unused returns on commercial truck and trailer parts. Fast processing, replacements, and account credits from Aurex Campbellfield."]],
  [/^\/warranty$/, [branded("Warranty Policy"), "12-month commercial replacement warranty on Aurex truck and trailer body hardware, locks, hinges, and accessories."]],
  [/^\/terms$/, [branded("Terms & Conditions of Sale"), "Official terms and conditions for commercial vehicle parts sales, orders, quotations, and warranties with Aurex Truck Parts Australia."]],
  [/^\/privacy$/, [branded("Privacy Policy"), "How Aurex Truck Parts collects, handles, and protects customer, account, and quotation data under Australian privacy law."]],
  [/^\/blogs$/, [branded("Truck & Trailer Blogs & Guides"), "Weekly fleet and workshop blogs plus buying guides on VSB 12 signage, ADR 106/00 side guards, cargo tracks, trailer hardware and tail lifts."]],
];

/* Routes the app actually serves (see App.jsx); anything else renders the 404 page. */
const KNOWN_ROUTES = [
  /^\/$/, /^\/about$/, /^\/contact$/, /^\/tail-lift-enquiry$/, /^\/enquiry\/tail-lift$/,
  /^\/shop(\/[^/]+){0,2}$/, /^\/blogs(\/[^/]+)?$/, /^\/guides(\/[^/]+)?$/, /^\/policies$/, /^\/(shipping|returns|warranty|terms|privacy)$/, /^\/product\/[^/]+$/, /^\/p\/[^/]+$/, /^\/news(\/[^/]+)?$/,
  /^\/checkout$/, /^\/order-success\/[^/]+$/, /^\/thank-you$/, /^\/orders$/, /^\/profile$/, /^\/track$/,
  /^\/login$/, /^\/signup$/, /^\/forgot-password$/, /^\/reset-password$/,
];
/* Private, transactional and sign-in pages stay out of search results (robots.txt also disallows them). */
const NOINDEX = /^\/(admin|account|orders|profile|checkout|order-success|thank-you|track|login|signup|forgot-password|reset-password)(\/|$)/;

/* A malformed escape in the URL (e.g. /product/%E0) must not crash the app. */
export const safeDecode = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};


/* Shorter spellings tried in order, only while a long part name still doesn't fit a title. Each drops filler
   and keeps what tells one part from its neighbours: size, side, rating, pack quantity. */
const NAME_TRIMS = [
  // A quoted sign legend ('ROAD TRAIN') in title case without the quotes: capitals are the widest letters.
  (n) => n.replace(/['"‘’“”]([^'"‘’“”]+)['"‘’“”]/g, (_, w) => w.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())).replace(/['"‘’“”]/g, ""),
  (n) => n.replace(/\b(Left|Right)\s+(Hand|Side)\b/gi, "$1").replace(/\(Pack of (\d+)\)/gi, "($1 Pack)"),
  (n) => n.replace(/\bHeavy[- ]Duty\s+/gi, ""),
  (n) => n.replace(/\b(?:Commercial|Industrial|Universal)\s+/gi, ""),
  (n) => n.replace(/(\d(?:mm|m)?)\s+(?:Length|Width|Height)\b/gi, "$1"), // "88mm Length": the number says it
  (n) => (/\bClass 1\b/i.test(n) ? n.replace(/\bReflective\s+/i, "") : n), // Class 1 sheeting is reflective by definition
  (n) => n.replace(/\bAluminium\s+(?=(?:\S+\s+){0,5}(?:Plate|Sign)\b)/i, ""), // marker plates and signs are aluminium; stickers say "Sticker"
  (n) => n.replace(/(?<!\b(?:Turning|Long)\s)\bVehicle\s+/i, ""),
  (n) => n.replace(/\s+Assembly\b/gi, "").replace(/\bMulti[- ]Hazard\b/gi, "Hazard"),
  (n) => (n.includes("&") ? n : n.replace(/\s+with\s+/i, " & ")),
  (n) => n.replace(/\bStainless Steel\b/gi, "Stainless").replace(/\bZinc Plated\b/gi, "Zinc"),
  // Last resorts: drop the "& accessory" tail, keeping any size in it; then a leading "3M" (the description keeps it).
  (n) => n.replace(/\s+&\s+([^&]+)$/, (_, tail) => tail.split(" ").filter((w) => /\d/.test(w)).map((w) => ` ${w}`).join("")),
  (n) => n.replace(/^3M\s+/, ""),
];

function productTitle(name) {
  let n = String(name).replace(/\s+/g, " ").trim();
  const fit = () => titleFits(branded(n));
  for (const trim of NAME_TRIMS) {
    if (fit()) break;
    n = trim(n).replace(/\s+/g, " ").trim();
  }
  // Still too long: let the result page truncate it rather than cut a size or side off the end here.
  return branded(n);
}

const sentence = (text) => {
  const s = String(text || "").replace(/\s+/g, " ").trim().replace(/[\s,;:]+$/, "");
  if (!s) return "";
  return s[0].toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? "" : ".");
};

/* The first sentence of a written description, skipping the generated "engineered for…" filler and any
   compliance or certification wording, which the counter hasn't verified for search snippets. */
function aboutSentence(p) {
  const text = String(p.desc || "").replace(/\s+/g, " ").trim();
  if (!text || text === p.name || /engineered for Australian commercial truck and trailer bodies/i.test(text)) return "";
  const first = text.match(/^.+?[.!?](?=\s|$)/)?.[0] || text;
  if (/\b(ADR|AS\/?NZS|ISO|certified|complian|approved)\b/i.test(first)) return "";
  return first.toLowerCase().startsWith(p.name.toLowerCase()) ? "" : sentence(first);
}

/**
 * Name, then the most useful facts that still fit in DESC_MAX characters: fitment, price, stock, freight and
 * dispatch or quote times. Each slot lists alternatives, longest first; a slot that can't fit any is left out.
 */
function productDescription(p) {
  const inStock = /in stock/i.test(p.stockStatus || "") && !/week|quote|confirm/i.test(p.lead || "");
  const fitText = p.fit && !/^heavy-duty commercial fitment$/i.test(p.fit) ? sentence(p.fit) : "";
  const slots = [
    { order: 0, options: [sentence(p.name)] },
    { order: 2, options: [fitText] },
    { order: 3, options: p.price == null
      ? ["Price on application: send your vehicle details for a quote.", "Price on application, quoted to your vehicle.", "Price on application."]
      : [`A$${p.price.toFixed(2)} inc GST.`] },
    { order: 4, options: p.pickupOnly
      ? (inStock
        ? ["In stock in Campbellfield VIC. Pickup only; freight by quote.", "Pickup in Campbellfield VIC; delivery by quote."]
        : ["Pickup in Campbellfield VIC; delivery by quote.", "Supplied from Campbellfield VIC."])
      : (inStock
        ? ["In stock in Campbellfield VIC, shipped Australia-wide.", "In stock, shipped Australia-wide.", "Shipped Australia-wide."]
        : ["Supplied from Campbellfield VIC, shipped Australia-wide.", "Shipped Australia-wide."]) },
    { order: 1, options: [aboutSentence(p)] },
    { order: 5, options: [p.price == null ? "Quotes within 4 business hours." : (inStock && !p.pickupOnly) ? "Shipped Australia-wide from Campbellfield VIC." : ""] },
  ];
  const picked = [];
  let length = -1;
  for (const slot of slots) {
    const text = slot.options.find((o) => o && length + 1 + o.length <= DESC_MAX);
    if (!text) continue;
    picked.push([slot.order, text]);
    length += 1 + text.length;
  }
  return picked.sort((a, b) => a[0] - b[0]).map(([, t]) => t).join(" ");
}

const categoryName = (slug) =>
  CATEGORY_NAMES[slug] || String(slug).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const breadcrumbList = (trail) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": trail.map(([name, path], i) => ({ "@type": "ListItem", "position": i + 1, "name": name, "item": SITE + path })),
});

/* Ids of the JSON-LD scripts the app keeps in <head>; the prerender writes the same ids. */
export const SCHEMA_IDS = [
  "organization-jsonld",
  "website-jsonld",
  "product-jsonld",
  "breadcrumb-jsonld",
  "article-jsonld",
  "faq-jsonld",
  "webpage-jsonld",
  "itemlist-jsonld"
];

/**
 * Everything a page's <head> needs. `product` is the normalized product on a product route (null while it
 * loads); `productMissing` means the API said that SKU doesn't exist. `items` is an array of products for
 * category/shelf ItemList schema. `schemas` lists the JSON-LD blocks as { id, data }.
 */
export function getPageMeta(pathname, { product = null, productMissing = false, blog = null, blogMissing = false, items = null } = {}) {
  let title = branded("Shop Truck Parts");
  let desc = "Aurex Truck Parts Australia: tail lifts, trailer parts and truck accessories, stocked at our Campbellfield VIC trade counter and shipped Australia-wide.";
  let ogType = "website";
  let image = DEFAULT_IMAGE;
  let socialImage = DEFAULT_IMAGE;
  let productSchema = null;
  let trail = null;
  let article = null;
  let webPageSchema = null;
  let faqSchema = null;
  let itemListSchema = null;
  let organizationSchema = null;
  let websiteSchema = null;
  let thin = false; // a real page, but without enough of its own content to index
  const rawPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const path = /^\/product\//i.test(rawPath) ? rawPath : rawPath.toLowerCase();
  const shopMatch = path.match(/^\/shop(?:\/([^/]+))?(?:\/([^/]+))?$/);
  const guideMatch = path.match(/^\/guides(?:\/([^/]+))?$/);
  let keywords = (ROUTE_KEYWORDS.find(([rx]) => rx.test(path))?.[1]) || DEFAULT_KEYWORDS;

  /* Product pages prioritize curated Sheet3/DB SEO metadata (or fallback rules) with keywords & Product schema. */
  const pm = pathname.match(/^\/product\/([^/]+)/);
  let canonicalPath = path;
  if (pm) {
    const p = product;
    if (p) {
      const slug = p.slug || (p.name ? String(p.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : p.sku);
      canonicalPath = `/product/${slug}`;
      const curated = PRODUCT_SEO[p.sku] || PRODUCT_SEO[String(p.sku || "").toUpperCase()];
      const rawTitle = (p.seo?.metaTitle && String(p.seo.metaTitle).trim()) || curated?.metaTitle;
      const rawDesc = (p.seo?.metaDescription && String(p.seo.metaDescription).trim()) || curated?.metaDescription;
      // A curated title under TITLE_MIN ("Aluminium Tube 6.5m | Buy Now") says too little; use the part name.
      const usableTitle = rawTitle && rawTitle.length >= TITLE_MIN ? rawTitle : null;
      title = usableTitle ? (titleFits(usableTitle) ? usableTitle : productTitle(usableTitle)) : productTitle(p.name || p.sku);
      desc = rawDesc || productDescription(p);
      keywords = (p.seo?.keywords && String(p.seo.keywords).trim()) || curated?.keywords || `${p.name}, ${p.sku}, ${p.sub || ""}, ${DEFAULT_KEYWORDS}`;
      const pImg = productImage(p);
      if (pImg) {
        image = pImg.startsWith("http") ? pImg : `${SITE}${pImg}`;
        if (pImg.startsWith("/") && /\.(?:png|jpe?g)$/i.test(pImg)) socialImage = `${SITE}${pImg}`;
      }

      // Schema.org Product structured data
      productSchema = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": p.name,
        "image": [image],
        "description": p.desc || desc,
        ...(p.sku ? { "sku": p.sku, "mpn": p.sku } : {}),
        ...(p.gtin13 || p.barcode ? { "gtin13": String(p.gtin13 || p.barcode) } : { "identifier_exists": false }),
        "category": p.categorySlug || p.category || "Commercial Vehicle Parts",
        "brand": { "@type": "Brand", "name": COMPANY.name },
      };

      // Attach Offer only to priced products; Google Merchant Listings rejects Offer objects without a numeric price,
      // and incomplete OfferShippingDetails without shippingRate/deliveryTime causes Merchant Listing warnings.
      const price = Number(p.price);
      const hasPrice = p.price != null && Number.isFinite(price) && price > 0;
      if (hasPrice) {
        const isOutOfStock = /out of stock/i.test(p.stockStatus || "");
        const isPreOrder = /built to order|order/i.test(p.stockStatus || "");
        const availability = isOutOfStock
          ? "https://schema.org/OutOfStock"
          : isPreOrder
          ? "https://schema.org/PreOrder"
          : "https://schema.org/InStock";

        productSchema.offers = {
          "@type": "Offer",
          "url": `${SITE}${canonicalPath}`,
          "priceCurrency": "AUD",
          "price": price,
          "itemCondition": "https://schema.org/NewCondition",
          "availability": availability,
          "seller": { "@id": ORGANIZATION_ID },
          "hasMerchantReturnPolicy": {
            "@type": "MerchantReturnPolicy",
            "applicableCountry": "AU",
            "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
            "merchantReturnDays": 30,
            "returnMethod": ["https://schema.org/ReturnByMail", "https://schema.org/ReturnInStore"],
            "returnFees": "https://schema.org/ReturnFeesCustomerResponsibility",
            "merchantReturnLink": `${SITE}/returns`
          }
        };
      }
      trail = [["Home", "/"], ["Shop", "/shop"]];
      if (p.categorySlug) {
        trail.push([categoryName(p.categorySlug), `/shop/${p.categorySlug}`]);
        const sub = subContentFor(p.categorySlug, subSlug(p.sub));
        if (sub) trail.push([sub.name, `/shop/${p.categorySlug}/${subSlug(p.sub)}`]);
      }
      trail.push([p.name, canonicalPath]);
    } else {
      title = branded("Part Detail");
      desc = "Specifications, fitment, freight and pricing for this Aurex Truck Parts line, stocked in Campbellfield VIC and shipped Australia-wide.";
    }
  } else {
    /* Blog posts (/blogs/:slug or legacy /news/:slug) get their real headline + excerpt + BlogPosting schema. */
    const bm = path.match(/^\/(?:blogs|news)\/([^/]+)/);
    if (bm) {
      const slug = safeDecode(bm[1]);
      const a = blog || NEWS.find((x) => x.slug === slug);
      canonicalPath = `/blogs/${a?.slug || slug}`;
      if (a) {
        ogType = "article";
        title = branded(a.seo?.metaTitle || a.title);
        desc = a.seo?.metaDescription || a.excerpt || a.summary || desc;
        if (a.seo?.keywords) keywords = a.seo.keywords;
        const rawImg = (typeof a.coverImage === "string" && a.coverImage) || a.coverImage?.url || (typeof a.img === "string" && a.img) || a.img?.url;
        if (rawImg && /^\/[^?#]*\.(?:png|jpe?g)$/i.test(rawImg)) {
          image = `${SITE}${rawImg}`;
          socialImage = image;
        }
        trail = [["Home", "/"], ["Blogs", "/blogs"], [a.title, canonicalPath]];
        const published = a.publishedAt ? String(a.publishedAt).slice(0, 10) : isoDate(a.date);
        const modified = a.updatedAt ? String(a.updatedAt).slice(0, 10) : published;
        article = {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          "headline": a.title,
          "description": fitDescription(desc),
          "url": SITE + canonicalPath,
          ...(published && { "datePublished": published, "dateModified": modified || published }),
          "author": { "@type": "Organization", "@id": ORGANIZATION_ID, "name": COMPANY.name },
          "publisher": { "@type": "Organization", "@id": ORGANIZATION_ID, "name": COMPANY.name, "logo": { "@type": "ImageObject", "url": `${SITE}/logo.jpeg` } },
          "mainEntityOfPage": SITE + canonicalPath,
          "image": [image],
        };
      } else {
        title = branded("Blogs");
      }
    } else if (shopMatch?.[2]) {
      /* Sub-category pages (/shop/:category/:type) have their own copy; types without it stay out of the index. */
      const [, cat, sub] = shopMatch;
      const entry = subContentFor(cat, sub);
      if (entry) {
        title = branded(entry.title);
        desc = entry.description;
        keywords = `${entry.name}, ${categoryName(cat)}, ${keywords}`;
        trail = [["Home", "/"], ["Shop", "/shop"], [categoryName(cat), `/shop/${cat}`], [entry.name, path]];
        if (entry.faqs?.length) {
          faqSchema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": entry.faqs.map((f) => ({
              "@type": "Question",
              "name": f.q,
              "acceptedAnswer": { "@type": "Answer", "text": f.a }
            }))
          };
        }
      } else {
        title = branded(categoryName(cat));
        thin = true;
      }
    } else if (guideMatch?.[1]) {
      const slug = safeDecode(guideMatch[1]);
      const staticG = guideFor(slug);
      const g = (blog?.type === "GUIDE" ? blog : null) || staticG;
      if (g) {
        ogType = "article";
        const gMetaTitle = g.seo?.metaTitle || g.metaTitle || g.title;
        const gDesc = g.seo?.metaDescription || g.description || g.excerpt || g.summary;
        if (g.seo?.keywords) keywords = g.seo.keywords;
        title = branded(gMetaTitle);
        desc = gDesc || desc;
        const rawImg = (typeof g.coverImage === "string" && g.coverImage) || g.coverImage?.url || (typeof g.img === "string" && g.img) || g.img?.url;
        if (rawImg && /^\/[^?#]*\.(?:png|jpe?g)$/i.test(rawImg)) {
          image = `${SITE}${rawImg}`;
          socialImage = image;
        }
        const gDate = g.updated || (g.updatedAt ? String(g.updatedAt).slice(0, 10) : g.publishedAt ? String(g.publishedAt).slice(0, 10) : undefined);
        trail = [["Home", "/"], ["Blogs", "/blogs"], [g.title, path]];
        article = {
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": g.title,
          "description": fitDescription(desc),
          "url": SITE + path,
          ...(gDate && { "datePublished": gDate, "dateModified": gDate }),
          "author": { "@type": "Organization", "@id": ORGANIZATION_ID, "name": COMPANY.name },
          "publisher": { "@type": "Organization", "@id": ORGANIZATION_ID, "name": COMPANY.name, "logo": { "@type": "ImageObject", "url": `${SITE}/logo.jpeg` } },
          "mainEntityOfPage": SITE + path,
          "image": [image],
        };
      } else {
        title = branded("Guides");
        thin = true;
      }
    } else {
      const hit = META.find(([rx]) => rx.test(path));
      if (hit) [title, desc] = hit[1];
      if (shopMatch) {
        trail = [["Home", "/"], ["Shop", "/shop"]];
        if (shopMatch[1]) {
          const catKey = shopMatch[1];
          trail.push([categoryName(catKey), path]);
          const catContent = CATEGORY_CONTENT[catKey];
          if (catContent?.faqs?.length) {
            faqSchema = {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              "mainEntity": catContent.faqs.map((f) => ({
                "@type": "Question",
                "name": f.q,
                "acceptedAnswer": { "@type": "Answer", "text": f.a }
              }))
            };
          }
        }
      } else if (path === "/blogs" || guideMatch) {
        trail = [["Home", "/"], ["Blogs", "/blogs"]];
      } else if (path === "/about") {
        trail = [["Home", "/"], ["About Aurex", "/about"]];
      } else if (path === "/contact") {
        trail = [["Home", "/"], ["Contact", "/contact"]];
      } else if (path === "/tail-lift-enquiry") {
        trail = [["Home", "/"], ["Tail Lift Enquiry", "/tail-lift-enquiry"]];
      } else if (path === "/policies") {
        trail = [["Home", "/"], ["Policies", "/policies"]];
      } else if (/^\/(shipping|returns|warranty|terms|privacy)$/.test(path)) {
        const label = path.slice(1).charAt(0).toUpperCase() + path.slice(2);
        trail = [["Home", "/"], ["Policies", "/policies"], [label, path]];
      } else if (path === "/track") {
        trail = [["Home", "/"], ["Track Order", "/track"]];
      }
    }
  }

  const notFound = productMissing || blogMissing || !KNOWN_ROUTES.some((rx) => rx.test(path));
  const robots = notFound || NOINDEX.test(path) ? "noindex, nofollow" : thin ? "noindex, follow" : "index, follow";

  // Structured data only on pages search engines may index: a noindexed or robots-blocked page (/track,
  // checkout, sign-in) gains nothing from it. The business is declared in full once on the homepage with
  // @id; sub-routes reference { "@id": ORGANIZATION_ID } via publisher/seller/author rather than repeating
  // LocalBusiness across every URL (which triggers entity-per-page & property-conflict warnings).
  if (!notFound && robots.startsWith("index")) {
    if (path === "/") {
      organizationSchema = {
        "@context": "https://schema.org",
        "@type": ORGANIZATION_TYPES,
        "@id": ORGANIZATION_ID,
        "name": COMPANY.name,
        "url": `${SITE}/`,
        "logo": `${SITE}/logo.jpeg`,
        "telephone": COMPANY.phone.replace(/\s/g, ""),
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "77 Capital Link Drive",
          "addressLocality": "Campbellfield",
          "addressRegion": "VIC",
          "postalCode": "3061",
          "addressCountry": "AU"
        },
        "legalName": COMPANY.legalName,
        "taxID": COMPANY.abn.replace(/\s/g, ""),
        "image": `${SITE}/images/web/aurex-trade-counter.jpg`,
        "description": "Australian truck and trailer parts supplier with a physical trade counter and warehouse in Campbellfield, Melbourne, offering hydraulic tail lifts, trailer hardware, truck body parts and fleet accessories.",
        "email": COMPANY.email,
        "alternateName": ["Aurex Truck Parts", "Aurex"],
        "identifier": { "@type": "PropertyValue", "propertyID": "ABN", "value": COMPANY.abn.replace(/\s/g, "") },
        /* Profiles that describe this same business, so engines can join them into one entity. The first is the
           Google Business Profile by its Knowledge Graph id. Add social pages here once their URLs are confirmed. */
        "sameAs": [
          "https://www.google.com/search?kgmid=/g/11p2h_cp0m",
          `https://abr.business.gov.au/ABN/View?abn=${COMPANY.abn.replace(/\s/g, "")}`,
          "https://maps.google.com/?q=77+Capital+Link+Drive,+Campbellfield+VIC+3061",
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "contactType": "sales",
          "telephone": COMPANY.phone.replace(/\s/g, ""),
          "email": COMPANY.email,
          "areaServed": "AU",
          "availableLanguage": "en-AU"
        },
        "knowsAbout": [
          "Hydraulic truck tail lifts", "AS/NZS 1418.8", "Truck body hardware", "Trailer parts",
          "Rear marking plates (VSB 12)", "Side underrun protection (ADR 106/00)", "Cargo restraint tracks",
          "FRP honeycomb and XPS composite truck body panels"
        ],
        "hasOfferCatalog": {
          "@type": "OfferCatalog",
          "name": "Truck and trailer parts",
          "itemListElement": Object.entries(CATEGORY_NAMES).map(([slug, name]) => ({
            "@type": "OfferCatalog", "name": name, "url": `${SITE}/shop/${slug}`
          }))
        },
        "geo": { "@type": "GeoCoordinates", "latitude": -37.6698, "longitude": 144.9572 },
        "hasMap": "https://maps.google.com/?q=77+Capital+Link+Drive,+Campbellfield+VIC+3061",
        "openingHoursSpecification": [{
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          "opens": "09:00",
          "closes": "17:00"
        }],
        "priceRange": "$$",
        "currenciesAccepted": "AUD",
        "paymentAccepted": "Cash, Credit Card, EFTPOS, Direct Bank Transfer, 30-Day Fleet Trade Account",
        "areaServed": [
          { "@type": "City", "name": "Campbellfield" },
          { "@type": "City", "name": "Melbourne" },
          { "@type": "AdministrativeArea", "name": "Victoria" },
          { "@type": "Country", "name": "Australia" }
        ]
      };
    }
    websiteSchema = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      "name": "Aurex Truck Parts",
      "alternateName": ["Aurex", "Aurex Truck Parts Australia", "aurextruckparts.com.au"],
      "url": `${SITE}/`,
      "publisher": { "@id": ORGANIZATION_ID },
      "inLanguage": "en-AU",
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${SITE}/shop?q={search_term_string}`,
        "query-input": "required name=search_term_string"
      }
    };
  }

  // Homepage WebPage and FAQPage schemas
  if (path === "/") {
    webPageSchema = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${SITE}/#webpage`,
      "name": "Truck & Trailer Parts, Tail Lifts & Accessories | Aurex",
      "url": `${SITE}/`,
      "isPartOf": { "@id": `${SITE}/#website` },
      "about": [{ "@id": ORGANIZATION_ID }],
      "inLanguage": "en-AU"
    };

    faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${SITE}/#faq`,
      "isPartOf": { "@id": `${SITE}/#webpage` },
      "mainEntity": FAQS.map((f) => ({
        "@type": "Question",
        "name": f.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": f.a
        }
      }))
    };
  }

  if (path === "/about" || path === "/contact") {
    webPageSchema = {
      "@context": "https://schema.org",
      "@type": path === "/contact" ? "ContactPage" : "AboutPage",
      "@id": `${SITE}${path}#webpage`,
      "name": title,
      "url": `${SITE}${path}`,
      "isPartOf": { "@id": `${SITE}/#website` },
      "about": { "@id": ORGANIZATION_ID },
      "mainEntity": {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        "name": COMPANY.name,
        "url": `${SITE}/`,
        "telephone": COMPANY.phone.replace(/\s/g, ""),
        "email": COMPANY.email
      },
      "inLanguage": "en-AU"
    };
  }

  // Listing ItemList schema for shop category pages and blogs/guides hub
  if ((shopMatch || path === "/blogs") && items && items.length > 0) {
    itemListSchema = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": title,
      "description": fitDescription(desc),
      "numberOfItems": items.length,
      "itemListElement": items.slice(0, 30).map((it, idx) => {
        const itemUrl = it.url
          ? `${SITE}${it.url}`
          : it.type === "GUIDE" || it.updated
          ? `${SITE}/guides/${it.slug}`
          : it.sku
          ? `${SITE}/product/${it.slug || it.sku}`
          : `${SITE}/blogs/${it.slug}`;
        const itemDesc = it.desc || it.shortDescription || it.excerpt || it.description || it.summary || "";
        return {
          "@type": "ListItem",
          "position": idx + 1,
          "name": it.name || it.title,
          "url": itemUrl,
          ...(itemDesc ? { "description": String(itemDesc).replace(/\s+/g, " ").trim().slice(0, 200) } : {})
        };
      })
    };
  }

  const schemas = [
    organizationSchema && { id: "organization-jsonld", data: organizationSchema },
    websiteSchema && { id: "website-jsonld", data: websiteSchema },
    productSchema && { id: "product-jsonld", data: productSchema },
    trail && robots.startsWith("index") && { id: "breadcrumb-jsonld", data: breadcrumbList(trail) },
    article && { id: "article-jsonld", data: article },
    webPageSchema && { id: "webpage-jsonld", data: webPageSchema },
    faqSchema && { id: "faq-jsonld", data: faqSchema },
    itemListSchema && { id: "itemlist-jsonld", data: itemListSchema },
  ].filter(Boolean);

  // Stored SEO keywords can still carry the retired "same day dispatch" promise; never publish it.
  keywords = String(keywords || "")
    .split(",")
    .filter((k) => !/same[- ]day/i.test(k))
    .join(",");

  return {
    title,
    desc: fitDescription(desc, { noShippingPadding: Boolean(pm && product?.pickupOnly) }),
    ogType,
    keywords,
    image: socialImage,
    robots,
    canonical: SITE + canonicalPath,
    schemas,
  };
}
