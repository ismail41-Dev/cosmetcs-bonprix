import { useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { formatDzd, pickLoc } from '../i18n/translations.js';

export default function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    lang,
    t,
  } = useStore();
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  return (
    <div className="drawer-backdrop" onClick={() => setIsCartOpen(false)}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingBag size={20} color="var(--cedar)" />
            <h3 className="serif" style={{ fontSize: '1.45rem' }}>
              {t.yourCart}
            </h3>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--muted)' }}>
              <p>{t.emptyCart}</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={`${item.productId}-${item.shade || 'std'}`} className="cart-item">
                <img src={item.image_url} alt={pickLoc(item, 'name', lang)} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: '0.94rem', lineHeight: 1.25 }}>
                      {pickLoc(item, 'name', lang)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.shade)}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--muted)' }}
                      aria-label="Remove"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {item.shade && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--terracotta)' }}>
                      {item.shade}
                    </span>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 4,
                    }}
                  >
                    <div className="qty-control">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.shade, -1)}
                        aria-label="Decrease"
                      >
                        <Minus size={13} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.shade, 1)}
                        aria-label="Increase"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <strong style={{ color: 'var(--cedar)' }}>
                      {formatDzd(item.price_dzd * item.quantity, lang)}
                    </strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="drawer-foot">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem' }}>
              <span>{t.subtotal}</span>
              <strong style={{ color: 'var(--cedar)' }}>{formatDzd(cartSubtotal, lang)}</strong>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
            >
              {t.checkoutBtn}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
