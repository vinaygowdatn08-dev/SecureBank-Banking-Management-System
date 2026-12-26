import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts';
import { adminService, formatMoney, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, LoadingState, PageHeader } from '../components/AdminPrimitives';

const AdminReports = () => {
  const { notify } = useAdmin();
  const [period, setPeriod] = useState('monthly');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    adminService.getReports(period)
      .then((data) => { if (active) setReport(data); })
      .catch((error) => { if (active) notify('error', getAdminError(error, 'Reports could not be generated.')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [period, notify]);

  const exportReport = async () => {
    setExporting(true);
    try {
      const end = new Date();
      let start;
      if (period === 'daily') {
        start = new Date(end);
        start.setUTCDate(start.getUTCDate() - 29);
      } else if (period === 'weekly') {
        start = new Date(end);
        start.setUTCDate(start.getUTCDate() - 83);
      } else {
        start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 11, 1));
      }
      const dateString = (date) => date.toISOString().slice(0, 10);
      await adminService.exportTransactions({ startDate: dateString(start), endDate: dateString(end) });
      notify('success', 'CSV report downloaded.');
    } catch (error) {
      notify('error', getAdminError(error, 'Report could not be exported.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="REPORTING CENTER"
        title="Reports"
        description="Review real transaction and registration trends, then export a filterable CSV ledger."
        actions={<select className="admin-select" value={period} onChange={(event) => { setLoading(true); setPeriod(event.target.value); }} aria-label="Report period"><option value="daily">Daily · 30 days</option><option value="weekly">Weekly · 12 weeks</option><option value="monthly">Monthly · 12 months</option></select>}
      />
      <section className="admin-panel admin-report-banner">
        <div className="admin-report-icon"><FileSpreadsheet size={22} /></div>
        <div><h2>Transaction ledger export</h2><p>Download transaction records for the selected reporting window. Sensitive authentication fields are excluded.</p></div>
        <button className="admin-button admin-button-primary" onClick={exportReport} disabled={exporting || loading}>
          <Download size={17} />{exporting ? 'Preparing…' : 'Download CSV'}
        </button>
      </section>
      {loading ? <LoadingState label="Preparing report data..." /> : report ? (
        <>
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Transaction report</h2><p>Successful volume and ledger entry count by period</p></div><span className="admin-report-period">{period.toUpperCase()}</span></div>
            {report.transactions.length ? (
              <div className="admin-chart admin-chart-tall">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={report.transactions}><defs><linearGradient id="reportVolume" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#286bd6" stopOpacity={0.2} /><stop offset="100%" stopColor="#286bd6" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid stroke="#eef1f6" vertical={false} /><XAxis dataKey="period" tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} /><YAxis tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} /><Tooltip formatter={(value) => [formatMoney(value), 'Volume']} /><Area type="monotone" dataKey="volume" stroke="#286bd6" strokeWidth={2.5} fill="url(#reportVolume)" /></AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState title="No transactions in this period" />}
          </section>
          <section className="admin-panel">
            <div className="admin-panel-heading"><div><h2>Customer growth report</h2><p>New customer registrations by period</p></div></div>
            {report.registrations.length ? (
              <div className="admin-chart admin-chart-medium">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.registrations}><CartesianGrid stroke="#eef1f6" vertical={false} /><XAxis dataKey="period" tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} /><YAxis allowDecimals={false} tick={{ fill: '#8a94a6', fontSize: 11 }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="count" name="New customers" fill="#22a06b" radius={[6, 6, 0, 0]} /></BarChart>
                </ResponsiveContainer>
              </div>
            ) : <EmptyState title="No new registrations in this period" />}
          </section>
        </>
      ) : <EmptyState title="Report unavailable" />}
    </div>
  );
};

export default AdminReports;
