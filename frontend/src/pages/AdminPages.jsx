import { useEffect, useState } from 'react';
import { api, money } from '../api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { StatusBadge, fmtDate } from './Orders';

const STATUSES = ['paid', 'shipped', 'delivered', 'cancelled'];

export function AdminDashboard() {
  const { notify } = useShop();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    api('/admin/stats').then(setStats).catch((e) => setError(e.message));
    api('/orders').then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const setStatus = async (id, status) => {
    try {
      await api(`/orders/${id}/status`, { method: 'PATCH', body: { status } });
      notify('Order updated');
      load();
    } catch (e) {
      notify(e.message, 'err');
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!stats || !orders) return <p className="muted">Loading…</p>;

  const tiles = [
    ['Total sales', money(stats.totalSales)],
    ['Total orders', stats.totalOrders],
    ['Products', stats.totalProducts],
    ['Users', stats.totalUsers],
  ];

  return (
    <>
      <h1>Admin dashboard</h1>
      <div className="stats">
        {tiles.map(([label, value]) => (
          <div className="panel stat" key={label}><span className="muted">{label}</span><strong>{value}</strong></div>
        ))}
      </div>
      <p className="muted">
        Orders by status: {Object.keys(stats.ordersByStatus).length
          ? Object.entries(stats.ordersByStatus).map(([k, v]) => `${k} ${v}`).join(' · ')
          : 'none yet'}
      </p>

      <h2>All orders</h2>
      {!orders.length ? (
        <p className="muted">No orders yet.</p>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td>#{o._id.slice(-8).toUpperCase()}</td>
                  <td>{fmtDate(o.createdAt)}</td>
                  <td>{o.user?.name || 'Deleted user'}<div className="muted small-text">{o.user?.email}</div></td>
                  <td>{o.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}</td>
                  <td>{money(o.totalAmount)}</td>
                  <td>
                    <StatusBadge status={o.status} />{' '}
                    <select value={o.status} onChange={(e) => setStatus(o._id, e.target.value)} aria-label="Update status">
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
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

export function AdminUsers() {
  const { user: me } = useAuth();
  const { notify } = useShop();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/admin/users').then((d) => setUsers(d.users)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const changeRole = async (u, role) => {
    try {
      await api(`/admin/users/${u.id}/role`, { method: 'PATCH', body: { role } });
      notify(`${u.name} is now ${role}`);
      load();
    } catch (e) {
      notify(e.message, 'err');
    }
  };
  const remove = async (u) => {
    if (!window.confirm(`Delete ${u.name}? Their products will also be removed.`)) return;
    try {
      await api(`/admin/users/${u.id}`, { method: 'DELETE' });
      notify('User deleted');
      load();
    } catch (e) {
      notify(e.message, 'err');
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!users) return <p className="muted">Loading…</p>;

  return (
    <>
      <h1>Users &amp; roles</h1>
      <div className="panel table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}{u.id === me.id && ' (you)'}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} disabled={u.id === me.id} onChange={(e) => changeRole(u, e.target.value)} aria-label={`Role for ${u.name}`}>
                    <option value="user">user</option><option value="sales">sales</option><option value="admin">admin</option>
                  </select>
                </td>
                <td>{fmtDate(u.createdAt)}</td>
                <td><button className="btn small ghost danger" disabled={u.id === me.id} onClick={() => remove(u)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
