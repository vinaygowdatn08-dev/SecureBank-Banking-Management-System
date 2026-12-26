import { useEffect, useState } from 'react';
import { bankingService } from '../services/bankingService';
import NotificationToast from '../components/NotificationToast';
import LoadingSpinner from '../components/LoadingSpinner';
import { Plus, Trash2, Save, X } from 'lucide-react';

const Beneficiaries = () => {
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [accountNumber, setAccountNumber] = useState('');
  const [nickname, setNickname] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingNickname, setEditingNickname] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);

  const loadBeneficiaries = async () => {
    try {
      const result = await bankingService.getBeneficiaries();
      setBeneficiaries(result.data);
    } catch (error) {
      setNotification({ type: 'error', message: error.message || 'Unable to load beneficiaries.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBeneficiaries(); }, []);

  const addBeneficiary = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await bankingService.addBeneficiary({ accountNumber, nickname });
      setBeneficiaries((items) => [result.data, ...items]);
      setAccountNumber('');
      setNickname('');
      setNotification({ type: 'success', message: 'Beneficiary added.' });
    } catch (error) {
      setNotification({ type: 'error', message: error.message || 'Unable to add beneficiary.' });
    } finally {
      setSaving(false);
    }
  };

  const saveNickname = async (id) => {
    try {
      const result = await bankingService.updateBeneficiary(id, { nickname: editingNickname });
      setBeneficiaries((items) => items.map((item) => item._id === id ? result.data : item));
      setEditingId(null);
      setNotification({ type: 'success', message: 'Beneficiary updated.' });
    } catch (error) {
      setNotification({ type: 'error', message: error.message || 'Unable to update beneficiary.' });
    }
  };

  const removeBeneficiary = async (id) => {
    try {
      await bankingService.deleteBeneficiary(id);
      setBeneficiaries((items) => items.filter((item) => item._id !== id));
      setNotification({ type: 'success', message: 'Beneficiary removed.' });
    } catch (error) {
      setNotification({ type: 'error', message: error.message || 'Unable to remove beneficiary.' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {notification && (
        <NotificationToast type={notification.type} message={notification.message} onClose={() => setNotification(null)} />
      )}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Beneficiaries</h1>
        <p className="text-gray-600">Manage SecureBank accounts you may want to transfer to.</p>
      </div>
      <form onSubmit={addBeneficiary} className="card space-y-4">
        <h2 className="text-xl font-semibold text-gray-900">Add Beneficiary</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="beneficiaryAccountNumber">Account Number</label>
            <input id="beneficiaryAccountNumber" className="input-field" value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} required inputMode="numeric" pattern="[0-9]{12}" maxLength="12" />
          </div>
          <div>
            <label className="label" htmlFor="beneficiaryNickname">Nickname (optional)</label>
            <input id="beneficiaryNickname" className="input-field" value={nickname} onChange={(event) => setNickname(event.target.value)} maxLength="50" />
          </div>
        </div>
        <button className="btn-primary flex items-center gap-2" disabled={saving}>
          {saving ? <LoadingSpinner size="sm" /> : <Plus size={18} />} Add Beneficiary
        </button>
      </form>
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Saved Beneficiaries</h2>
        {loading ? <LoadingSpinner size="md" text="Loading beneficiaries..." /> : beneficiaries.length === 0 ? (
          <p className="text-gray-500 py-6 text-center">No beneficiaries saved yet.</p>
        ) : (
          <div className="divide-y">
            {beneficiaries.map((beneficiary) => (
              <div key={beneficiary._id} className="py-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                <div>
                  <p className="font-semibold text-gray-900">{beneficiary.nickname || beneficiary.name}</p>
                  <p className="text-sm text-gray-600">{beneficiary.name} · {beneficiary.accountNumber}</p>
                </div>
                {editingId === beneficiary._id ? (
                  <div className="flex gap-2">
                    <input aria-label="Beneficiary nickname" className="input-field" value={editingNickname} onChange={(event) => setEditingNickname(event.target.value)} maxLength="50" />
                    <button className="btn-primary" type="button" onClick={() => saveNickname(beneficiary._id)} aria-label="Save nickname"><Save size={18} /></button>
                    <button className="btn-secondary" type="button" onClick={() => setEditingId(null)} aria-label="Cancel edit"><X size={18} /></button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button className="btn-secondary" type="button" onClick={() => { setEditingId(beneficiary._id); setEditingNickname(beneficiary.nickname || ''); }}>Edit Nickname</button>
                    <button className="btn-secondary text-red-600" type="button" onClick={() => removeBeneficiary(beneficiary._id)} aria-label={`Remove ${beneficiary.name}`}><Trash2 size={18} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Beneficiaries;
