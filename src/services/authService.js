import api, { API_BASE_URL } from './api';

const saveSession = ({ token, user }) => {
  localStorage.setItem('authToken', token);
  return { token, user };
};

const getMessage = (error, fallback) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ECONNABORTED') {
    return `SecureBank API timed out at ${API_BASE_URL}. Check the backend and MongoDB connection.`;
  }
  if (error.request || error.code === 'ERR_NETWORK') {
    return `Cannot reach SecureBank API at ${API_BASE_URL}. Start the backend and confirm CORS allows the Vite origin.`;
  }
  return error.message || fallback;
};

export const authService = {
  async login(customerId, password) {
    try {
      const response = await api.post('/auth/login', { customerId, password });
      return { success: true, data: saveSession(response.data) };
    } catch (error) {
      throw new Error(getMessage(error, 'Login failed'));
    }
  },

  async register(userData) {
    try {
      const response = await api.post('/auth/register', userData);
      return { success: true, data: saveSession(response.data) };
    } catch (error) {
      throw new Error(getMessage(error, 'Registration failed'));
    }
  },

  async me() {
    try {
      const response = await api.get('/auth/me');
      return response.data.user;
    } catch (error) {
      this.clearSession();
      throw new Error(getMessage(error, 'Unable to restore session'));
    }
  },

  async logout() {
    try {
      if (localStorage.getItem('authToken')) await api.post('/auth/logout');
    } finally {
      this.clearSession();
    }
  },

  clearSession() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  },

  isAuthenticated() {
    return Boolean(localStorage.getItem('authToken'));
  }
};
