import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { money, PLACEHOLDER } from '../api';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { wishlist, toggleWishlist, addToCart, isShopper } = useShop();
  const nav = useNavigate();
  const wished = wishlist.includes(product._id);

  const needLogin = () => nav('/login', { state: { from: '/' } });

  return (
    <article className="card">
      <Link to={`/products/${product._id}`} className="img-wrap">
        <img src={product.imageUrl || PLACEHOLDER} alt={product.name} loading="lazy" onError={(e) => (e.currentTarget.src = PLACEHOLDER)} />
      </Link>
      {(isShopper || !user) && (
        <button
          className={`heart ${wished ? 'on' : ''}`}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          onClick={() => (user ? toggleWishlist(product._id) : needLogin())}
        >
          {wished ? '♥' : '♡'}
        </button>
      )}
      <div className="card-body">
        <span className="chip">{product.category}</span>
        <h3><Link to={`/products/${product._id}`}>{product.name}</Link></h3>
        <div className="row">
          <strong className="price">{money(product.price)}</strong>
          {product.stock === 0 && <span className="muted small-text">Out of stock</span>}
        </div>
        {(isShopper || !user) && (
          <button className="btn block" disabled={product.stock === 0} onClick={() => (user ? addToCart(product._id) : needLogin())}>
            Add to cart
          </button>
        )}
      </div>
    </article>
  );
}
