import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token from localStorage
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-handle 401 → redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// ─── Typed API helpers ─────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  register: (data: { name: string; email: string; password: string; role: string; phone?: string }) =>
    api.post('/api/auth/register', data),
  me: () => api.get('/api/auth/me'),
};

export const ordersApi = {
  create: (data: object) => api.post('/api/orders', data),
  getById: (id: string) => api.get(`/api/orders/${id}`),
  myOrders: () => api.get('/api/orders/customer/me'),
  updateStatus: (id: string, status: string, note?: string) =>
    api.patch(`/api/orders/${id}/status`, { status, note }),
  assign: (orderId: string, driverId: string) =>
    api.post(`/api/orders/${orderId}/assign`, { driverId }),
};

export const driversApi = {
  list: () => api.get('/api/drivers'),
  activeOrders: () => api.get('/api/drivers/active-orders'),
  postLocation: (data: { lat: number; lng: number; heading?: number; speed?: number; orderId?: string }) =>
    api.post('/api/drivers/location', data),
  getLocation: (id: string) => api.get(`/api/drivers/${id}/location`),
};

export const adminApi = {
  stats: () => api.get('/api/admin/stats'),
  orders: (params?: object) => api.get('/api/admin/orders', { params }),
  drivers: () => api.get('/api/admin/drivers'),
  customers: () => api.get('/api/admin/customers'),
};

export const notificationsApi = {
  mine: () => api.get('/api/notifications/me'),
  markRead: (id: string) => api.patch(`/api/notifications/${id}/read`),
  markAllRead: () => api.patch('/api/notifications/read-all'),
};
