import { useEffect, useState } from 'react';
import { Activity, ShieldAlert } from 'lucide-react';
import { adminService, formatDate, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, PageHeader, Pagination, SearchField, TableLoading } from '../components/AdminPrimitives';

const AdminAuditLogs = () => {
  const { notify } = useAdmin();
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      adminService.getAuditLogs({ action, page, limit: 15 })
        .then((data) => { if (active) setResult(data); })
        .catch((error) => { if (active) notify('error', getAdminError(error, 'Audit events could not be loaded.')); })
        .finally(() => { if (active) setLoading(false); });
    }, action ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [action, page, notify]);

  return (
    <div className="admin-page">
      <PageHeader eyebrow="SECURITY & GOVERNANCE" title="Audit logs" description="Immutable-in-purpose activity history for administrator access and sensitive operations." />
      <div className="admin-security-banner"><ShieldAlert size={18} /><span>Audit events include administrator sign-ins, profile changes, account actions and sensitive record views.</span></div>
      <section className="admin-panel">
        <div className="admin-toolbar"><SearchField value={action} onChange={(value) => { setAction(value); setPage(1); }} placeholder="Filter by action type" /></div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Activity</th><th>Administrator</th><th>Target</th><th>Metadata</th><th>IP address</th><th>Timestamp</th></tr></thead>
            <tbody>
              {loading ? <TableLoading columns={6} /> : result?.items?.length ? result.items.map((log) => (
                <tr key={log.id}>
                  <td><span className="admin-audit-action"><Activity size={15} />{log.action.replaceAll('_', ' ')}</span></td>
                  <td>{log.admin?.name || 'Unknown / failed sign-in'}<small className="admin-table-sub">{log.admin?.email || '—'}</small></td>
                  <td><span className="admin-type-tag">{log.targetType}</span><small className="admin-table-sub admin-mono">{log.targetId || '—'}</small></td>
                  <td>{Object.entries(log.metadata || {}).length ? Object.entries(log.metadata).map(([key, value]) => `${key}: ${value}`).join(' · ') : '—'}</td>
                  <td className="admin-mono">{log.ipAddress || '—'}</td><td>{formatDate(log.createdAt)}</td>
                </tr>
              )) : <tr><td colSpan="6"><EmptyState title="No audit events found" description="Administrator activity will be recorded here." /></td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination pagination={result?.pagination} onPageChange={setPage} />
      </section>
    </div>
  );
};

export default AdminAuditLogs;
