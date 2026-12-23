const PROD_HOSTS = new Set(["www.aurextruckparts.com.au", "aurextruckparts.com.au"]);

const STATIC_EXT_RX = /\.(?:js|css|mjs|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|xml|txt|json|webmanifest|map)$/i;

export default function middleware(request) {
  const url = new URL(request.url);
  const { pathname, searchParams, hostname } = url;

  // Non-production deployments (Vercel preview/staging): block crawlers via robots.txt
  if (!PROD_HOSTS.has(hostname) && pathname === "/robots.txt") {
    return new Response("User-agent: *\nDisallow: /\n", {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  // Skip API, static assets, and robots/sitemap routes
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/images/") ||
    STATIC_EXT_RX.test(pathname)
  ) {
    return new Response(null, { headers: { "x-middleware-next": "1" } });
  }

  // Legacy query-parameter 301 redirects (?sku=, ?id=, ?product_id=, ?p=, ?page_id=)
  const legacyProduct = searchParams.get("sku") || searchParams.get("product_id") || searchParams.get("id");
  if (legacyProduct && (pathname === "/" || pathname === "/shop" || pathname === "/product")) {
    const clean = legacyProduct.trim();
    if (/^[A-Za-z0-9._-]+$/.test(clean)) {
      const dest = new URL(`/product/${clean}`, url.origin);
      return Response.redirect(dest.toString(), 301);
    }
  }

  const legacyPage = searchParams.get("p") || searchParams.get("page_id");
  if (legacyPage && pathname === "/") {
    const clean = legacyPage.trim().toLowerCase().replace(/^\/+/, "");
    if (/^[a-z0-9._-]+$/.test(clean)) {
      const dest = new URL(`/${clean}`, url.origin);
      return Response.redirect(dest.toString(), 301);
    }
  }

  // Enforce lowercase canonical URLs on public routes with 301 (skip legacy /product/ATP-... SKUs so vercel.json maps them in 1 hop)
  const isLegacyUpperSku = /^\/product\/ATP-/i.test(pathname) || /^\/p\/ATP-/i.test(pathname);
  // Order numbers (ATP-...) are upper case, and Stripe returns paying customers to /order-success/ATP-...
  const isOrderPage = pathname.startsWith("/order-success/");
  if (!isLegacyUpperSku && !isOrderPage && /[A-Z]/.test(pathname)) {
    const target = new URL(url.href);
    target.pathname = pathname.toLowerCase();
    return Response.redirect(target.toString(), 301);
  }

  return new Response(null, { headers: { "x-middleware-next": "1" } });
}

export const config = {
  matcher: ["/((?!assets/|images/|api/).*)"],
};
