import { useEffect, useState } from 'react';
import { Eye, LockKeyhole, UnlockKeyhole } from 'lucide-react';
import { adminService, formatDate, formatMoney, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, LoadingState, Modal, PageHeader, Pagination, SearchField, StatusPill, TableLoading } from '../components/AdminPrimitives';

const AdminAccounts = () => {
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
      adminService.getAccounts({ search, status, page, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' })
        .then((data) => { if (active) setResult(data); })
        .catch((error) => { if (active) notify('error', getAdminError(error, 'Accounts could not be loaded.')); })
        .finally(() => { if (active) setLoading(false); });
    }, search ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [search, status, page, notify]);

  const viewAccount = async (id) => {
    setSelected({ loading: true });
    try {
      setSelected(await adminService.getAccount(id));
    } catch (error) {
      setSelected(null);
      notify('error', getAdminError(error, 'Account details could not be loaded.'));
    }
  };

  const toggleStatus = async (account) => {
    const next = account.status === 'Frozen' ? 'Active' : 'Frozen';
    const action = next === 'Frozen' ? 'freeze' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${action} account ${account.accountNumber}?`)) return;
    try {
      await adminService.updateAccountStatus(account.id, next);
      notify('success', `Account ${action === 'freeze' ? 'frozen' : 'reactivated'} successfully.`);
      setResult((value) => value && ({
        ...value,
        items: value.items.map((item) => item.id === account.id ? { ...item, status: next } : item)
      }));
      if (selected?.account?.id === account.id) {
        setSelected((value) => ({ ...value, account: { ...value.account, status: next } }));
      }
    } catch (error) {
      notify('error', getAdminError(error, `Could not ${action} account.`));
    }
  };

  return (
    <div className="admin-page">
      <PageHeader eyebrow="ACCOUNT OPERATIONS" title="Bank accounts" description="Review account ownership and status. Freezing an account prevents customer transactions; balances are read-only." />
      <section className="admin-panel">
        <div className="admin-toolbar">
          <SearchField value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search account number or customer" />
          <select className="admin-select" aria-label="Filter by account status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option><option value="Active">Active</option><option value="Frozen">Frozen</option>
          </select>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Account</th><th>Customer</th><th>Type</th><th>Balance</th><th>Status</th><th>Opened</th><th className="admin-align-right">Actions</th></tr></thead>
            <tbody>
              {loading ? <TableLoading columns={7} /> : result?.items?.length ? result.items.map((account) => (
                <tr key={account.id}>
                  <td className="admin-mono">{account.accountNumber}</td>
                  <td><div className="admin-person"><span className="admin-avatar admin-avatar-small">{account.customer?.name?.slice(0, 1)?.toUpperCase() || '?'}</span><span><strong>{account.customer?.name || 'Unknown customer'}</strong><small>{account.customer?.email || '—'}</small></span></div></td>
                  <td>{account.accountType}</td><td className="admin-money">{formatMoney(account.balance)}</td><td><StatusPill status={account.status} /></td>
                  <td>{formatDate(account.createdAt)}</td>
                  <td><div className="admin-row-actions">
                    <button className="admin-icon-button" onClick={() => viewAccount(account.id)} title="View account" aria-label={`View account ${account.accountNumber}`}><Eye size={17} /></button>
                    <button className={`admin-icon-button ${account.status === 'Frozen' ? 'admin-action-positive' : 'admin-action-danger'}`} onClick={() => toggleStatus(account)} title={account.status === 'Frozen' ? 'Reactivate account' : 'Freeze account'} aria-label={`${account.status === 'Frozen' ? 'Reactivate' : 'Freeze'} account ${account.accountNumber}`}>
                      {account.status === 'Frozen' ? <UnlockKeyhole size={17} /> : <LockKeyhole size={17} />}
                    </button>
                  </div></td>
                </tr>
              )) : <tr><td colSpan="7"><EmptyState title="No matching accounts" /></td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination pagination={result?.pagination} onPageChange={setPage} />
      </section>

      {selected && (
        <Modal title="Bank account details" onClose={() => setSelected(null)}>
          {selected.loading ? <LoadingState /> : (
            <div className="admin-detail-content">
              <div className="admin-detail-profile">
                <span className="admin-account-detail-icon"><LockKeyhole size={21} /></span>
                <div><h3>{selected.account.accountType}</h3><p className="admin-mono">{selected.account.accountNumber}</p><StatusPill status={selected.account.status} /></div>
                <strong className="admin-detail-balance">{formatMoney(selected.account.balance)}</strong>
              </div>
              <h3 className="admin-section-label">Account holder</h3>
              <div className="admin-detail-grid">
                <div><small>Name</small><strong>{selected.account.customer?.name}</strong></div>
                <div><small>Email</small><strong>{selected.account.customer?.email}</strong></div>
                <div><small>Phone</small><strong>{selected.account.customer?.phone}</strong></div>
                <div><small>Opened</small><strong>{formatDate(selected.account.createdAt)}</strong></div>
              </div>
              <h3 className="admin-section-label">Associated transactions ({selected.transactions.length})</h3>
              {selected.transactions.length ? selected.transactions.map((transaction) => (
                <div className="admin-detail-row" key={transaction.id}>
                  <span><strong>{transaction.type} · {transaction.id}</strong><small>{transaction.description} · {formatDate(transaction.date)}</small></span>
                  <span><StatusPill status={transaction.status} /><strong>{formatMoney(transaction.amount)}</strong></span>
                </div>
              )) : <EmptyState title="No account activity" />}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default AdminAccounts;
