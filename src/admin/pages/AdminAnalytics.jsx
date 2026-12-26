import { useEffect, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { adminService, formatMoney, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, LoadingState, PageHeader } from '../components/AdminPrimitives';

const colors = ['#286bd6', '#22a06b', '#f0a22e', '#8265d8', '#e25a68'];
const periodLabel = { daily: 'day', weekly: 'week', monthly: 'month' };

const AdminAnalytics = () => {
  const { notify } = useAdmin();
  const [period, setPeriod] = useState('daily');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminService.getAnalytics(period)
      .then((response) => { if (active) setData(response); })
      .catch((error) => { if (active) notify('error', getAdminError(error, 'Analytics could not be loaded.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period, notify]);

  const summary = data?.transactions?.reduce((result, row) => ({
    count: result.count + row.count,
    successful: result.successful + row.successful,
    failed: result.failed + row.failed,
    volume: result.volume + row.volume
  }), { count: 0, successful: 0, failed: 0, volume: 0 });

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="DATA & INSIGHTS"
        title="Analytics"
        description="Operational trends calculated from persisted customer, account and transaction records."
        actions={<select className="admin-select" value={period} onChange={(event) => { setLoading(true); setPeriod(event.target.value); }} aria-label="Analytics period"><option value="daily">Daily · 30 days</option><option value="weekly">Weekly · 12 weeks</option><option value="monthly">Monthly · 12 months</option></select>}
      />
      {loading ? <LoadingState label="Calculating analytics..." /> : data ? (
        <>
          <div className="admin-stat-grid admin-stat-grid-compact">
            <article className="admin-stat-card"><div className="admin-stat-label">Ledger entries</div><strong className="admin-stat-value">{summary.count.toLocaleString()}</strong></article>
            <article className="admin-stat-card"><div className="admin-stat-label">Successful</div><strong className="admin-stat-value admin-text-green">{summary.successful.toLocaleString()}</strong></article>
            <article className="admin-stat-card"><div className="admin-stat-label">Unsuccessful</div><strong className="admin-stat-value admin-text-rose">{summary.failed.toLocaleString()}</strong></article>
            <article className="admin-stat-card"><div className="admin-stat-label">Recorded volume</div><strong className="admin-stat-value">{formatMoney(summary.volume)}</strong></article>
          </div>
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Transaction volume and count</h2><p>Successful activity by {periodLabel[period]}</p></div></div>
            {data.transactions.length ? (
              <div className="admin-chart admin-chart-tall">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.transactions}>
                    <defs><linearGradient id="analyticsVolume" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#286bd6" stopOpacity={0.2} /><stop offset="100%" stopColor="#286bd6" stopOpacity={0.01} /></linearGradient></defs>
                    <CartesianGrid stroke="#eef1f6" vertical={false} /><XAxis dataKey="period" tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis yAxisId="money" tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} />
                    <YAxis yAxisId="entries" orientation="right" tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value, name) => [name === 'volume' ? formatMoney(value) : value, name === 'volume' ? 'Volume' : 'Ledger entries']} />
                    <Area yAxisId="money" type="monotone" dataKey="volume" stroke="#286bd6" strokeWidth={2.5} fill="url(#analyticsVolume)" />
                    <Line yAxisId="entries" type="monotone" dataKey="count" stroke="#21a275" strokeWidth={2} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState title="No transaction activity" />}
          </section>
          <div className="admin-dashboard-grid">
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>Customer registrations</h2><p>New accounts by {periodLabel[period]}</p></div></div>
              {data.registrations.length ? (
                <div className="admin-chart admin-chart-medium">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.registrations}><CartesianGrid stroke="#eef1f6" vertical={false} /><XAxis dataKey="period" tick={{ fill: '#8a94a6', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={22} /><YAxis allowDecimals={false} tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="count" name="New customers" fill="#286bd6" radius={[6, 6, 0, 0]} /></BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <EmptyState title="No customer registrations" />}
            </section>
            <section className="admin-panel">
              <div className="admin-panel-heading"><div><h2>Transaction type distribution</h2><p>Ledger records for selected period</p></div></div>
              {data.transactionTypes.length ? (
                <div className="admin-chart admin-chart-medium admin-pie-wrap">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart><Pie data={data.transactionTypes} dataKey="count" nameKey="type" innerRadius={66} outerRadius={100} paddingAngle={3}>
                      {data.transactionTypes.map((row, index) => <Cell key={row.type} fill={colors[index % colors.length]} />)}
                    </Pie><Tooltip /></PieChart>
                  </ResponsiveContainer>
                  <div className="admin-chart-legend">{data.transactionTypes.map((row, index) => <span key={row.type}><i style={{ background: colors[index % colors.length] }} />{row.type}<b>{row.count}</b></span>)}</div>
                </div>
              ) : <EmptyState title="No transaction data" />}
            </section>
          </div>
        </>
      ) : <EmptyState title="Analytics unavailable" description="The analytics service did not return data." />}
    </div>
  );
};

export default AdminAnalytics;
