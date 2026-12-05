import { Link } from 'react-router-dom';
import { Heart, Star, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { formatDzd, pickLoc } from '../i18n/translations.js';

export default function ProductCard({ product }) {
  const { lang, t, addToCart, wishlist, toggleWishlist } = useStore();
  const isWished = wishlist.includes(product.id);
  const name = pickLoc(product, 'name', lang);
  const subtitle = pickLoc(product, 'subtitle', lang);
  const defaultShade = Array.isArray(product.shades) && product.shades.length > 0 ? product.shades[0] : null;

  const discountPct =
    product.compare_at_dzd && product.compare_at_dzd > product.price_dzd
      ? Math.round(((product.compare_at_dzd - product.price_dzd) / product.compare_at_dzd) * 100)
      : 0;

  return (
    <article className="product-card">
      <div className="product-thumb">
        <Link to={`/product/${product.slug}`}>
          <img src={product.image_url} alt={name} loading="lazy" />
        </Link>

        <div className="product-badges">
          {product.is_bestseller === 1 && <span className="pill-badge">Best-seller</span>}
          {discountPct > 0 && <span className="pill-badge sale">-{discountPct}%</span>}
        </div>

        <button
          type="button"
          className={`wishlist-fab ${isWished ? 'active' : ''}`}
          onClick={() => toggleWishlist(product.id)}
          aria-label="Wishlist"
        >
          <Heart size={16} fill={isWished ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <span className="product-brand">{product.brand}</span>
        <Link to={`/product/${product.slug}`} className="product-title">
          {name}
        </Link>
        <p className="product-sub">{subtitle}</p>

        <div className="product-meta">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Star size={14} fill="#c59b5f" color="#c59b5f" />
            <strong>{Number(product.rating_avg).toFixed(1)}</strong> ({product.review_count})
          </span>
          <span>{product.volume_label}</span>
        </div>

        <div className="product-price-row">
          <span className="price-current">{formatDzd(product.price_dzd, lang)}</span>
          {product.compare_at_dzd && (
            <span className="price-old">{formatDzd(product.compare_at_dzd, lang)}</span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={product.stock <= 0}
          onClick={() => addToCart(product, 1, defaultShade)}
          style={{ marginTop: 6, width: '100%' }}
        >
          <ShoppingBag size={15} />
          {product.stock > 0 ? t.addToCart : t.outOfStock}
        </button>
      </div>
    </article>
  );
}
