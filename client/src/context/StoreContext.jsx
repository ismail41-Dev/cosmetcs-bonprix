import { createContext, useContext, useEffect, useState } from 'react';
import { translations } from '../i18n/translations.js';
import { api } from '../services/api.js';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('yb_lang') || 'fr');
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('yb_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('yb_wishlist') || '[]');
    } catch {
      return [];
    }
  });
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('yb_user') || 'null');
    } catch {
      return null;
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [dbStatus, setDbStatus] = useState({ checked: false, ok: true, error: '' });

  useEffect(() => {
    localStorage.setItem('yb_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('yb_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('yb_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    api
      .health()
      .then((res) => setDbStatus({ checked: true, ok: Boolean(res.ok), error: '' }))
      .catch((err) => setDbStatus({ checked: true, ok: false, error: err.message }));
  }, []);

  function notify(message) {
    setToast(message);
    setTimeout(() => setToast((curr) => (curr === message ? '' : curr)), 3200);
  }

  function addToCart(product, quantity = 1, shade = null) {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.productId === product.id && (item.shade || null) === (shade || null)
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stock || 99, next[idx].quantity + quantity),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name_fr: product.name_fr,
          name_ar: product.name_ar,
          name_en: product.name_en,
          price_dzd: product.price_dzd,
          image_url: product.image_url,
          shade: shade || null,
          quantity,
        },
      ];
    });
    setIsCartOpen(true);
    notify(
      lang === 'ar'
        ? 'تمت إضافة المنتج إلى السلة'
        : lang === 'en'
          ? 'Added to shopping bag'
          : 'Ajouté au panier'
    );
  }

  function updateCartQty(productId, shade, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && (item.shade || null) === (shade || null)
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(productId, shade) {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && (item.shade || null) === (shade || null))
      )
    );
  }

  function clearCart() {
    setCart([]);
  }

  function toggleWishlist(productId) {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }

  function saveAuth(token, userObj) {
    localStorage.setItem('yb_token', token);
    localStorage.setItem('yb_user', JSON.stringify(userObj));
    setUser(userObj);
  }

  function logout() {
    localStorage.removeItem('yb_token');
    localStorage.removeItem('yb_user');
    setUser(null);
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price_dzd * item.quantity, 0);
  const t = translations[lang] || translations.fr;

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        t,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlist,
        toggleWishlist,
        user,
        saveAuth,
        logout,
        isCartOpen,
        setIsCartOpen,
        notify,
        dbStatus,
      }}
    >
      {children}
      {toast && <div className="toast">{toast}</div>}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
