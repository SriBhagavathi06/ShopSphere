import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { api } from '../api';
import { useAuth } from './AuthContext';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

const EMPTY_CART = { items: [], total: 0, count: 0 };

// Holds cart + wishlist (shopper role only) and a tiny toast.
export function ShopProvider({ children }) {
  const { user } = useAuth();
  const isShopper = user?.role === 'user';
  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlist, setWishlist] = useState([]); // product ids
  const [toast, setToast] = useState(null);
  const timer = useRef();

  const notify = useCallback((message, type = 'ok') => {
    setToast({ message, type });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    if (!isShopper) {
      setCart(EMPTY_CART);
      setWishlist([]);
      return;
    }
    api('/cart').then(setCart).catch(() => {});
    api('/wishlist').then((d) => setWishlist(d.ids)).catch(() => {});
  }, [isShopper, user?.id]);

  const run = async (fn, okMsg) => {
    try {
      const r = await fn();
      if (okMsg) notify(okMsg);
      return r;
    } catch (e) {
      notify(e.message, 'err');
    }
  };

  const addToCart = (productId, quantity = 1) =>
    run(async () => setCart(await api('/cart/items', { method: 'POST', body: { productId, quantity } })), 'Added to cart');
  const setQuantity = (productId, quantity) =>
    run(async () => setCart(await api(`/cart/items/${productId}`, { method: 'PUT', body: { quantity } })));
  const removeFromCart = (productId) =>
    run(async () => setCart(await api(`/cart/items/${productId}`, { method: 'DELETE' })), 'Removed from cart');
  const refreshCart = async () => setCart(await api('/cart'));

  const toggleWishlist = (productId) =>
    run(async () => {
      const has = wishlist.includes(productId);
      const d = await api(`/wishlist/${productId}`, { method: has ? 'DELETE' : 'POST' });
      setWishlist(d.ids);
      notify(has ? 'Removed from wishlist' : 'Added to wishlist');
    });

  return (
    <ShopContext.Provider
      value={{ cart, wishlist, isShopper, addToCart, setQuantity, removeFromCart, refreshCart, toggleWishlist, notify }}
    >
      {children}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </ShopContext.Provider>
  );
}
