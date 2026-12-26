import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminContext from './AdminContext';
import { ADMIN_TOKEN_KEY, adminService } from '../services/adminService';

const AdminProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      if (!localStorage.getItem(ADMIN_TOKEN_KEY)) {
        setLoading(false);
        return;
      }
      try {
        const currentAdmin = await adminService.getProfile();
        if (active) setAdmin(currentAdmin);
      } catch {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        if (active) setAdmin(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    restoreSession();
    return () => { active = false; };
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await adminService.login(email, password);
    setAdmin(result.admin);
    return result;
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminService.logout();
    } finally {
      setAdmin(null);
    }
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const result = await adminService.changePassword(currentPassword, newPassword);
    setAdmin(result.admin);
  }, []);

  const notify = useCallback((type, message) => {
    setNotice({ type, message, id: Date.now() });
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo(() => ({
    admin,
    loading,
    notice,
    clearNotice,
    notify,
    login,
    logout,
    changePassword,
    setAdmin
  }), [admin, loading, notice, clearNotice, notify, login, logout, changePassword]);

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
};

export default AdminProvider;
