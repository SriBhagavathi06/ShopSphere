import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart, wishlist } = useShop();
  const nav = useNavigate();
  const role = user?.role;

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">🛍️ ShopSphere</Link>
        <nav className="links">
          <NavLink to="/" end>Shop</NavLink>

          {/* The navigation adapts by role. (The API enforces the same rules server-side.) */}
          {role === 'user' && (
            <>
              <NavLink to="/wishlist">Wishlist{wishlist.length > 0 && <span className="badge">{wishlist.length}</span>}</NavLink>
              <NavLink to="/orders">My Orders</NavLink>
              <NavLink to="/cart" aria-label="Cart">
                🛒<span className="badge">{cart.count}</span>
              </NavLink>
            </>
          )}
          {(role === 'sales' || role === 'admin') && (
            <>
              <NavLink to="/my-products">{role === 'admin' ? 'All Products' : 'My Products'}</NavLink>
              <NavLink to="/products/new">Add Product</NavLink>
            </>
          )}
          {role === 'sales' && <NavLink to="/seller/orders">Orders</NavLink>}
          {role === 'admin' && (
            <>
              <NavLink to="/admin" end>Dashboard</NavLink>
              <NavLink to="/admin/users">Users</NavLink>
            </>
          )}
        </nav>
        <div className="auth">
          {user ? (
            <>
              <span className="who">{user.name} <em className={`role ${role}`}>{role}</em></span>
              <button className="btn small ghost" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </>
          ) : (
            <>
              <Link className="btn small ghost" to="/login">Login</Link>
              <Link className="btn small" to="/register">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
