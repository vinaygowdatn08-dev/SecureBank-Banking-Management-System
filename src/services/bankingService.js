import api from './api';

const getMessage = (error, fallback) => error.response?.data?.message || error.message || fallback;
const idempotencyKey = () => globalThis.crypto?.randomUUID?.()
  || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const transactionParams = (accountNumber, filters = {}) => {
  const params = new URLSearchParams();
  if (accountNumber) params.set('accountNumber', accountNumber);
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== 'ALL') params.set(key, value);
  });
  return params;
};

export const bankingService = {
  async getAccountBalance(accountIdOrNumber) {
    try {
      const isAccountNumber = /^\d{12}$/.test(String(accountIdOrNumber));
      const url = isAccountNumber
        ? `/accounts/balance?accountNumber=${encodeURIComponent(accountIdOrNumber)}`
        : `/accounts/${encodeURIComponent(accountIdOrNumber)}/balance`;
      const response = await api.get(url);
      return { success: true, data: response.data };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to fetch balance'));
    }
  },

  async getAccounts() {
    try {
      const response = await api.get('/accounts');
      return { success: true, data: response.data.accounts };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to fetch accounts'));
    }
  },

  async createAccount(accountType) {
    try {
      const response = await api.post('/accounts', { accountType });
      return { success: true, data: response.data.account };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to create account'));
    }
  },

  async deposit(accountNumber, amount, description) {
    try {
      const response = await api.post('/transactions/deposit', {
        accountNumber, amount, description
      }, { headers: { 'Idempotency-Key': idempotencyKey() } });
      return { success: true, data: response.data };
    } catch (error) {
      throw new Error(getMessage(error, 'Deposit failed'));
    }
  },

  async withdraw(accountNumber, amount, description) {
    try {
      const response = await api.post('/transactions/withdraw', {
        accountNumber, amount, description
      }, { headers: { 'Idempotency-Key': idempotencyKey() } });
      return { success: true, data: response.data };
    } catch (error) {
      throw new Error(getMessage(error, 'Withdrawal failed'));
    }
  },

  async transfer(senderAccount, beneficiaryAccount, amount, remarks) {
    try {
      const response = await api.post('/transactions/transfer', {
        senderAccount, beneficiaryAccount, amount, remarks
      }, { headers: { 'Idempotency-Key': idempotencyKey() } });
      return { success: true, data: response.data };
    } catch (error) {
      throw new Error(getMessage(error, 'Transfer failed'));
    }
  },

  async getTransactionHistory(accountNumber, filters = {}) {
    try {
      const params = transactionParams(accountNumber, filters);
      const response = await api.get(`/transactions?${params.toString()}`);
      return { success: true, data: response.data.transactions };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to fetch transactions'));
    }
  },

  async getProfile() {
    try {
      const response = await api.get('/users/profile');
      return { success: true, data: response.data.user };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to fetch profile'));
    }
  },

  async updateProfile(_customerId, updates) {
    try {
      const response = await api.put('/users/profile', updates);
      return { success: true, data: response.data.user };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to update profile'));
    }
  },

  async changePassword(_customerId, currentPassword, newPassword) {
    try {
      const response = await api.put('/users/change-password', { currentPassword, newPassword });
      if (response.data.token) localStorage.setItem('authToken', response.data.token);
      return { success: true, data: response.data };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to change password'));
    }
  },

  async getBeneficiaries() {
    try {
      const response = await api.get('/beneficiaries');
      return { success: true, data: response.data.beneficiaries };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to fetch beneficiaries'));
    }
  },

  async addBeneficiary(details) {
    try {
      const response = await api.post('/beneficiaries', details);
      return { success: true, data: response.data.beneficiary };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to add beneficiary'));
    }
  },

  async updateBeneficiary(id, details) {
    try {
      const response = await api.put(`/beneficiaries/${id}`, details);
      return { success: true, data: response.data.beneficiary };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to update beneficiary'));
    }
  },

  async deleteBeneficiary(id) {
    try {
      const response = await api.delete(`/beneficiaries/${id}`);
      return { success: true, data: response.data };
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to delete beneficiary'));
    }
  },

  async exportTransactions(accountNumber, filters = {}) {
    try {
      const params = transactionParams(accountNumber, filters);
      const response = await api.get(`/transactions/export.csv?${params.toString()}`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      throw new Error(getMessage(error, 'Failed to export transactions'));
    }
  }
};
