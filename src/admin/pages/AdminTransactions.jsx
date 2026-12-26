import { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { adminService, formatDate, formatMoney, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, LoadingState, Modal, PageHeader, Pagination, SearchField, StatusPill, TableLoading } from '../components/AdminPrimitives';

const AdminTransactions = () => {
  const { notify } = useAdmin();
  const [filters, setFilters] = useState({ search: '', type: '', status: '', startDate: '', endDate: '' });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      adminService.getTransactions({ ...filters, page, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' })
        .then((data) => { if (active) setResult(data); })
        .catch((error) => { if (active) notify('error', getAdminError(error, 'Transactions could not be loaded.')); })
        .finally(() => { if (active) setLoading(false); });
    }, filters.search ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [filters, page, notify]);

  const updateFilter = (key, value) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const viewTransaction = async (id) => {
    setSelected({ loading: true });
    try {
      setSelected({ transaction: await adminService.getTransaction(id) });
    } catch (error) {
      setSelected(null);
      notify('error', getAdminError(error, 'Transaction details could not be loaded.'));
    }
  };

  const exportCsv = async () => {
    try {
      await adminService.exportTransactions(filters);
      notify('success', 'Transaction report downloaded.');
    } catch (error) {
      notify('error', getAdminError(error, 'Transaction report could not be exported.'));
    }
  };

  return (
    <div className="admin-page">
      <PageHeader
        eyebrow="LEDGER MONITORING"
        title="Transactions"
        description="Read-only monitoring of deposits, withdrawals and both sides of transfers."
        actions={<button className="admin-button admin-button-secondary" onClick={exportCsv}><Download size={17} /> Export CSV</button>}
      />
      <section className="admin-panel">
        <div className="admin-toolbar admin-transaction-filters">
          <SearchField value={filters.search} onChange={(value) => updateFilter('search', value)} placeholder="Transaction ID, customer or account" />
          <select className="admin-select" aria-label="Filter transaction type" value={filters.type} onChange={(event) => updateFilter('type', event.target.value)}>
            <option value="">All types</option><option value="DEPOSIT">Deposit</option><option value="WITHDRAWAL">Withdrawal</option><option value="TRANSFER">Transfer</option>
          </select>
          <select className="admin-select" aria-label="Filter transaction status" value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="">All statuses</option><option value="SUCCESS">Successful</option><option value="FAILED">Failed</option>
          </select>
          <input className="admin-date-input" type="date" aria-label="Start date" value={filters.startDate} onChange={(event) => updateFilter('startDate', event.target.value)} />
          <input className="admin-date-input" type="date" aria-label="End date" value={filters.endDate} onChange={(event) => updateFilter('endDate', event.target.value)} />
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Transaction</th><th>Customer</th><th>Type</th><th>Amount</th><th>Account / counterparty</th><th>Status</th><th>Date</th><th className="admin-align-right">Details</th></tr></thead>
            <tbody>
              {loading ? <TableLoading columns={8} /> : result?.items?.length ? result.items.map((transaction) => (
                <tr key={transaction.id}>
                  <td><strong className="admin-mono">{transaction.id}</strong><small className="admin-table-sub">{transaction.direction}</small></td>
                  <td><strong>{transaction.customer?.name || 'Unknown'}</strong><small className="admin-table-sub">{transaction.customer?.email || '—'}</small></td>
                  <td><span className="admin-type-tag">{transaction.type}</span></td>
                  <td className="admin-money">{formatMoney(transaction.amount)}</td>
                  <td className="admin-mono">{transaction.accountNumber}<small className="admin-table-sub">{transaction.counterpartyAccountNumber || '—'}</small></td>
                  <td><StatusPill status={transaction.status} /></td><td>{formatDate(transaction.date)}</td>
                  <td><button className="admin-icon-button" onClick={() => viewTransaction(transaction.id)} title="Transaction details" aria-label={`View transaction ${transaction.id}`}><Eye size={17} /></button></td>
                </tr>
              )) : <tr><td colSpan="8"><EmptyState title="No matching transactions" description="Try widening the date range or clearing a filter." /></td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination pagination={result?.pagination} onPageChange={setPage} />
      </section>

      {selected && (
        <Modal title="Transaction details" onClose={() => setSelected(null)}>
          {selected.loading ? <LoadingState /> : (
            <div className="admin-detail-content">
              <div className="admin-detail-profile">
                <span className="admin-account-detail-icon"><Eye size={21} /></span>
                <div><h3>{selected.transaction.type}</h3><p className="admin-mono">{selected.transaction.id}</p><StatusPill status={selected.transaction.status} /></div>
                <strong className="admin-detail-balance">{formatMoney(selected.transaction.amount)}</strong>
              </div>
              <div className="admin-detail-grid">
                <div><small>Customer</small><strong>{selected.transaction.customer?.name || '—'}</strong></div>
                <div><small>Customer email</small><strong>{selected.transaction.customer?.email || '—'}</strong></div>
                <div><small>Direction</small><strong>{selected.transaction.direction}</strong></div>
                <div><small>Date</small><strong>{formatDate(selected.transaction.date)}</strong></div>
                <div><small>Account</small><strong className="admin-mono">{selected.transaction.accountNumber}</strong></div>
                <div><small>Counterparty</small><strong>{selected.transaction.counterpartyName || '—'} {selected.transaction.counterpartyAccountNumber ? `(${selected.transaction.counterpartyAccountNumber})` : ''}</strong></div>
                <div className="admin-detail-full"><small>Description</small><strong>{selected.transaction.description}</strong></div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default AdminTransactions;
