const toSlug = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

const normalizeEnAuText = (value) =>
  String(value || "").replace(/\bsliding center post\b/gi, (m) =>
    m[0] === "S" ? "Sliding centre post" : "sliding centre post"
  );

const normalizeSpecs = (raw) => {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  for (const [key, val] of Object.entries(raw)) {
    const cleanKey = key === "Color" ? "Colour" : key;
    out[cleanKey] = typeof val === "string" ? normalizeEnAuText(val) : val;
  }
  return out;
};

/**
 * Normalizes backend product payload into a consistent frontend entity
 */
export function normalizeProduct(p) {
  if (!p) return null;

  const sku = p.sku ? p.sku.toUpperCase() : '';
  // Disambiguate ATP-TP-61 (502mm Arm 274mm) when the stored name duplicates its 545mm sibling.
  const rawName = p.name || '';
  const name = sku === 'ATP-TP-61' && /545mm Arm 432mm/i.test(rawName)
    ? rawName.replace(/545mm Arm 432mm/i, '502mm Arm 274mm')
    : rawName;
  const rawSellingPrice = p.pricing?.sellingPrice ?? p.price;
  const sellingPriceNumber = typeof rawSellingPrice === 'string' && rawSellingPrice.trim() !== ''
    ? Number(rawSellingPrice)
    : rawSellingPrice;
  const hasFixedPrice = typeof sellingPriceNumber === 'number'
    && Number.isFinite(sellingPriceNumber)
    && sellingPriceNumber > 0;
  const isEnquiry = p.pricing?.isPOA === true || p.price === null || !hasFixedPrice;
  const sellingPrice = isEnquiry ? null : sellingPriceNumber;
  const categorySlug = p.categorySlug || (typeof p.category === 'object' ? p.category?.slug : p.category) || '';

  const firstImg = Array.isArray(p.images) && p.images[0]
    ? (typeof p.images[0] === 'string' ? p.images[0] : p.images[0]?.url)
    : null;
  const imageUrl = p.imageUrl || firstImg || p.image || '';

  return {
    id: p._id || p.id || sku,
    _id: p._id || p.id || sku,
    sku,
    name,
    slug: p.slug || toSlug(name) || sku.toLowerCase(),
    category: categorySlug,
    categorySlug,
    categoryName: typeof p.category === 'object' ? p.category?.name : '',
    sub: p.sub || p.subCategory || '',
    price: sellingPrice,
    pricing: {
      ...(p.pricing || {}),
      mrp: isEnquiry ? null : (p.pricing?.mrp ?? sellingPrice ?? 0),
      sellingPrice: isEnquiry ? null : sellingPrice,
      tradePrice: isEnquiry ? null : (p.pricing?.tradePrice || 0),
      isPOA: isEnquiry,
    },
    brand: typeof p.brand === 'object' ? p.brand?.name : (p.brandName || p.brand || 'Aurex'),
    brandName: typeof p.brand === 'object' ? p.brand?.name : (p.brandName || p.brand || 'Aurex'),
    // The API keeps rating/reviewCount in step with approved reviews; never invent a score for an unreviewed part.
    rating: (p.reviewCount || p.reviews) ? (p.rating || 0) : 0,
    reviews: p.reviewCount || p.reviews || 0,
    reviewCount: p.reviewCount || p.reviews || 0,
    badge: p.badge || (p.badges?.[0]?.label) || (p.isFeatured ? 'Popular' : ''),
    fit: p.fit || p.fitmentSummary || '',
    oem: p.oem || p.oemPartNumber || '',
    status: p.stockStatus || p.status || 'In stock VIC',
    stockStatus: p.stockStatus || p.status || 'In stock VIC',
    publicationStatus: p.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
    isVisible: p.isVisible !== undefined ? Boolean(p.isVisible) : (p.status !== 'DRAFT' && p.status !== 'ARCHIVED'),
    isPublished: p.isPublished !== undefined ? Boolean(p.isPublished) : (p.status !== 'DRAFT' && p.status !== 'ARCHIVED'),
    lead: p.leadTimeDays
      ? `${p.leadTimeDays} days`
      : /^ships in 24 ?hrs?$/i.test(String(p.lead || '').trim()) ? '' : (p.lead || ''),
    desc: normalizeEnAuText(p.description || p.desc || name || ''),
    description: normalizeEnAuText(p.description || p.desc || name || ''),
    shortDescription: normalizeEnAuText(p.shortDescription || p.desc || ''),
    specs: normalizeSpecs((p.specs && typeof p.specs === 'object') ? p.specs : (p.technicalSpecifications || {})),
    images: Array.isArray(p.images) && p.images.length > 0 ? p.images : (imageUrl ? [{ url: imageUrl, publicId: sku }] : []),
    imageUrl,
    inventory: p.inventory || { stock: 15 },
    dimensions: {
      lengthCm: Number(p.dimensions?.lengthCm) || 0,
      widthCm: Number(p.dimensions?.widthCm) || 0,
      heightCm: Number(p.dimensions?.heightCm) || 0,
      weightKg: Number(p.dimensions?.weightKg) || 1.0,
    },
    shippingClass: p.shippingClass || 'PARCEL',
    pickupOnly: Boolean(p.pickupOnly),
    isFeatured: Boolean(p.isFeatured),
    isBestSeller: Boolean(p.isBestSeller),
    seo: p.seo || null,
  };
}

export function normalizeProducts(products = []) {
  if (!Array.isArray(products)) return [];
  return products.map(normalizeProduct).filter(Boolean);
}

export default normalizeProducts;
