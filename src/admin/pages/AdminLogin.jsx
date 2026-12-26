import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useAdmin } from '../context/useAdmin';
import { getAdminError } from '../services/adminService';

const AdminLogin = () => {
  const { login } = useAdmin();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (loginError) {
      setError(getAdminError(loginError, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <div className="admin-login-brand">
          <div className="admin-brand-mark"><ShieldCheck size={23} /></div>
          <div><strong>SecureBank</strong><span>ADMIN CONSOLE</span></div>
        </div>
        <div className="admin-login-intro">
          <span className="admin-login-icon"><LockKeyhole size={21} /></span>
          <p className="admin-eyebrow">RESTRICTED ACCESS</p>
          <h1>Administrator sign in</h1>
          <p>Sign in with your authorized SecureBank administrator account.</p>
        </div>
        <form className="admin-form" onSubmit={submit}>
          <label>Email address
            <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>Password
            <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <div className="admin-form-error" role="alert">{error}</div>}
          <button className="admin-button admin-button-primary admin-login-submit" type="submit" disabled={submitting}>
            {submitting ? 'Verifying…' : 'Sign in securely'}
          </button>
        </form>
        <div className="admin-login-security"><ShieldCheck size={16} /> Protected administrator session · 1 hour expiry</div>
        <Link className="admin-back-link" to="/login"><ArrowLeft size={15} /> Return to customer banking</Link>
      </section>
    </main>
  );
};

export default AdminLogin;
