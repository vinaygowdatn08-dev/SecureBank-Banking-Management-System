import { useEffect } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { useAdmin } from '../context/useAdmin';

const AdminNotice = () => {
  const { notice, clearNotice } = useAdmin();

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(clearNotice, 4500);
    return () => clearTimeout(timer);
  }, [notice, clearNotice]);

  if (!notice) return null;
  const Icon = notice.type === 'error' ? CircleAlert : CheckCircle2;

  return (
    <div className={`admin-toast admin-toast-${notice.type}`} role="status">
      <Icon size={19} />
      <span>{notice.message}</span>
      <button type="button" onClick={clearNotice} aria-label="Dismiss notification"><X size={16} /></button>
    </div>
  );
};

export default AdminNotice;
