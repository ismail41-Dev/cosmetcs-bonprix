import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Truck, Wallet, Tag } from 'lucide-react';
import { api } from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatDzd, pickLoc } from '../i18n/translations.js';

export default function CheckoutPage() {
  const { lang, t, cart, cartSubtotal, clearCart, user, notify } = useStore();
  const [wilayas, setWilayas] = useState([]);
  const [form, setForm] = useState({
    customerName: user?.full_name || '',
    customerPhone: user?.phone || '',
    customerEmail: user?.email || '',
    wilayaCode: user?.wilaya_code || '16',
    commune: user?.commune || '',
    address: user?.address || '',
    deliveryType: 'home',
    paymentMethod: 'cod',
    paymentReference: '',
    notes: '',
  });

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    api
      .getWilayas()
      .then((res) => setWilayas(res.wilayas || []))
      .catch(() => {});
  }, []);

  const selectedWilaya = wilayas.find((w) => w.code === form.wilayaCode) || {
    code: form.wilayaCode,
    name_fr: 'Alger',
    home_fee_dzd: 400,
    stopdesk_fee_dzd: 250,
    estimated_days: '24h-48h',
  };

  let shippingFee =
    form.deliveryType === 'stopdesk'
      ? Number(selectedWilaya.stopdesk_fee_dzd || 0)
      : Number(selectedWilaya.home_fee_dzd || 0);

  let discountDzd = 0;
  if (appliedPromo) {
    if (appliedPromo.discount_type === 'percent') {
      discountDzd = Math.round((cartSubtotal * appliedPromo.discount_value) / 100);
    } else if (appliedPromo.discount_type === 'fixed') {
      discountDzd = Math.min(cartSubtotal, appliedPromo.discount_value);
    } else if (appliedPromo.discount_type === 'free_shipping') {
      shippingFee = 0;
    }
  }

  const grandTotal = Math.max(0, cartSubtotal - discountDzd + shippingFee);

  async function handleApplyPromo() {
    if (!promoInput.trim()) return;
    try {
      const res = await api.validatePromo(promoInput.trim(), cartSubtotal);
      setAppliedPromo(res.promo);
      notify(`Code ${res.promo.code} appliqué !`);
    } catch (err) {
      setAppliedPromo(null);
      notify(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        promoCode: appliedPromo?.code || undefined,
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          shade: item.shade || null,
        })),
      };
      const res = await api.createOrder(payload);
      setConfirmedOrder(res.order);
      clearCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedOrder) {
    return (
      <main className="container section">
        <div className="panel" style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center', padding: 36 }}>
          <CheckCircle2 size={54} color="var(--success)" style={{ margin: '0 auto 14px' }} />
          <h1 className="serif" style={{ fontSize: '2.2rem', color: 'var(--cedar)' }}>
            {t.orderConfirmed}
          </h1>
          <p style={{ color: 'var(--muted)', marginTop: 8 }}>
            Merci pour votre confiance. Notre équipe confirmera votre colis par téléphone très rapidement.
          </p>

          <div
            className="panel"
            style={{ background: 'var(--bg)', marginTop: 22, textAlign: 'start', display: 'grid', gap: 10 }}
          >
            <div>
              <strong>{t.orderNumber} :</strong>{' '}
              <span style={{ color: 'var(--terracotta)', fontWeight: 700, fontSize: '1.1rem' }}>
                {confirmedOrder.orderNumber}
              </span>
            </div>
            <div>
              <strong>Wilaya :</strong> {confirmedOrder.wilayaName} ({confirmedOrder.estimatedDays})
            </div>
            <div>
              <strong>{t.total} :</strong> {formatDzd(confirmedOrder.totalDzd, lang)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 24 }}>
            <Link to={`/track?order=${confirmedOrder.orderNumber}`} className="btn btn-primary">
              {t.navTrack}
            </Link>
            <Link to="/" className="btn btn-outline">
              {t.navShop}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="container section">
        <div className="panel" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: 'var(--muted)', marginBottom: 16 }}>{t.emptyCart}</p>
          <Link to="/" className="btn btn-primary">
            {t.heroCta}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container section">
      <h1 className="serif" style={{ fontSize: '2.2rem', color: 'var(--cedar)', marginBottom: 20 }}>
        {t.checkoutTitle}
      </h1>

      <form className="checkout-layout" onSubmit={handleSubmit}>
        <div className="panel" style={{ display: 'grid', gap: 20 }}>
          <h2 className="serif" style={{ fontSize: '1.5rem' }}>
            {t.shippingDetails}
          </h2>

          {error && (
            <div
              style={{
                padding: 12,
                borderRadius: 8,
                background: '#fee2e2',
                color: '#991b1b',
                fontSize: '0.9rem',
              }}
            >
              {error}
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <label>{t.fullName} *</label>
              <input
                className="text-input"
                required
                placeholder="Ex: Amina Benali"
                value={form.customerName}
                onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              />
            </div>

            <div className="field">
              <label>{t.phone} *</label>
              <input
                className="text-input"
                required
                placeholder="0550 12 34 56"
                value={form.customerPhone}
                onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
              />
            </div>

            <div className="field">
              <label>{t.wilaya} *</label>
              <select
                className="select-input"
                value={form.wilayaCode}
                onChange={(e) => setForm({ ...form, wilayaCode: e.target.value })}
              >
                {wilayas.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} - {pickLoc(w, 'name', lang)} ({formatDzd(w.home_fee_dzd, lang)})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>{t.commune} *</label>
              <input
                className="text-input"
                required
                placeholder="Ex: Hydra, Bir El Djir..."
                value={form.commune}
                onChange={(e) => setForm({ ...form, commune: e.target.value })}
              />
            </div>

            <div className="field full">
              <label>{t.address} *</label>
              <input
                className="text-input"
                required
                placeholder="Cité, Rue, N° bâtiment ou agence Stop-Desk"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>

            <div className="field full">
              <label>{t.emailOptional}</label>
              <input
                type="email"
                className="text-input"
                placeholder="exemple@email.dz"
                value={form.customerEmail}
                onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 10 }}>
              <Truck size={15} style={{ display: 'inline', verticalAlign: '-2px' }} /> {t.deliveryMode} (
              {selectedWilaya.estimated_days})
            </label>
            <div className="radio-cards">
              <div
                className={`radio-card ${form.deliveryType === 'home' ? 'selected' : ''}`}
                onClick={() => setForm({ ...form, deliveryType: 'home' })}
              >
                <strong>{t.homeDelivery}</strong>
                <span style={{ color: 'var(--cedar)', fontWeight: 700 }}>
                  {formatDzd(selectedWilaya.home_fee_dzd, lang)}
                </span>
              </div>
              <div
                className={`radio-card ${form.deliveryType === 'stopdesk' ? 'selected' : ''}`}
                onClick={() => setForm({ ...form, deliveryType: 'stopdesk' })}
              >
                <strong>{t.stopdeskDelivery}</strong>
                <span style={{ color: 'var(--cedar)', fontWeight: 700 }}>
                  {formatDzd(selectedWilaya.stopdesk_fee_dzd, lang)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 10 }}>
              <Wallet size={15} style={{ display: 'inline', verticalAlign: '-2px' }} /> {t.paymentMethod}
            </label>
            <div className="radio-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
              {[
                { id: 'cod', title: t.codLabel, desc: t.codDesc },
                { id: 'baridimob', title: t.baridiLabel, desc: t.baridiDesc },
                { id: 'cib', title: t.cibLabel, desc: t.cibDesc },
              ].map((pm) => (
                <div
                  key={pm.id}
                  className={`radio-card ${form.paymentMethod === pm.id ? 'selected' : ''}`}
                  onClick={() => setForm({ ...form, paymentMethod: pm.id })}
                >
                  <strong>{pm.title}</strong>
                  <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{pm.desc}</span>
                </div>
              ))}
            </div>

            {form.paymentMethod !== 'cod' && (
              <div className="field" style={{ marginTop: 12 }}>
                <label>{t.paymentRef}</label>
                <input
                  className="text-input"
                  placeholder="Ex: REF-BARIDI-88412"
                  value={form.paymentReference}
                  onChange={(e) => setForm({ ...form, paymentReference: e.target.value })}
                />
              </div>
            )}
          </div>
        </div>

        <aside className="panel" style={{ display: 'grid', gap: 16 }}>
          <h2 className="serif" style={{ fontSize: '1.5rem' }}>
            Récapitulatif
          </h2>

          <div style={{ display: 'grid', gap: 10 }}>
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.shade || 'std'}`}
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', gap: 10 }}
              >
                <span>
                  {pickLoc(item, 'name', lang)} × {item.quantity}
                  {item.shade ? ` (${item.shade})` : ''}
                </span>
                <strong>{formatDzd(item.price_dzd * item.quantity, lang)}</strong>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                className="text-input"
                placeholder={`${t.promoCode} (BIENVENUE10)`}
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleApplyPromo}>
              <Tag size={14} /> {t.applyPromo}
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{t.subtotal}</span>
              <span>{formatDzd(cartSubtotal, lang)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{t.shippingFee}</span>
              <span>{shippingFee === 0 ? 'Gratuit' : formatDzd(shippingFee, lang)}</span>
            </div>
            {discountDzd > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                <span>{t.discount}</span>
                <span>-{formatDzd(discountDzd, lang)}</span>
              </div>
            )}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.2rem',
                fontWeight: 700,
                color: 'var(--cedar)',
                borderTop: '1px solid var(--border)',
                paddingTop: 10,
              }}
            >
              <span>{t.total}</span>
              <span>{formatDzd(grandTotal, lang)}</span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%' }}>
            {submitting ? 'Enregistrement...' : t.placeOrder}
          </button>
        </aside>
      </form>
    </main>
  );
}
