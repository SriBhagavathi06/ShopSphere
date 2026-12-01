import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api';

export const StatusBadge = ({ status }) => <span className={`status ${status}`}>{status}</span>;
export const fmtDate = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders/mine').then((d) => setOrders(d.orders)).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!orders) return <p className="muted">Loading…</p>;
  if (!orders.length)
    return (
      <div className="center">
        <h2>No orders yet</h2>
        <Link className="btn" to="/">Start shopping</Link>
      </div>
    );

  return (
    <>
      <h1>My orders</h1>
      {orders.map((o) => (
        <div className="panel order" key={o._id}>
          <div className="row">
            <div>
              <strong>Order #{o._id.slice(-8).toUpperCase()}</strong>
              <div className="muted small-text">{fmtDate(o.createdAt)}</div>
            </div>
            <div><StatusBadge status={o.status} /> <strong>{money(o.totalAmount)}</strong></div>
          </div>
          <ul className="lines">
            {o.items.map((i, idx) => (
              <li key={idx}><span>{i.name} × {i.quantity}</span><span>{money(i.price * i.quantity)}</span></li>
            ))}
          </ul>
          {o.razorpayPaymentId && <div className="muted small-text">Payment ID: {o.razorpayPaymentId}</div>}
        </div>
      ))}
    </>
  );
}
