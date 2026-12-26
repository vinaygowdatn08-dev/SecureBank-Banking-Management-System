import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationToast from '../components/NotificationToast';
import LoadingSpinner from '../components/LoadingSpinner';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    accountType: 'Savings Account'
  });
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setNotification({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        accountType: form.accountType
      });
      navigate('/dashboard');
    } catch (error) {
      setNotification({ type: 'error', message: error.message || 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      {notification && (
        <NotificationToast
          type={notification.type}
          message={notification.message}
          onClose={() => setNotification(null)}
        />
      )}
      <div className="w-full max-w-lg card">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create your SecureBank account</h1>
        <p className="text-gray-600 mb-6">Educational simulation account. No real funds are handled.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="name">Full Name</label>
            <input id="name" className="input-field" name="name" value={form.name} onChange={handleChange} required minLength="2" maxLength="100" />
          </div>
          <div>
            <label className="label" htmlFor="email">Email Address</label>
            <input id="email" className="input-field" type="email" name="email" value={form.email} onChange={handleChange} required />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone Number</label>
            <input id="phone" className="input-field" type="tel" name="phone" value={form.phone} onChange={handleChange} required minLength="7" />
          </div>
          <div>
            <label className="label" htmlFor="accountType">Account Type</label>
            <select id="accountType" className="input-field" name="accountType" value={form.accountType} onChange={handleChange}>
              <option>Savings Account</option>
              <option>Current Account</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" className="input-field" type="password" name="password" value={form.password} onChange={handleChange} required minLength="8" maxLength="72" autoComplete="new-password" />
          </div>
          <div>
            <label className="label" htmlFor="confirmPassword">Confirm Password</label>
            <input id="confirmPassword" className="input-field" type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} required autoComplete="new-password" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full flex justify-center">
            {loading ? <LoadingSpinner size="sm" /> : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-sm text-gray-600 mt-5">
          Already registered? <Link className="text-primary-600 font-medium" to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
