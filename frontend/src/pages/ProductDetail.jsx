import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, money, PLACEHOLDER } from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, wishlist, isShopper } = useShop();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/products/${id}`).then(setP).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!p) return <p className="muted">Loading…</p>;

  const guard = (fn) => () => (user ? fn() : nav('/login', { state: { from: `/products/${id}` } }));

  return (
    <div className="detail">
      <img src={p.imageUrl || PLACEHOLDER} alt={p.name} onError={(e) => (e.currentTarget.src = PLACEHOLDER)} />
      <div>
        <span className="chip">{p.category}</span>
        <h1>{p.name}</h1>
        <p className="price big">{money(p.price)}</p>
        <p>{p.description || 'No description provided.'}</p>
        <p className="muted">Sold by {p.seller?.name || 'Unknown'} · {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</p>
        {(isShopper || !user) && (
          <div className="row gap">
            <input type="number" min="1" max={Math.max(p.stock, 1)} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} style={{ width: 80 }} />
            <button className="btn" disabled={p.stock === 0} onClick={guard(() => addToCart(p._id, qty))}>Add to cart</button>
            <button className="btn ghost" onClick={guard(() => toggleWishlist(p._id))}>
              {wishlist.includes(p._id) ? '♥ In wishlist' : '♡ Wishlist'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
