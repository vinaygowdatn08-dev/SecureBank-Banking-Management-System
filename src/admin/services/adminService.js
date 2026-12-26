import axios from 'axios';
import { API_BASE_URL } from '../../services/api';

export const ADMIN_TOKEN_KEY = 'securebankAdminToken';

const adminApi = axios.create({
  baseURL: `${API_BASE_URL}/admin`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(ADMIN_TOKEN_KEY)) {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      if (window.location.pathname.startsWith('/admin')) {
        window.location.assign(`${import.meta.env.BASE_URL}admin/login`);
      }
    }
    return Promise.reject(error);
  }
);

const params = (values) => Object.fromEntries(
  Object.entries(values).filter(([, value]) => value !== '' && value !== undefined && value !== null)
);

export const adminService = {
  api: adminApi,

  async login(email, password) {
    const response = await adminApi.post('/login', { email, password });
    localStorage.setItem(ADMIN_TOKEN_KEY, response.data.token);
    return response.data;
  },

  async logout() {
    try {
      await adminApi.post('/logout');
    } finally {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  },

  async getProfile() {
    return (await adminApi.get('/profile')).data.admin;
  },

  async getDashboard() {
    return (await adminApi.get('/dashboard')).data;
  },

  async getUsers(filters = {}) {
    return (await adminApi.get('/users', { params: params(filters) })).data;
  },

  async getUser(id) {
    return (await adminApi.get(`/users/${id}`)).data;
  },

  async updateUserStatus(id, status) {
    return (await adminApi.patch(`/users/${id}/status`, { status })).data.user;
  },

  async getAccounts(filters = {}) {
    return (await adminApi.get('/accounts', { params: params(filters) })).data;
  },

  async getAccount(id) {
    return (await adminApi.get(`/accounts/${id}`)).data;
  },

  async updateAccountStatus(id, status) {
    return (await adminApi.patch(`/accounts/${id}/status`, { status })).data.account;
  },

  async getTransactions(filters = {}) {
    return (await adminApi.get('/transactions', { params: params(filters) })).data;
  },

  async getTransaction(id) {
    return (await adminApi.get(`/transactions/${encodeURIComponent(id)}`)).data.transaction;
  },

  async getAnalytics(period = 'daily') {
    return (await adminApi.get('/analytics', { params: { period } })).data;
  },

  async getReports(period = 'monthly') {
    return (await adminApi.get('/reports', { params: { period } })).data;
  },

  async exportTransactions(filters = {}) {
    const response = await adminApi.get('/reports/transactions.csv', {
      params: params(filters),
      responseType: 'blob'
    });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'securebank-admin-transactions.csv';
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  async getAuditLogs(filters = {}) {
    return (await adminApi.get('/audit-logs', { params: params(filters) })).data;
  },

  async updateProfile(updates) {
    return (await adminApi.patch('/profile', updates)).data.admin;
  },

  async getSessions() {
    return (await adminApi.get('/sessions')).data;
  },

  async changePassword(currentPassword, newPassword) {
    const response = await adminApi.post('/change-password', { currentPassword, newPassword });
    localStorage.setItem(ADMIN_TOKEN_KEY, response.data.token);
    return response.data;
  }
};

export const getAdminError = (error, fallback = 'Unable to complete this request.') =>
  error.response?.data?.message || error.message || fallback;

export const formatMoney = (amount, currency = 'USD') => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency,
  maximumFractionDigits: 2
}).format(Number(amount) || 0);

export const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
  : '—';
