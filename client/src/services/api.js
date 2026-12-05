const API_BASE = '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('yb_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  getCategories: () => request('/products/categories'),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const query = qs.toString();
    return request(`/products${query ? `?${query}` : ''}`);
  },
  getProduct: (slug) => request(`/products/${encodeURIComponent(slug)}`),
  addReview: (slug, payload) =>
    request(`/products/${encodeURIComponent(slug)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getWilayas: () => request('/wilayas'),
  validatePromo: (code, subtotalDzd) =>
    request('/promo/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotalDzd }),
    }),
  createOrder: (payload) =>
    request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  trackOrder: (orderNumber, phone) =>
    request(
      `/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`
    ),
  getMyOrders: () => request('/orders/my'),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  // Admin endpoints
  adminDashboard: () => request('/admin/dashboard'),
  adminOrders: (status = 'all') => request(`/admin/orders?status=${encodeURIComponent(status)}`),
  adminUpdateOrderStatus: (id, status) =>
    request(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  adminProducts: () => request('/admin/products'),
  adminCreateProduct: (payload) =>
    request('/admin/products', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateProduct: (id, payload) =>
    request(`/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminDeleteProduct: (id) =>
    request(`/admin/products/${id}`, { method: 'DELETE' }),
  adminUpdateWilaya: (code, payload) =>
    request(`/admin/wilayas/${code}`, { method: 'PATCH', body: JSON.stringify(payload) }),
};
