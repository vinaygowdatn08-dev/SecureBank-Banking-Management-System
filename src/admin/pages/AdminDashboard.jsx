import { useEffect, useState } from 'react';
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { ArrowDownLeft, ArrowUpRight, Building2, CircleDollarSign, CreditCard, ShieldBan, Users } from 'lucide-react';
import { adminService, formatDate, formatMoney, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, LoadingState, PageHeader, StatusPill } from '../components/AdminPrimitives';

const cards = [
  { key: 'totalUsers', label: 'Registered customers', icon: Users, tone: 'blue' },
  { key: 'activeUsers', label: 'Active customers', icon: Users, tone: 'green' },
  { key: 'blockedUsers', label: 'Blocked customers', icon: ShieldBan, tone: 'rose' },
  { key: 'totalAccounts', label: 'Bank accounts', icon: Building2, tone: 'violet' },
  { key: 'totalTransactions', label: 'Transactions', icon: CreditCard, tone: 'blue' },
  { key: 'successfulTransactions', label: 'Successful', icon: ArrowDownLeft, tone: 'green' },
  { key: 'failedTransactions', label: 'Unsuccessful', icon: ArrowUpRight, tone: 'rose' },
  { key: 'transactionVolume', label: 'Transaction volume', icon: CircleDollarSign, tone: 'gold', money: true }
];

const AdminDashboard = () => {
  const { notify } = useAdmin();
  const [dashboard, setDashboard] = useState(null);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([adminService.getDashboard(), adminService.getAnalytics('daily')])
      .then(([dashboardData, analytics]) => {
        if (!active) return;
        setDashboard(dashboardData);
        setTrend(analytics.transactions);
      })
      .catch((error) => notify('error', getAdminError(error, 'Dashboard data could not be loaded.')))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [notify]);

  if (loading) return <LoadingState label="Loading live banking data..." />;
  if (!dashboard) return <EmptyState title="Dashboard unavailable" description="Refresh the page after the API is available." />;

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="BANKING OPERATIONS"
        title="Good day, Administrator"
        description="Live overview of SecureBank customer, account and transaction activity."
      />
      <section className="admin-stat-grid" aria-label="Banking statistics">
        {cards.map(({ key, label, icon: Icon, tone, money }) => (
          <article className="admin-stat-card" key={key}>
            <div className={`admin-stat-icon admin-stat-${tone}`}><Icon size={19} /></div>
            <div className="admin-stat-label">{label}</div>
            <strong className="admin-stat-value">
              {money ? formatMoney(dashboard.statistics[key]) : Number(dashboard.statistics[key] || 0).toLocaleString()}
            </strong>
          </article>
        ))}
      </section>

      <section className="admin-panel admin-chart-panel">
        <div className="admin-panel-heading">
          <div><h2>Transaction activity</h2><p>Daily volume from successful ledger activity</p></div>
          <span className="admin-live-tag"><i /> Live data</span>
        </div>
        {trend.length ? (
          <div className="admin-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs><linearGradient id="adminVolume" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2b72e8" stopOpacity={0.22} /><stop offset="95%" stopColor="#2b72e8" stopOpacity={0.01} /></linearGradient></defs>
                <CartesianGrid stroke="#eef1f6" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                <YAxis tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} width={66} tickFormatter={(value) => `$${value}`} />
                <Tooltip formatter={(value) => [formatMoney(value), 'Volume']} contentStyle={{ borderRadius: 12, border: '1px solid #e8ecf3', boxShadow: '0 12px 30px #17284b12' }} />
                <Area type="monotone" dataKey="volume" stroke="#286bd6" strokeWidth={2.5} fill="url(#adminVolume)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyState title="No transaction activity" description="The chart will populate when transactions are recorded." />}
      </section>

      <div className="admin-dashboard-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Recent customer registrations</h2><p>Newest accounts created</p></div></div>
          {dashboard.recentUsers.length ? (
            <div className="admin-list">
              {dashboard.recentUsers.map((user) => (
                <div className="admin-list-row" key={user.id}>
                  <span className="admin-avatar admin-avatar-small">{user.name?.slice(0, 1)?.toUpperCase()}</span>
                  <span className="admin-list-main"><strong>{user.name}</strong><small>{user.email}</small></span>
                  <span className="admin-list-tail"><StatusPill status={user.status} /><small>{formatDate(user.createdAt)}</small></span>
                </div>
              ))}
            </div>
          ) : <EmptyState title="No registered customers" />}
        </section>
        <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Recent transactions</h2><p>Latest posted ledger entries</p></div></div>
          {dashboard.recentTransactions.length ? (
            <div className="admin-list">
              {dashboard.recentTransactions.map((transaction) => (
                <div className="admin-list-row" key={transaction.id}>
                  <span className={`admin-transaction-symbol ${transaction.direction === 'INCOMING' ? 'is-incoming' : 'is-outgoing'}`}>
                    {transaction.direction === 'INCOMING' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                  </span>
                  <span className="admin-list-main"><strong>{transaction.customer?.name || 'Unknown customer'}</strong><small>{transaction.type} · {transaction.id}</small></span>
                  <span className="admin-list-tail"><strong>{formatMoney(transaction.amount)}</strong><small>{formatDate(transaction.date)}</small></span>
                </div>
              ))}
            </div>
          ) : <EmptyState title="No transactions recorded" />}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
