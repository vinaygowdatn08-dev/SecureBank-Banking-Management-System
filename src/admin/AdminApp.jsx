import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AdminProvider from './context/AdminProvider';
import { useAdmin } from './context/useAdmin';
import AdminLayout from './layouts/AdminLayout';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminUsers from './pages/AdminUsers';
import AdminAccounts from './pages/AdminAccounts';
import AdminBeneficiaries from './pages/AdminBeneficiaries';
import AdminTransactions from './pages/AdminTransactions';
import AdminAnalytics from './pages/AdminAnalytics';
import AdminReports from './pages/AdminReports';
import AdminAuditLogs from './pages/AdminAuditLogs';
import AdminSettings from './pages/AdminSettings';
import './admin.css';

const RouteLoading = () => <div className="admin-fullscreen-loading"><span className="admin-loader" /> Verifying administrator session…</div>;

const AdminProtectedRoute = ({ children }) => {
  const { admin, loading } = useAdmin();
  const location = useLocation();
  if (loading) return <RouteLoading />;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return children;
};

const AdminPublicRoute = ({ children }) => {
  const { admin, loading } = useAdmin();
  if (loading) return <RouteLoading />;
  return admin ? <Navigate to="/admin/dashboard" replace /> : children;
};

const AdminRoutes = () => (
  <>
    <Routes>
      <Route path="/admin/login" element={<AdminPublicRoute><AdminLogin /></AdminPublicRoute>} />
      <Route path="/admin" element={<AdminProtectedRoute><AdminLayout /></AdminProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="accounts" element={<AdminAccounts />} />
        <Route path="beneficiaries" element={<AdminBeneficiaries />} />
        <Route path="transactions" element={<AdminTransactions />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
      <Route path="*" element={<Navigate to="/admin/login" replace />} />
    </Routes>
  </>
);

const AdminApp = () => (
  <AdminProvider>
    <AdminRoutes />
  </AdminProvider>
);

export default AdminApp;
