import axios from 'axios';

// Use relative path so Vite proxy (configured in vite.config.js) forwards to backend port
// avoids hard-coded port and CORS issues.
const API_URL = '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  signup: (userData) => api.post('/auth/signup', userData),
  getMe: () => api.get('/auth/me'),
};

// Dispatches API
export const dispatchAPI = {
  getAll: (params) => api.get('/dispatches', { params }),
  getById: (id) => api.get(`/dispatches/${id}`),
  create: (data) => api.post('/dispatches', data),
  update: (id, data) => api.put(`/dispatches/${id}`, data),
  delete: (id) => api.delete(`/dispatches/${id}`),
  checkInventory: (product_name, quantity) =>
    api.get('/dispatches/inventory/check', { params: { product_name, quantity } }),
  getLowStockAlerts: () => api.get('/dispatches/inventory/alerts'),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getWeeklyDispatches: () => api.get('/dashboard/weekly-dispatches'),
  getTransportDistribution: () => api.get('/dashboard/transport-distribution'),
  getStatusDistribution: () => api.get('/dashboard/status-distribution'),
  getMonthlyData: () => api.get('/dashboard/monthly-data'),
};

export default api;
