import { Link, NavLink } from 'react-router-dom';
import { ShoppingBag, User, ShieldCheck, PackageSearch, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';

export default function Navbar() {
  const { lang, setLang, t, cartCount, wishlist, user, setIsCartOpen, dbStatus } = useStore();

  return (
    <>
      <div className="promo-bar">{t.promoBanner}</div>
      {dbStatus.checked && !dbStatus.ok && (
        <div className="db-banner">
          MySQL database is not connected yet ({dbStatus.error || 'port 3306 unreachable'}). Start MySQL and run{' '}
          <code>npm run db:init</code> to load live products, 58 wilayas, and order persistence.
        </div>
      )}
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand-logo">
            <strong>YASMINE BEAUTÉ</strong>
            <span>Alger • Cosmétiques</span>
          </Link>

          <nav className="nav-links">
            <NavLink to="/" end>
              {t.navShop}
            </NavLink>
            <a href="/#categories">{t.navCategories}</a>
            <NavLink to="/track">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <PackageSearch size={15} /> {t.navTrack}
              </span>
            </NavLink>
            <NavLink to="/admin">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldCheck size={15} /> {t.navAdmin}
              </span>
            </NavLink>
          </nav>

          <div className="nav-actions">
            <div className="lang-switch" role="group" aria-label="Language">
              {['fr', 'ar', 'en'].map((code) => (
                <button
                  key={code}
                  type="button"
                  className={lang === code ? 'active' : ''}
                  onClick={() => setLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            <Link to="/account" className="icon-btn" title={t.navAccount}>
              <User size={16} />
              <span>{user ? user.full_name.split(' ')[0] : t.navAccount}</span>
            </Link>

            {wishlist.length > 0 && (
              <Link to="/?wishlist=1" className="icon-btn" aria-label="Wishlist">
                <Heart size={16} fill="currentColor" color="#b85a3a" />
                <span>{wishlist.length}</span>
              </Link>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={() => setIsCartOpen(true)}
              aria-label={t.cart}
            >
              <ShoppingBag size={16} />
              <span>{t.cart}</span>
              {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
