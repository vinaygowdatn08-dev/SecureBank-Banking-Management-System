import { useEffect, useState } from 'react';
import { KeyRound, MonitorCheck, ShieldCheck, UserRound } from 'lucide-react';
import { adminService, formatDate, getAdminError } from '../services/adminService';
import { useAdmin } from '../context/useAdmin';
import { PageHeader } from '../components/AdminPrimitives';

const AdminSettings = () => {
  const { admin, setAdmin, changePassword, notify } = useAdmin();
  const [profile, setProfile] = useState({ name: admin?.name || '', email: admin?.email || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [sessions, setSessions] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    adminService.getSessions()
      .then((result) => { if (active) setSessions(result); })
      .catch((error) => { if (active) notify('error', getAdminError(error, 'Session information could not be loaded.')); });
    return () => { active = false; };
  }, [notify]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await adminService.updateProfile(profile);
      setAdmin(updated);
      notify('success', 'Administrator profile updated.');
    } catch (error) {
      notify('error', getAdminError(error, 'Profile update failed.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      notify('error', 'New password and confirmation do not match.');
      return;
    }
    if (!window.confirm('Changing your password revokes previous administrator sessions. Continue?')) return;
    setSavingPassword(true);
    try {
      await changePassword(passwords.currentPassword, passwords.newPassword);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notify('success', 'Password changed. Existing admin sessions have been revoked.');
    } catch (error) {
      notify('error', getAdminError(error, 'Password could not be changed.'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="admin-page">
      <PageHeader eyebrow="ACCOUNT & SECURITY" title="Admin settings" description="Manage administrator profile, password and active session information." />
      <div className="admin-settings-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading"><div className="admin-heading-icon"><UserRound size={19} /><span><h2>Administrator profile</h2><p>Update your contact details</p></span></div></div>
          <form className="admin-form admin-settings-form" onSubmit={saveProfile}>
            <label>Full name<input required minLength="2" maxLength="100" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
            <label>Administrator email<input type="email" required value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
            <button type="submit" className="admin-button admin-button-primary" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save profile'}</button>
          </form>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-heading"><div className="admin-heading-icon"><KeyRound size={19} /><span><h2>Change password</h2><p>Use at least 12 characters</p></span></div></div>
          <form className="admin-form admin-settings-form" onSubmit={savePassword}>
            <label>Current password<input type="password" autoComplete="current-password" required value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} /></label>
            <label>New password<input type="password" autoComplete="new-password" minLength="12" maxLength="72" required value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} /></label>
            <label>Confirm new password<input type="password" autoComplete="new-password" minLength="12" maxLength="72" required value={passwords.confirmPassword} onChange={(event) => setPasswords({ ...passwords, confirmPassword: event.target.value })} /></label>
            <button type="submit" className="admin-button admin-button-primary" disabled={savingPassword}>{savingPassword ? 'Updating…' : 'Update password'}</button>
          </form>
        </section>

        <section className="admin-panel admin-session-panel">
          <div className="admin-panel-heading"><div className="admin-heading-icon"><MonitorCheck size={19} /><span><h2>Session management</h2><p>JWT sessions are short-lived and revocable</p></span></div></div>
          {sessions?.sessions?.length ? sessions.sessions.map((session, index) => (
            <div className="admin-session-row" key={`${session.createdAt}-${index}`}>
              <span className="admin-session-icon"><ShieldCheck size={19} /></span>
              <span><strong>Current administrator session</strong><small>Signed in {formatDate(session.createdAt)}</small><small>Expires {formatDate(session.expiresAt)}</small></span>
              <span className="admin-session-current">CURRENT</span>
            </div>
          )) : <p className="admin-muted">Loading current session…</p>}
          <p className="admin-session-policy">{sessions?.revocationPolicy || 'Signing out revokes this administrator session.'}</p>
        </section>
      </div>
      <div className="admin-security-banner"><ShieldCheck size={18} /><span>Administrator account: <strong>{admin?.email}</strong> · Access level: administrator. Customer credentials are stored separately and never displayed here.</span></div>
    </div>
  );
};

export default AdminSettings;
