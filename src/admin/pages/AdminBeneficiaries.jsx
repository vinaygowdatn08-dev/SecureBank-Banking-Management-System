import { useEffect, useState } from 'react';
import { Eye, UserRound } from 'lucide-react';
import { adminService, formatDate, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, LoadingState, Modal, PageHeader, Pagination, SearchField, StatusPill, TableLoading } from '../components/AdminPrimitives';

const AdminBeneficiaries = () => {
  const { notify } = useAdmin();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      adminService.api.get('/beneficiaries', {
        params: { search: search || undefined, status: status || undefined, page, limit: 10 }
      }).then(({ data }) => {
        if (active) setResult(data);
      }).catch((error) => {
        if (active) notify('error', getAdminError(error, 'Beneficiaries could not be loaded.'));
      }).finally(() => {
        if (active) setLoading(false);
      });
    }, search ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [search, status, page, notify]);

  const viewBeneficiary = async (id) => {
    setSelected({ loading: true });
    try {
      const { data } = await adminService.api.get(`/beneficiaries/${id}`);
      setSelected({ beneficiary: data.beneficiary });
    } catch (error) {
      setSelected(null);
      notify('error', getAdminError(error, 'Beneficiary details could not be loaded.'));
    }
  };

  return (
    <div className="admin-page">
      <PageHeader eyebrow="CUSTOMER RELATIONSHIPS" title="Beneficiaries" description="Review customer-saved payees and the live status of each linked SecureBank account." />
      <section className="admin-panel">
        <div className="admin-toolbar">
          <SearchField value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search customer, payee or account number" />
          <select className="admin-select" aria-label="Filter by beneficiary account status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option><option value="Active">Active accounts</option><option value="Inactive">Inactive accounts</option>
          </select>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Beneficiary</th><th>Account number</th><th>Bank</th><th>Customer who saved it</th><th>Linked account status</th><th>Added</th><th>Details</th></tr></thead>
            <tbody>
              {loading ? <TableLoading columns={7} /> : result?.items?.length ? result.items.map((beneficiary) => (
                <tr key={beneficiary.id}>
                  <td><strong>{beneficiary.nickname || beneficiary.name}</strong><small className="admin-table-sub">{beneficiary.nickname ? beneficiary.name : 'Payee name'}</small></td>
                  <td className="admin-mono">{beneficiary.accountNumber}</td>
                  <td>{beneficiary.bankName}</td>
                  <td><div className="admin-person"><span className="admin-avatar admin-avatar-small">{beneficiary.customer?.name?.slice(0, 1)?.toUpperCase() || '?'}</span><span><strong>{beneficiary.customer?.name || 'Unknown customer'}</strong><small>{beneficiary.customer?.email || '—'}</small></span></div></td>
                  <td><StatusPill status={beneficiary.status} /></td>
                  <td>{formatDate(beneficiary.createdAt)}</td>
                  <td><button className="admin-icon-button" onClick={() => viewBeneficiary(beneficiary.id)} title="View beneficiary details" aria-label="View beneficiary details"><Eye size={17} /></button></td>
                </tr>
              )) : <tr><td colSpan="7"><EmptyState title="No beneficiaries found" description="Saved beneficiaries matching these filters will appear here." /></td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination pagination={result?.pagination} onPageChange={setPage} />
      </section>

      {selected && (
        <Modal title="Beneficiary details" onClose={() => setSelected(null)}>
          {selected.loading ? <LoadingState /> : (
            <div className="admin-detail-content">
              <div className="admin-detail-profile">
                <span className="admin-account-detail-icon"><UserRound size={21} /></span>
                <div><h3>{selected.beneficiary.nickname || selected.beneficiary.name}</h3><p>{selected.beneficiary.bankName} · <span className="admin-mono">{selected.beneficiary.accountNumber}</span></p><StatusPill status={selected.beneficiary.status} /></div>
              </div>
              <div className="admin-detail-grid">
                <div><small>Payee name</small><strong>{selected.beneficiary.name}</strong></div>
                <div><small>Customer nickname</small><strong>{selected.beneficiary.nickname || 'Not set'}</strong></div>
                <div><small>Account holder</small><strong>{selected.beneficiary.accountHolder?.name || 'Not currently available'}</strong></div>
                <div><small>Account holder email</small><strong>{selected.beneficiary.accountHolder?.email || '—'}</strong></div>
                <div><small>Saved by</small><strong>{selected.beneficiary.customer?.name || 'Unknown customer'}</strong></div>
                <div><small>Customer email</small><strong>{selected.beneficiary.customer?.email || '—'}</strong></div>
                <div><small>Date added</small><strong>{formatDate(selected.beneficiary.createdAt)}</strong></div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default AdminBeneficiaries;
