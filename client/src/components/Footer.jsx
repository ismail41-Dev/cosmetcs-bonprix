import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

export default function Footer() {
  const { t } = useStore();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <h3 className="serif" style={{ fontSize: '1.8rem', color: '#fff', marginBottom: 10 }}>
              YASMINE BEAUTÉ
            </h3>
            <p style={{ fontSize: '0.9rem', color: '#dcd3c4', maxWidth: 320 }}>
              Maison algérienne de cosmétiques botaniques & soins haute tolérance. Livraison rapide 58 wilayas et paiement à la livraison.
            </p>
          </div>

          <div>
            <h4>Navigation</h4>
            <ul>
              <li><Link to="/">{t.navShop}</Link></li>
              <li><Link to="/track">{t.navTrack}</Link></li>
              <li><Link to="/account">{t.navAccount}</Link></li>
              <li><Link to="/admin">{t.navAdmin}</Link></li>
            </ul>
          </div>

          <div>
            <h4>Paiement Algérie</h4>
            <ul>
              <li>Paiement à la livraison (COD)</li>
              <li>BaridiMob / CCP</li>
              <li>Carte Edahabia / CIB</li>
              <li>Code Promo: BIENVENUE10</li>
            </ul>
          </div>

          <div>
            <h4>Service Client</h4>
            <ul>
              <li>Alger — Hydra, Rue Didouche Mourad</li>
              <li>Tél: +213 550 12 34 56</li>
              <li>bonjour@yasminebeaute.dz</li>
              <li>Sam–Jeu: 09h00 – 19h00</li>
            </ul>
          </div>
        </div>

        <div
          style={{
            paddingTop: 18,
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: '0.82rem',
            color: '#b7ae9e',
          }}
        >
          <span>© 2026 Yasmine Beauté Algérie — MySQL & React E-Commerce</span>
          <span>58 Wilayas • DZD (د.ج)</span>
        </div>
      </div>
    </footer>
  );
}
