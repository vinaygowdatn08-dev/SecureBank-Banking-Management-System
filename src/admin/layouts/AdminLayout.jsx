import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, BarChart3, Building2, ChevronLeft, ChevronRight, ClipboardList, CreditCard,
  LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, UserRound, X
} from 'lucide-react';
import { useAdmin } from '../context/useAdmin';
import AdminNotice from '../components/AdminNotice';

const navigation = [
  { label: 'Dashboard', to: 'dashboard', icon: LayoutDashboard },
  { label: 'Users', to: 'users', icon: Users },
  { label: 'Accounts', to: 'accounts', icon: Building2 },
  { label: 'Beneficiaries', to: 'beneficiaries', icon: UserRound },
  { label: 'Transactions', to: 'transactions', icon: CreditCard },
  { label: 'Analytics', to: 'analytics', icon: BarChart3 },
  { label: 'Reports', to: 'reports', icon: ClipboardList },
  { label: 'Audit logs', to: 'audit-logs', icon: Activity },
  { label: 'Settings', to: 'settings', icon: Settings }
];

const pageTitles = {
  dashboard: 'Overview',
  users: 'Customer management',
  accounts: 'Bank accounts',
  beneficiaries: 'Beneficiaries',
  transactions: 'Transaction monitoring',
  analytics: 'Analytics',
  reports: 'Reports',
  'audit-logs': 'Security activity',
  settings: 'Admin settings'
};

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { admin, logout, notify } = useAdmin();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPage = location.pathname.split('/').filter(Boolean).pop();

  const signOut = async () => {
    try {
      await logout();
    } catch (error) {
      notify('error', error.response?.data?.message || 'Session cleared locally; server logout could not be confirmed.');
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  return (
    <div className={`admin-shell${collapsed ? ' admin-shell-collapsed' : ''}`}>
      {sidebarOpen &&       <button type="button" className="admin-mobile-shade" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}
      <aside className={`admin-sidebar${sidebarOpen ? ' admin-sidebar-open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-brand-mark"><ShieldCheck size={21} /></div>
          <div className="admin-brand-copy"><strong>SecureBank</strong><span>ADMINISTRATION</span></div>
          <button type="button" className="admin-sidebar-toggle" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar">
            {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
          </button>
          <button type="button" className="admin-mobile-close" onClick={() => setSidebarOpen(false)} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <p className="admin-nav-caption">WORKSPACE</p>
        <nav className="admin-navigation" aria-label="Admin navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={`/admin/${to}`}
              className={({ isActive }) => `admin-nav-link${isActive ? ' admin-nav-link-active' : ''}`}
              onClick={() => setSidebarOpen(false)}
              title={collapsed ? label : undefined}
            >
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <div className="admin-security-note"><ShieldCheck size={17} /><span>Secure admin session</span></div>
          <button className="admin-nav-link admin-logout-link" onClick={signOut}>
            <LogOut size={18} /><span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button className="admin-mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
          <div>
            <p className="admin-topbar-label">SecureBank / Administration</p>
            <h2>{pageTitles[currentPage] || 'Administration'}</h2>
          </div>
          <div className="admin-topbar-user">
            <span className="admin-avatar">{admin?.name?.slice(0, 1)?.toUpperCase() || 'A'}</span>
            <span><strong>{admin?.name}</strong><small>Administrator</small></span>
          </div>
        </header>
        <main className="admin-content"><Outlet /></main>
      </div>
      <AdminNotice />
    </div>
  );
};

export default AdminLayout;
