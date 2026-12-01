import { useEffect, useState } from 'react';
import { api, money } from '../api';
import { StatusBadge, fmtDate } from './Orders';

export default function SellerOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders/seller').then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!orders) return <p className="muted">Loading…</p>;

  const revenue = orders.reduce((s, o) => s + o.subtotal, 0);

  return (
    <>
      <h1>Orders for my products</h1>
      <p className="muted">{orders.length} order{orders.length === 1 ? '' : 's'} · {money(revenue)} from your items</p>
      {!orders.length && <p className="center muted">No orders contain your products yet.</p>}
      {orders.map((o) => (
        <div className="panel order" key={o._id}>
          <div className="row">
            <div>
              <strong>Order #{o._id.slice(-8).toUpperCase()}</strong>
              <div className="muted small-text">{fmtDate(o.createdAt)} · {o.customer?.name} ({o.customer?.email})</div>
            </div>
            <div><StatusBadge status={o.status} /> <strong>{money(o.subtotal)}</strong></div>
          </div>
          <ul className="lines">
            {o.items.map((i, idx) => (
              <li key={idx}><span>{i.name} × {i.quantity}</span><span>{money(i.price * i.quantity)}</span></li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
