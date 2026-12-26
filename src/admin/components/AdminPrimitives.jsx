import { ChevronLeft, ChevronRight, LoaderCircle, Search } from 'lucide-react';

export const PageHeader = ({ eyebrow, title, description, actions }) => (
  <div className="admin-page-heading">
    <div>
      {eyebrow && <p className="admin-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p className="admin-page-description">{description}</p>}
    </div>
    {actions && <div className="admin-heading-actions">{actions}</div>}
  </div>
);

export const SearchField = ({ value, onChange, placeholder = 'Search records...' }) => (
  <label className="admin-search">
    <Search size={17} aria-hidden="true" />
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  </label>
);

export const StatusPill = ({ status }) => {
  const tone = String(status || '').toLowerCase();
  return <span className={`admin-status admin-status-${tone}`}>{status || 'Unknown'}</span>;
};

export const LoadingState = ({ label = 'Loading records...' }) => (
  <div className="admin-state"><LoaderCircle className="admin-spin" size={24} />{label}</div>
);

export const EmptyState = ({ title = 'Nothing here yet', description = 'Try adjusting your filters.' }) => (
  <div className="admin-empty">
    <div className="admin-empty-icon"><Search size={22} /></div>
    <h3>{title}</h3>
    <p>{description}</p>
  </div>
);

export const Pagination = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.totalPages < 2) return null;
  return (
    <div className="admin-pagination">
      <span>{pagination.total.toLocaleString()} records · Page {pagination.page} of {pagination.totalPages}</span>
      <div>
        <button
          type="button"
          className="admin-icon-button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          aria-label="Previous page"
        ><ChevronLeft size={18} /></button>
        <button
          type="button"
          className="admin-icon-button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          aria-label="Next page"
        ><ChevronRight size={18} /></button>
      </div>
    </div>
  );
};

export const Modal = ({ title, onClose, children }) => (
  <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}>
    <section className="admin-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="admin-modal-heading">
        <h2>{title}</h2>
        <button type="button" className="admin-icon-button" onClick={onClose} aria-label="Close dialog">×</button>
      </div>
      {children}
    </section>
  </div>
);

export const TableLoading = ({ columns = 5 }) => (
  <tr><td colSpan={columns}><LoadingState /></td></tr>
);
