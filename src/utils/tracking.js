/**
 * Conversion events for Google Tag Manager (GTM-NRTJ4TLN).
 *
 * Everything is pushed to window.dataLayer; GTM tags (GA4 + Google Ads conversions) are set up in
 * the GTM workspace and listen for these event names:
 *
 *   purchase            order confirmation page, once per order (GA4 ecommerce format, AUD)
 *   tail_lift_enquiry   tail lift enquiry form, or a tail lift quote request from a product page
 *   form_submission     any enquiry (kept for existing GTM triggers)
 *
 * Each conversion is sent once per order number / enquiry reference in this browser, so a refresh
 * or a second visit to the confirmation page does not count it again.
 */

const SENT_KEY = "aurex_tracked_conversions";
const SESSION_SENT = new Set();

function alreadySent(key) {
  if (SESSION_SENT.has(key)) return true;
  try {
    return JSON.parse(localStorage.getItem(SENT_KEY) || "[]").includes(key);
  } catch {
    return false;
  }
}

function markSent(key) {
  SESSION_SENT.add(key);
  try {
    const list = JSON.parse(localStorage.getItem(SENT_KEY) || "[]").filter((k) => k !== key);
    localStorage.setItem(SENT_KEY, JSON.stringify([key, ...list].slice(0, 100)));
  } catch {}
}

function push(payload) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

const money = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * Order confirmation. `value` is what the customer pays: parts after discounts, plus freight,
 * GST included. `tax` (GST) and `shipping` are sent separately so reports can subtract them.
 * Card orders are only sent once the payment is confirmed; bank transfer, pay on pickup and
 * trade account orders are sent when placed, marked payment_status "pending".
 */
export function trackPurchase(order) {
  const rawId = order?.orderNumber || order?.id || order?.ref;
  if (!rawId) return false;
  const id = String(rawId).trim().toUpperCase();

  const paymentStatus = String(order.paymentStatus || order.payment?.status || "").toUpperCase();
  const paymentMethod =
    typeof order.payment === "string"
      ? order.payment
      : order.payment?.method || order.paymentMethod || "";
  const paid = ["PAID", "AUTHORIZED"].includes(paymentStatus);
  const byCard = /card|stripe/i.test(paymentMethod);
  if (byCard && !paid) return false;

  const key = `purchase:${id}`;
  if (alreadySent(key)) return false;

  const pricing = order.pricing || {};
  const lines = order.items || order.lines || [];
  const value = money(order.total ?? pricing.grandTotal);
  if (!(value > 0)) return false;

  push({ ecommerce: null }); // clear the previous ecommerce object, as GA4 recommends
  push({
    event: "purchase",
    value,
    currency: "AUD",
    transaction_id: id,
    payment_type: paymentMethod,
    payment_status: paid ? "paid" : "pending",
    shipping_method:
      typeof order.shipping === "string"
        ? order.shipping
        : order.shippingMethod || order.shipping?.method || "",
    ecommerce: {
      transaction_id: id,
      value,
      tax: money(pricing.tax ?? order.tax),
      shipping: money(order.shippingFee ?? pricing.shippingFee),
      currency: "AUD",
      coupon: order.promoCode || order.couponCode || undefined,
      discount: money(order.discount ?? pricing.totalDiscount) || undefined,
      items: lines.map((l, index) => ({
        item_id: l.sku,
        item_name: l.name,
        price: money(l.unitPrice ?? l.price),
        quantity: Number(l.quantity ?? l.qty) || 1,
        index,
      })),
    },
  });
  markSent(key);
  return true;
}

/**
 * An enquiry the API accepted. kind "tail-lift" also fires tail_lift_enquiry, the separate
 * conversion the ads team asked for. Without a reference (should not happen) the enquiry is
 * still sent, but cannot be de-duplicated.
 */
export function trackEnquiry({ kind = "general", ref = "", sku = "", topic = "", source = "" }) {
  const key = ref ? `enquiry:${ref}` : "";
  if (key && alreadySent(key)) return false;

  const common = {
    enquiry_ref: ref || "",
    product_sku: sku || "",
    enquiry_topic: topic || sku || "General",
    form_location: source,
  };

  if (kind === "tail-lift") push({ event: "tail_lift_enquiry", ...common });
  push({
    event: "form_submission",
    conversion_type: kind === "tail-lift" ? "tail_lift_quote" : kind === "product-quote" ? "product_quote" : "contact_quote",
    ...common,
  });
  if (key) markSent(key);
  return true;
}

export const isTailLiftProduct = (p) =>
  Boolean(p) && (p.category === "tail-lifts" || p.categorySlug === "tail-lifts" || String(p.sku || "").startsWith("ATP-TL-"));
