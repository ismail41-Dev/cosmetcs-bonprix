import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { api } from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { formatDzd } from '../i18n/translations.js';

export default function AdminPage() {
  const { user, lang, notify } = useStore();
  const [tab, setTab] = useState('orders');
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [wilayas, setWilayas] = useState([]);
  const [newProd, setNewProd] = useState({
    categoryId: 1,
    nameFr: '',
    nameAr: '',
    brand: 'Yasmine Beauté',
    priceDzd: 2500,
    stock: 25,
    volumeLabel: '50 ml',
    descriptionFr: '',
    imageUrl: '/images/skincare-serum.jpg',
  });
  const [editingProd, setEditingProd] = useState(null);

  async function loadAll() {
    try {
      const [d, o, p, c, w] = await Promise.all([
        api.adminDashboard(),
        api.adminOrders(),
        api.adminProducts(),
        api.getCategories(),
        api.getWilayas(),
      ]);
      setDashboard(d);
      setOrders(o.orders || []);
      setProducts(p.products || []);
      setCategories(c.categories || []);
      setWilayas(w.wilayas || []);
    } catch (err) {
      notify(err.message);
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <main className="container section" style={{ maxWidth: 560 }}>
        <div className="panel" style={{ textAlign: 'center', padding: 36 }}>
          <h1 className="serif" style={{ fontSize: '2rem', color: 'var(--cedar)', marginBottom: 10 }}>
            Espace Administration
          </h1>
          <p style={{ color: 'var(--muted)', marginBottom: 18 }}>
            Connectez-vous avec un compte administrateur (ex: <code>admin@yasminebeaute.dz</code> /{' '}
            <code>Admin123!</code>) pour gérer le catalogue MySQL, les commandes et les 58 wilayas.
          </p>
          <Link to="/account" className="btn btn-primary">
            Aller à la connexion
          </Link>
        </div>
      </main>
    );
  }

  async function handleStatusChange(orderId, status) {
    try {
      await api.adminUpdateOrderStatus(orderId, status);
      notify(`Statut mis à jour : ${status}`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    try {
      await api.adminCreateProduct(newProd);
      notify('Nouveau produit ajouté dans MySQL !');
      setNewProd({ ...newProd, nameFr: '', nameAr: '', descriptionFr: '' });
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleQuickStock(product, delta) {
    try {
      await api.adminUpdateProduct(product.id, { stock: Math.max(0, product.stock + delta) });
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  }

  async function handleRemoveProduct(product) {
    if (!window.confirm(`Supprimer le produit "${product.name_fr}" ?`)) return;
    try {
      await api.adminDeleteProduct(product.id);
      notify(`Produit "${product.name_fr}" supprimé.`);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  }

  function startEditProduct(product) {
    setEditingProd({
      id: product.id,
      categoryId: product.category_id,
      sku: product.sku || '',
      brand: product.brand || '',
      nameFr: product.name_fr || '',
      nameAr: product.name_ar || '',
      nameEn: product.name_en || '',
      subtitleFr: product.subtitle_fr || '',
      descriptionFr: product.description_fr || '',
      descriptionAr: product.description_ar || '',
      descriptionEn: product.description_en || '',
      ingredients: product.ingredients || '',
      skinType: product.skin_type || '',
      volumeLabel: product.volume_label || '',
      priceDzd: product.price_dzd,
      compareAtDzd: product.compare_at_dzd ?? '',
      stock: product.stock,
      imageUrl: product.image_url || '/images/skincare-serum.jpg',
      isFeatured: Boolean(product.is_featured),
      isBestseller: Boolean(product.is_bestseller),
      isActive: Boolean(product.is_active),
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingProd) return;
    try {
      const { id, ...payload } = editingProd;
      await api.adminUpdateProduct(id, payload);
      notify(`Produit "${editingProd.nameFr}" mis à jour dans MySQL !`);
      setEditingProd(null);
      loadAll();
    } catch (err) {
      notify(err.message);
    }
  }

  return (
    <main className="container section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
        <h1 className="serif" style={{ fontSize: '2.2rem', color: 'var(--cedar)' }}>
          Tableau de Bord — Yasmine Beauté
        </h1>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>
          <RefreshCw size={14} /> Actualiser MySQL
        </button>
      </div>

      {dashboard?.summary && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div className="panel">
            <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>Chiffre d’affaires</span>
            <h2 style={{ fontSize: '1.65rem', color: 'var(--cedar)', marginTop: 4 }}>
              {formatDzd(dashboard.summary.total_revenue_dzd || 0, lang)}
            </h2>
          </div>
          <div className="panel">
            <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>Commandes totales</span>
            <h2 style={{ fontSize: '1.65rem', marginTop: 4 }}>{dashboard.summary.total_orders || 0}</h2>
          </div>
          <div className="panel">
            <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>En attente</span>
            <h2 style={{ fontSize: '1.65rem', color: 'var(--terracotta)', marginTop: 4 }}>
              {dashboard.summary.pending_orders || 0}
            </h2>
          </div>
          <div className="panel">
            <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>Livrées</span>
            <h2 style={{ fontSize: '1.65rem', color: 'var(--success)', marginTop: 4 }}>
              {dashboard.summary.delivered_orders || 0}
            </h2>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { id: 'orders', label: `Commandes (${orders.length})` },
          { id: 'products', label: `Produits (${products.length})` },
          { id: 'wilayas', label: `Tarifs 58 Wilayas (${wilayas.length})` },
        ].map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            className={`btn btn-sm ${tab === tItem.id ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setTab(tItem.id)}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>N°</th>
                <th>Client & Tél</th>
                <th>Wilaya</th>
                <th>Paiement</th>
                <th>Total</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.order_number}</strong></td>
                  <td>
                    {o.customer_name}
                    <br />
                    <small style={{ color: 'var(--muted)' }}>{o.customer_phone}</small>
                  </td>
                  <td>
                    {o.wilaya_code} {o.wilaya_name_fr}
                    <br />
                    <small style={{ color: 'var(--muted)' }}>
                      {o.delivery_type} • {o.commune}
                    </small>
                  </td>
                  <td>{o.payment_method.toUpperCase()}</td>
                  <td><strong>{formatDzd(o.total_dzd, lang)}</strong></td>
                  <td>
                    <select
                      className="select-input"
                      style={{ width: 'auto', padding: '6px 10px' }}
                      value={o.status}
                      onChange={(e) => handleStatusChange(o.id, e.target.value)}
                    >
                      {['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'products' && (
        <div style={{ display: 'grid', gap: 22 }}>
          <form className="panel" onSubmit={handleCreateProduct}>
            <h3 className="serif" style={{ fontSize: '1.45rem', marginBottom: 14 }}>
              <Plus size={16} style={{ display: 'inline' }} /> Ajouter un produit cosmétique
            </h3>
            <div className="form-grid">
              <div className="field">
                <label>Catégorie</label>
                <select
                  className="select-input"
                  value={newProd.categoryId}
                  onChange={(e) => setNewProd({ ...newProd, categoryId: Number(e.target.value) })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name_fr}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Nom (FR)</label>
                <input
                  className="text-input"
                  required
                  value={newProd.nameFr}
                  onChange={(e) => setNewProd({ ...newProd, nameFr: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Nom (AR)</label>
                <input
                  className="text-input"
                  value={newProd.nameAr}
                  onChange={(e) => setNewProd({ ...newProd, nameAr: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Prix (DA)</label>
                <input
                  type="number"
                  className="text-input"
                  required
                  value={newProd.priceDzd}
                  onChange={(e) => setNewProd({ ...newProd, priceDzd: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label>Stock initial</label>
                <input
                  type="number"
                  className="text-input"
                  value={newProd.stock}
                  onChange={(e) => setNewProd({ ...newProd, stock: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label>Image</label>
                <select
                  className="select-input"
                  value={newProd.imageUrl}
                  onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })}
                >
                  <option value="/images/skincare-serum.jpg">Sérum / Soin Visage</option>
                  <option value="/images/makeup-collection.jpg">Maquillage</option>
                  <option value="/images/perfume-elixir.jpg">Parfum</option>
                  <option value="/images/hair-oil.jpg">Huile Capillaire</option>
                  <option value="/images/hammam-ritual.jpg">Hammam / Corps</option>
                  <option value="/images/gift-coffret.jpg">Coffret</option>
                </select>
              </div>
              <div className="field full">
                <label>Description</label>
                <textarea
                  className="text-input"
                  rows={2}
                  value={newProd.descriptionFr}
                  onChange={(e) => setNewProd({ ...newProd, descriptionFr: e.target.value })}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>
              Enregistrer dans MySQL
            </button>
          </form>

          <div className="panel table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Prix</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td><code>{p.sku}</code></td>
                    <td>{p.name_fr}</td>
                    <td>{p.category_name_fr}</td>
                    <td>{formatDzd(p.price_dzd, lang)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleQuickStock(p, -1)}>-</button>
                        <strong>{p.stock}</strong>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleQuickStock(p, 1)}>+</button>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => startEditProduct(p)}
                        >
                          <Pencil size={14} /> Modifier
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ color: 'var(--danger)', borderColor: '#f3c5c1' }}
                          onClick={() => handleRemoveProduct(p)}
                        >
                          <Trash2 size={14} /> Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'wilayas' && (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Wilaya (FR / AR)</th>
                <th>Domicile (DA)</th>
                <th>Stop-Desk (DA)</th>
                <th>Délai</th>
              </tr>
            </thead>
            <tbody>
              {wilayas.map((w) => (
                <tr key={w.code}>
                  <td><strong>{w.code}</strong></td>
                  <td>{w.name_fr} — {w.name_ar}</td>
                  <td>{formatDzd(w.home_fee_dzd, lang)}</td>
                  <td>{formatDzd(w.stopdesk_fee_dzd, lang)}</td>
                  <td>{w.estimated_days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingProd && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(20, 20, 18, 0.5)',
            zIndex: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setEditingProd(null)}
        >
          <div
            className="panel"
            style={{ width: 'min(760px, 100%)', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 className="serif" style={{ fontSize: '1.65rem', color: 'var(--cedar)' }}>
                Modifier le produit #{editingProd.id}
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setEditingProd(null)}
                aria-label="Fermer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ display: 'grid', gap: 14 }}>
              <div className="form-grid">
                <div className="field">
                  <label>Catégorie</label>
                  <select
                    className="select-input"
                    value={editingProd.categoryId}
                    onChange={(e) => setEditingProd({ ...editingProd, categoryId: Number(e.target.value) })}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_fr}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Marque</label>
                  <input
                    className="text-input"
                    value={editingProd.brand}
                    onChange={(e) => setEditingProd({ ...editingProd, brand: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>SKU</label>
                  <input
                    className="text-input"
                    value={editingProd.sku}
                    onChange={(e) => setEditingProd({ ...editingProd, sku: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Contenance / Volume</label>
                  <input
                    className="text-input"
                    value={editingProd.volumeLabel}
                    onChange={(e) => setEditingProd({ ...editingProd, volumeLabel: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Nom (FR) *</label>
                  <input
                    className="text-input"
                    required
                    value={editingProd.nameFr}
                    onChange={(e) => setEditingProd({ ...editingProd, nameFr: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Nom (AR)</label>
                  <input
                    className="text-input"
                    dir="rtl"
                    value={editingProd.nameAr}
                    onChange={(e) => setEditingProd({ ...editingProd, nameAr: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Nom (EN)</label>
                  <input
                    className="text-input"
                    value={editingProd.nameEn}
                    onChange={(e) => setEditingProd({ ...editingProd, nameEn: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Sous-titre (FR)</label>
                  <input
                    className="text-input"
                    value={editingProd.subtitleFr}
                    onChange={(e) => setEditingProd({ ...editingProd, subtitleFr: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Prix (DA) *</label>
                  <input
                    type="number"
                    className="text-input"
                    required
                    value={editingProd.priceDzd}
                    onChange={(e) => setEditingProd({ ...editingProd, priceDzd: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Ancien prix barré (DA, optionnel)</label>
                  <input
                    type="number"
                    className="text-input"
                    value={editingProd.compareAtDzd}
                    onChange={(e) => setEditingProd({ ...editingProd, compareAtDzd: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Stock *</label>
                  <input
                    type="number"
                    className="text-input"
                    required
                    value={editingProd.stock}
                    onChange={(e) => setEditingProd({ ...editingProd, stock: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Type de peau / usage</label>
                  <input
                    className="text-input"
                    value={editingProd.skinType}
                    onChange={(e) => setEditingProd({ ...editingProd, skinType: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Image</label>
                  <select
                    className="select-input"
                    value={editingProd.imageUrl}
                    onChange={(e) => setEditingProd({ ...editingProd, imageUrl: e.target.value })}
                  >
                    <option value="/images/skincare-serum.jpg">Sérum / Soin Visage</option>
                    <option value="/images/makeup-collection.jpg">Maquillage</option>
                    <option value="/images/perfume-elixir.jpg">Parfum</option>
                    <option value="/images/hair-oil.jpg">Huile Capillaire</option>
                    <option value="/images/hammam-ritual.jpg">Hammam / Corps</option>
                    <option value="/images/gift-coffret.jpg">Coffret</option>
                  </select>
                </div>
                <div className="field full">
                  <label>Ingrédients</label>
                  <input
                    className="text-input"
                    value={editingProd.ingredients}
                    onChange={(e) => setEditingProd({ ...editingProd, ingredients: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Description (FR)</label>
                  <textarea
                    className="text-input"
                    rows={2}
                    value={editingProd.descriptionFr}
                    onChange={(e) => setEditingProd({ ...editingProd, descriptionFr: e.target.value })}
                  />
                </div>
                <div className="field full">
                  <label>Description (AR)</label>
                  <textarea
                    className="text-input"
                    dir="rtl"
                    rows={2}
                    value={editingProd.descriptionAr}
                    onChange={(e) => setEditingProd({ ...editingProd, descriptionAr: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={editingProd.isActive}
                    onChange={(e) => setEditingProd({ ...editingProd, isActive: e.target.checked })}
                  />
                  Actif en boutique
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={editingProd.isFeatured}
                    onChange={(e) => setEditingProd({ ...editingProd, isFeatured: e.target.checked })}
                  />
                  Mis en avant
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={editingProd.isBestseller}
                    onChange={(e) => setEditingProd({ ...editingProd, isBestseller: e.target.checked })}
                  />
                  Best-seller
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingProd(null)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
