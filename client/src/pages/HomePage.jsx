import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Sparkles, Truck, ShieldCheck } from 'lucide-react';
import { api } from '../services/api.js';
import { useStore } from '../context/StoreContext.jsx';
import { pickLoc } from '../i18n/translations.js';
import ProductCard from '../components/ProductCard.jsx';

export default function HomePage() {
  const { lang, t, wishlist } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const activeCategory = searchParams.get('category') || 'all';
  const showWishlistOnly = searchParams.get('wishlist') === '1';
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    api
      .getCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .getProducts({ category: activeCategory, search, sort })
      .then((res) => setProducts(res.products || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [activeCategory, search, sort]);

  const displayedProducts = showWishlistOnly
    ? products.filter((p) => wishlist.includes(p.id))
    : products;

  return (
    <main>
      <section className="hero">
        <div className="container">
          <div className="hero-card">
            <div className="hero-content">
              <span className="hero-pill">
                <Sparkles size={14} /> {t.heroPill}
              </span>
              <h1>{t.heroTitle}</h1>
              <p>{t.heroDesc}</p>
              <div className="hero-actions">
                <a href="#catalog" className="btn btn-primary">
                  {t.heroCta}
                </a>
                <Link to="/track" className="btn btn-outline">
                  {t.heroTrackCta}
                </Link>
              </div>
              <div className="hero-trust">
                <div>
                  <strong>
                    <Truck size={15} style={{ display: 'inline', verticalAlign: '-2px' }} /> {t.trust1Title}
                  </strong>
                  <span>{t.trust1Sub}</span>
                </div>
                <div>
                  <strong>{t.trust2Title}</strong>
                  <span>{t.trust2Sub}</span>
                </div>
                <div>
                  <strong>
                    <ShieldCheck size={15} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                    {t.trust3Title}
                  </strong>
                  <span>{t.trust3Sub}</span>
                </div>
              </div>
            </div>

            <div className="hero-media">
              <img src="/images/hero-banner.jpg" alt="Yasmine Beauté Algérie" />
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>{t.categoriesTitle}</h2>
              <p>{t.categoriesSub}</p>
            </div>
            {activeCategory !== 'all' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSearchParams({})}
              >
                {t.allCategories}
              </button>
            )}
          </div>

          <div className="categories-grid">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className={`category-card ${activeCategory === cat.slug ? 'active' : ''}`}
                onClick={() => setSearchParams({ category: cat.slug })}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSearchParams({ category: cat.slug })}
              >
                <img src={cat.image_url} alt={pickLoc(cat, 'name', lang)} />
                <h3>{pickLoc(cat, 'name', lang)}</h3>
                <span>{cat.product_count} produits</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="catalog" className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>{t.catalogTitle}</h2>
              <p>{t.catalogSub}</p>
            </div>
            {showWishlistOnly && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSearchParams({})}
              >
                Voir tout le catalogue
              </button>
            )}
          </div>

          <div className="catalog-toolbar">
            <div className="search-box">
              <Search size={17} color="var(--muted)" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <select
                className="select-input"
                style={{ width: 'auto', minWidth: 190 }}
                value={activeCategory}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchParams(val === 'all' ? {} : { category: val });
                }}
              >
                <option value="all">{t.allCategories}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {pickLoc(c, 'name', lang)}
                  </option>
                ))}
              </select>

              <select
                className="select-input"
                style={{ width: 'auto', minWidth: 170 }}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">{t.sortFeatured}</option>
                <option value="price_asc">{t.sortPriceAsc}</option>
                <option value="price_desc">{t.sortPriceDesc}</option>
                <option value="rating">{t.sortRating}</option>
              </select>
            </div>
          </div>

          {error ? (
            <div className="panel" style={{ textAlign: 'center', color: 'var(--danger)' }}>
              <strong>Erreur API / MySQL :</strong> {error}
            </div>
          ) : loading ? (
            <div className="panel" style={{ textAlign: 'center' }}>
              Chargement des cosmétiques...
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', color: 'var(--muted)' }}>
              Aucun produit trouvé pour ces critères.
            </div>
          ) : (
            <div className="products-grid">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
