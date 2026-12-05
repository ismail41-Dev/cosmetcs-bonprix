import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { api } from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatDzd } from '../i18n/translations.js';

export default function AccountPage() {
  const { user, saveAuth, logout, lang, notify } = useStore();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [orders, setOrders] = useState([]);
  const [wilayas, setWilayas] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    wilayaCode: '16',
    commune: '',
    address: '',
  });

  useEffect(() => {
    api.getWilayas().then((res) => setWilayas(res.wilayas || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      api.getMyOrders().then((res) => setOrders(res.orders || [])).catch(() => {});
    }
  }, [user]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      const res =
        mode === 'login'
          ? await api.login({ email: form.email, password: form.password })
          : await api.register(form);
      saveAuth(res.token, res.user);
      notify(`Bienvenue, ${res.user.full_name} !`);
      if (res.user.role === 'admin') navigate('/admin');
    } catch (err) {
      setError(err.message);
    }
  }

  if (user) {
    return (
      <main className="container section" style={{ maxWidth: 880 }}>
        <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <User size={28} color="var(--cedar)" />
            <div>
              <h1 className="serif" style={{ fontSize: '1.8rem' }}>{user.full_name}</h1>
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                {user.email} • {user.phone} • Rôle: {user.role}
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
            <LogOut size={15} /> Déconnexion
          </button>
        </div>

        <div className="panel">
          <h2 className="serif" style={{ fontSize: '1.6rem', marginBottom: 14 }}>Mes Commandes</h2>
          {orders.length === 0 ? (
            <p style={{ color: 'var(--muted)' }}>Aucune commande passée avec ce compte pour le moment.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>N° Commande</th>
                    <th>Wilaya</th>
                    <th>Total</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td><strong>{o.order_number}</strong></td>
                      <td>{o.wilaya_name_fr} ({o.commune})</td>
                      <td>{formatDzd(o.total_dzd, lang)}</td>
                      <td><span className={`status-badge status-${o.status}`}>{o.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="container section" style={{ maxWidth: 520 }}>
      <div className="panel">
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setMode('login')}
          >
            Connexion
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setMode('register')}
          >
            Créer un compte
          </button>
        </div>

        {error && (
          <div style={{ padding: 10, borderRadius: 8, background: '#fee2e2', color: '#991b1b', marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          {mode === 'register' && (
            <>
              <div className="field">
                <label>Nom complet</label>
                <input
                  className="text-input"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Téléphone (05/06/07...)</label>
                <input
                  className="text-input"
                  required
                  placeholder="0550123456"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Wilaya</label>
                <select
                  className="select-input"
                  value={form.wilayaCode}
                  onChange={(e) => setForm({ ...form, wilayaCode: e.target.value })}
                >
                  {wilayas.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {w.name_fr}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="field">
            <label>Email</label>
            <input
              type="email"
              className="text-input"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Mot de passe</label>
            <input
              type="password"
              className="text-input"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary">
            {mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>

        <p style={{ marginTop: 16, fontSize: '0.82rem', color: 'var(--muted)' }}>
          Compte démo client : <code>amina@example.dz</code> / <code>Client123!</code>
        </p>
      </div>
    </main>
  );
}
