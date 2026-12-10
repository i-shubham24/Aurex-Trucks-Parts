import { apiClient } from '../client';
import { normalizeProducts, normalizeProduct } from '../normalizers/product.normalizer';
import { normaliseOrder } from '../../lib/api';

/**
 * Fetch executive dashboard statistics from the backend
 */
export async function getAdminDashboardStatsApi() {
  const response = await apiClient.get('/admin/dashboard');
  const payload = response?.data || response || {};
  const data = payload?.stats || payload || {};
  const recentOrders = payload.recentOrders || data.recentOrders || [];
  const recentQuotes = payload.recentQuotes || data.recentQuotes || [];
  return {
    revenue: data.revenue ?? data.totalRevenue ?? 0,
    orders: data.orders ?? data.totalOrders ?? 0,
    products: data.products ?? data.totalProducts ?? 0,
    customers: data.customers ?? data.totalCustomers ?? 0,
    tradeCustomers: data.tradeCustomers ?? 0,
    openQuotes: data.openQuotes ?? 0,
    lowStockProducts: data.lowStockProducts ?? 0,
    recentOrders: recentOrders.map(normaliseOrder),
    recentQuotes,
  };
}

/**
 * Fetch all products for admin management
 */
export async function getAdminProductsApi(params = {}) {
  const response = await apiClient.get('/admin/products', {
    params: {
      limit: 1000,
      ...params,
    },
  });

  const raw = response?.data?.products || response?.products || response?.items || [];
  const normalized = normalizeProducts(raw);

  return {
    products: normalized,
    total: response?.data?.pagination?.total || normalized.length,
    pagination: response?.data?.pagination || {},
  };
}

/**
 * Create a new product in the catalog
 */
export async function createAdminProductApi(productPayload) {
  const response = await apiClient.post('/admin/products', productPayload);
  const raw = response?.data?.product || response?.product;
  return normalizeProduct(raw);
}

/**
 * Update an existing product
 */
export async function updateAdminProductApi(identifier, productPayload) {
  const response = await apiClient.put(`/admin/products/${encodeURIComponent(identifier)}`, productPayload);
  const raw = response?.data?.product || response?.product;
  return normalizeProduct(raw);
}

/**
 * Upload a product image to the server/CDN.
 * Throws on failure; callers must surface the error rather than fall back to
 * a base64 data URL (those would end up stored in the database).
 */
export async function uploadAdminImageApi(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await apiClient.post('/uploads', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  const url = response?.url || response?.data?.url || response?.path;
  if (!url) throw new Error('No URL returned from upload');
  return url;
}

/**
 * Delete a product from the catalog
 */
export async function deleteAdminProductApi(identifier) {
  const response = await apiClient.delete(`/admin/products/${encodeURIComponent(identifier)}`);
  return response?.data || response;
}

/**
 * Fetch all orders for admin management
 */
export async function getAdminOrdersApi(params = {}) {
  const response = await apiClient.get('/admin/orders', {
    params: {
      limit: 500,
      ...params,
    },
  });

  const raw = response?.data?.orders || response?.data?.items || response?.items || response?.orders || [];
  const normalized = (Array.isArray(raw) ? raw : []).map(normaliseOrder);

  return {
    orders: normalized,
    total: response?.data?.pagination?.total || normalized.length,
    pagination: response?.data?.pagination || {},
  };
}

/**
 * Fetch single order detail
 */
export async function getAdminOrderDetailApi(id) {
  const response = await apiClient.get(`/admin/orders/${encodeURIComponent(id)}`);
  const raw = response?.data?.order || response?.order;
  return normaliseOrder(raw);
}

/**
 * Update an order's fulfilment status
 */
export async function updateAdminOrderStatusApi(orderRef, { status, note, carrier, trackingNumber }) {
  const response = await apiClient.patch(`/admin/orders/${encodeURIComponent(orderRef)}/status`, {
    status,
    note,
    carrier,
    trackingNumber,
  });

  const raw = response?.data?.order || response?.order;
  return normaliseOrder(raw);
}

/**
 * Request live Transdirect freight quotes for a customer order
 */
export async function getOrderTransdirectQuotesApi(orderRef, payload = {}) {
  const response = await apiClient.post(`/admin/orders/${encodeURIComponent(orderRef)}/transdirect/quotes`, payload);
  const data = response?.data || response || {};
  return {
    bookingId: data.bookingId,
    quotes: data.quotes || [],
    quoteErrors: data.quoteErrors || [],
    items: data.items || [],
    totalWeightKg: data.totalWeightKg || 0,
    tailgateDelivery: Boolean(data.tailgateDelivery),
    order: data.order ? normaliseOrder(data.order) : null,
  };
}

/**
 * Confirm a Transdirect courier booking for an order
 */
export async function bookOrderTransdirectApi(orderRef, payload) {
  const response = await apiClient.post(`/admin/orders/${encodeURIComponent(orderRef)}/transdirect/book`, payload);
  const raw = response?.data?.order || response?.order;
  return normaliseOrder(raw);
}

/**
 * Refresh Transdirect booking status, connote, and label availability for an order
 */
export async function refreshOrderTransdirectApi(orderRef) {
  const response = await apiClient.post(`/admin/orders/${encodeURIComponent(orderRef)}/transdirect/refresh`);
  const raw = response?.data?.order || response?.order;
  return normaliseOrder(raw);
}

/**
 * Download Transdirect A4 or A6 shipping label PDF for a booked order
 */
export async function downloadOrderTransdirectLabelApi(orderRef, format = 'a4') {
  let blob;
  try {
    blob = await apiClient.get(`/admin/orders/${encodeURIComponent(orderRef)}/transdirect/label`, {
      params: { format },
      responseType: 'blob',
    });
  } catch (err) {
    // With responseType 'blob' the JSON error body arrives as a Blob, so read the server's message from it.
    let message = err?.message || 'Could not download the label.';
    if (typeof Blob !== 'undefined' && err?.data instanceof Blob) {
      try {
        const parsed = JSON.parse(await err.data.text());
        message = parsed?.error?.message || parsed?.message || message;
      } catch {}
    }
    if (err?.status === 409) {
      message = `${message} Transdirect is still generating this label; try again in a few minutes.`;
    }
    throw Object.assign(new Error(message), { status: err?.status });
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `transdirect-label-${orderRef}-${format}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export default {
  getAdminDashboardStatsApi,
  getAdminProductsApi,
  createAdminProductApi,
  updateAdminProductApi,
  uploadAdminImageApi,
  deleteAdminProductApi,
  getAdminOrdersApi,
  getAdminOrderDetailApi,
  updateAdminOrderStatusApi,
  getOrderTransdirectQuotesApi,
  bookOrderTransdirectApi,
  refreshOrderTransdirectApi,
  downloadOrderTransdirectLabelApi,
};
