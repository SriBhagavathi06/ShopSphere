import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, PLACEHOLDER } from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';

export default function MyProducts() {
  const { user } = useAuth();
  const { notify } = useShop();
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/products/mine').then((d) => setItems(d.items)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    try {
      await api(`/products/${p._id}`, { method: 'DELETE' });
      notify('Product deleted');
      load();
    } catch (e) {
      notify(e.message, 'err');
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!items) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="row">
        <h1>{user.role === 'admin' ? 'All products' : 'My products'}</h1>
        <Link className="btn" to="/products/new">+ Add product</Link>
      </div>
      {!items.length ? (
        <p className="center muted">Nothing here yet.</p>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th>{user.role === 'admin' && <th>Seller</th>}<th></th></tr></thead>
            <tbody>
              {items.map((p) => (
                <tr key={p._id}>
                  <td><img className="thumb" src={p.imageUrl || PLACEHOLDER} alt="" onError={(e) => (e.currentTarget.src = PLACEHOLDER)} /></td>
                  <td>{p.name}</td><td>{p.category}</td><td>{money(p.price)}</td><td>{p.stock}</td>
                  {user.role === 'admin' && <td>{p.seller?.name}</td>}
                  <td className="actions">
                    <Link className="btn small ghost" to={`/products/${p._id}/edit`}>Edit</Link>
                    <button className="btn small ghost danger" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
