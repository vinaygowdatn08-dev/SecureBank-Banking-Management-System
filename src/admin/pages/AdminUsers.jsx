import { useEffect, useState } from 'react';
import { Eye, LockKeyhole, UnlockKeyhole } from 'lucide-react';
import { adminService, formatDate, formatMoney, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { EmptyState, LoadingState, Modal, PageHeader, Pagination, SearchField, StatusPill, TableLoading } from '../components/AdminPrimitives';

const AdminUsers = () => {
  const { notify } = useAdmin();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      adminService.getUsers({ search, status, page, limit: 10, sortBy, sortOrder })
        .then((data) => { if (active) setResult(data); })
        .catch((error) => { if (active) notify('error', getAdminError(error, 'Customers could not be loaded.')); })
        .finally(() => { if (active) setLoading(false); });
    }, search ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [search, status, sortBy, sortOrder, page, notify]);

  const viewCustomer = async (id) => {
    setDetailLoading(true);
    setSelected({ loading: true });
    try {
      setSelected(await adminService.getUser(id));
    } catch (error) {
      setSelected(null);
      notify('error', getAdminError(error, 'Customer profile could not be loaded.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleStatus = async (user) => {
    const next = user.status === 'Blocked' ? 'Active' : 'Blocked';
    const verb = next === 'Blocked' ? 'block' : 'unblock';
    if (!window.confirm(`Are you sure you want to ${verb} ${user.name}?`)) return;
    try {
      await adminService.updateUserStatus(user.id, next);
      notify('success', `Customer ${verb}ed successfully.`);
      if (selected?.user?.id === user.id) {
        setSelected((value) => ({ ...value, user: { ...value.user, status: next } }));
      }
      setResult((value) => value && ({
        ...value,
        items: value.items.map((item) => item.id === user.id ? { ...item, status: next } : item)
      }));
    } catch (error) {
      notify('error', getAdminError(error, `Could not ${verb} customer.`));
    }
  };

  return (
    <div className="admin-page">
      <PageHeader eyebrow="CUSTOMER OPERATIONS" title="Customers" description="Review customer profiles, account relationships and activity. Blocked customers cannot use customer banking endpoints." />
      <section className="admin-panel">
        <div className="admin-toolbar">
          <SearchField value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search name, email, phone or customer ID" />
          <select className="admin-select" aria-label="Filter by customer status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option><option value="Active">Active</option><option value="Blocked">Blocked</option>
          </select>
          <select className="admin-select" aria-label="Sort customers by" value={sortBy} onChange={(event) => { setSortBy(event.target.value); setPage(1); }}>
            <option value="createdAt">Registration date</option><option value="name">Name</option><option value="email">Email</option>
          </select>
          <select className="admin-select" aria-label="Sort order" value={sortOrder} onChange={(event) => { setSortOrder(event.target.value); setPage(1); }}>
            <option value="desc">Newest first / Z–A</option><option value="asc">Oldest first / A–Z</option>
          </select>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Customer</th><th>Customer ID</th><th>Phone</th><th>Status</th><th>Registered</th><th className="admin-align-right">Actions</th></tr></thead>
            <tbody>
              {loading ? <TableLoading columns={6} /> : result?.items?.length ? result.items.map((user) => (
                <tr key={user.id}>
                  <td><div className="admin-person"><span className="admin-avatar admin-avatar-small">{user.name?.slice(0, 1)?.toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.email}</small></span></div></td>
                  <td className="admin-mono">{user.customerId}</td><td>{user.phone}</td><td><StatusPill status={user.status} /></td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td><div className="admin-row-actions">
                    <button className="admin-icon-button" onClick={() => viewCustomer(user.id)} title="View customer" aria-label={`View ${user.name}`}><Eye size={17} /></button>
                    <button className={`admin-icon-button ${user.status === 'Blocked' ? 'admin-action-positive' : 'admin-action-danger'}`} onClick={() => toggleStatus(user)} title={user.status === 'Blocked' ? 'Unblock customer' : 'Block customer'} aria-label={`${user.status === 'Blocked' ? 'Unblock' : 'Block'} ${user.name}`}>
                      {user.status === 'Blocked' ? <UnlockKeyhole size={17} /> : <LockKeyhole size={17} />}
                    </button>
                  </div></td>
                </tr>
              )) : <tr><td colSpan="6"><EmptyState title="No matching customers" /></td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination pagination={result?.pagination} onPageChange={setPage} />
      </section>

      {selected && !selected.loading && (
        <Modal title="Customer profile" onClose={() => setSelected(null)}>
          {detailLoading ? <LoadingState /> : (
            <div className="admin-detail-content">
              <div className="admin-detail-profile">
                <span className="admin-avatar">{selected.user.name?.slice(0, 1)?.toUpperCase()}</span>
                <div><h3>{selected.user.name}</h3><p>{selected.user.email} · {selected.user.phone}</p><StatusPill status={selected.user.status} /></div>
              </div>
              <div className="admin-detail-grid">
                <div><small>Customer ID</small><strong>{selected.user.customerId}</strong></div>
                <div><small>Registered</small><strong>{formatDate(selected.user.createdAt)}</strong></div>
              </div>
              <h3 className="admin-section-label">Bank accounts ({selected.accounts.length})</h3>
              {selected.accounts.length ? selected.accounts.map((account) => (
                <div className="admin-detail-row" key={account.id}>
                  <span><strong>{account.accountType}</strong><small className="admin-mono">{account.accountNumber}</small></span>
                  <span><StatusPill status={account.status} /><strong>{formatMoney(account.balance)}</strong></span>
                </div>
              )) : <p className="admin-muted">No bank accounts.</p>}
              <h3 className="admin-section-label">Recent ledger activity ({selected.transactions.length})</h3>
              {selected.transactions.length ? selected.transactions.map((transaction) => (
                <div className="admin-detail-row" key={transaction.id}>
                  <span><strong>{transaction.type} · {transaction.id}</strong><small>{transaction.description} · {formatDate(transaction.date)}</small></span>
                  <span><StatusPill status={transaction.status} /><strong>{formatMoney(transaction.amount)}</strong></span>
                </div>
              )) : <p className="admin-muted">No transaction history.</p>}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default AdminUsers;
