import { useState, useEffect } from 'react';
import { Shield, X, Plus, Trash2, Loader2, Phone } from 'lucide-react';
import api from '../services/authService';

export default function EmergencyContacts({ isOpen, onClose, user }) {
  const [contacts, setContacts] = useState([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch true state from user on load
  useEffect(() => {
    if (user?.emergencyContacts) {
      setContacts(user.emergencyContacts);
    } else {
      // In case user context is missing it, fetch from fresh /me
      api.get('/auth/me').then(res => {
        setContacts(res.data.user.emergencyContacts || []);
      }).catch(() => {});
    }
  }, [user, isOpen]);

  const saveContacts = async (newContacts) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.put('/auth/emergency-contacts', { contacts: newContacts });
      setContacts(res.data.emergencyContacts);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to sync contacts.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    if (contacts.length >= 5) {
      setError('Maximum 5 emergency contacts allowed.');
      return;
    }
    const updated = [...contacts, { name: name.trim(), phone: phone.trim() }];
    setName('');
    setPhone('');
    await saveContacts(updated);
  };

  const handleRemove = async (index) => {
    const updated = contacts.filter((_, i) => i !== index);
    await saveContacts(updated);
  };

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 animate-fade-in"
        onClick={onClose}
      />
      <div className="fixed top-0 right-0 h-full w-full max-w-sm bg-surface-800 border-l border-white/10 p-6 z-50 flex flex-col animate-slide-in-right shadow-2xl">
        <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-4">
          <h2 className="text-white font-bold text-lg flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-500" />
            Emergency Contacts
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-slate-400 text-sm mb-6">
          Add up to 5 trusted contacts. They will receive SMS alerts instantly when you press the SOS button or share ride details.
        </p>

        <form onSubmit={handleAdd} className="space-y-4 mb-8">
          {error && <div className="text-red-400 text-sm bg-red-500/10 p-2 rounded-lg">{error}</div>}
          
          <div>
            <label className="text-slate-300 text-sm mb-1 block">Name</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field py-2" 
              placeholder="e.g. John Doe"
            />
          </div>
          <div>
            <label className="text-slate-300 text-sm mb-1 block">Phone Number</label>
            <input 
              type="tel" 
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-field py-2" 
              placeholder="e.g. +1234567890"
            />
          </div>
          <button 
            type="submit" 
            disabled={loading || !name || !phone}
            className="w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Contact
          </button>
        </form>

        <div className="flex-1 overflow-y-auto">
          <h3 className="text-slate-300 font-medium mb-3">Saved Contacts ({contacts.length}/5)</h3>
          {contacts.length === 0 ? (
            <div className="text-center py-6">
              <Phone className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No contacts added yet.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {contacts.map((c, i) => (
                <li key={i} className="flex flex-col bg-white/5 border border-white/10 rounded-xl p-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-slate-200 font-medium">{c.name}</p>
                      <p className="text-slate-400 text-sm">{c.phone}</p>
                    </div>
                    <button 
                      onClick={() => handleRemove(i)}
                      disabled={loading}
                      className="text-slate-500 hover:text-red-400 transition-colors p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
