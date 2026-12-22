import { useQuery } from '@tanstack/react-query';
import {
  getAdminDashboardStatsApi,
  getAdminOrdersApi,
  getAdminProductsApi,
} from '../../api/endpoints/admin.api';
import { api } from '../../lib/api';

export const ADMIN_QUERY_KEYS = {
  all: ['admin'],
  dashboard: () => [...ADMIN_QUERY_KEYS.all, 'dashboard'],
  orders: () => [...ADMIN_QUERY_KEYS.all, 'orders'],
  products: () => [...ADMIN_QUERY_KEYS.all, 'products'],
  customers: () => [...ADMIN_QUERY_KEYS.all, 'customers'],
  enquiries: () => [...ADMIN_QUERY_KEYS.all, 'enquiries'],
  promos: () => [...ADMIN_QUERY_KEYS.all, 'promos'],
};

export function useAdminDashboardStats(options = {}) {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.dashboard(),
    queryFn: () => getAdminDashboardStatsApi(),
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
    ...options,
  });
}

export function useAdminOrders(options = {}) {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.orders(),
    queryFn: () => getAdminOrdersApi(),
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
    ...options,
  });
}

export function useAdminProducts(options = {}) {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.products(),
    queryFn: () => getAdminProductsApi(),
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 15,
    ...options,
  });
}

export function useAdminCustomers(options = {}) {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.customers(),
    queryFn: async () => {
      const res = await api.get('/admin/customers?limit=500');
      const items = res?.items || res?.data?.items || res?.data?.customers || res?.data || [];
      return Array.isArray(items) ? items : [];
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
    ...options,
  });
}

export function useAdminEnquiries(options = {}) {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.enquiries(),
    queryFn: async () => {
      const res = await api.get('/enquiries?limit=200');
      const items = res?.items || res?.data?.items || [];
      return Array.isArray(items)
        ? items.map((e) => ({ ...e, id: e.ref || e.id || e.enquiryNumber, at: e.createdAt }))
        : [];
    },
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
    ...options,
  });
}

export function useAdminPromos(options = {}) {
  return useQuery({
    queryKey: ADMIN_QUERY_KEYS.promos(),
    queryFn: async () => {
      const res = await api.get('/promos');
      const items = res?.items || res?.data?.items || [];
      return Array.isArray(items) ? items : [];
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
    ...options,
  });
}
