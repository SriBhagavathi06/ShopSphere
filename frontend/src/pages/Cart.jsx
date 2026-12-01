import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, money, PLACEHOLDER } from '../api';
import { useShop } from '../context/ShopContext';

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('Could not load Razorpay checkout'));
    document.body.appendChild(s);
  });
}

export default function Cart() {
  const { cart, setQuantity, removeFromCart, refreshCart, notify } = useShop();
  const [paying, setPaying] = useState(false);
  const nav = useNavigate();

  const checkout = async () => {
    setPaying(true);
    try {
      await loadRazorpay();
      // 1) server builds the order from the server-side cart and creates the Razorpay order
      const o = await api('/payments/create-order', { method: 'POST' });

      const rzp = new window.Razorpay({
        key: o.keyId,
        amount: o.amount,
        currency: o.currency,
        name: 'ShopSphere',
        description: 'Order payment (test mode)',
        order_id: o.razorpayOrderId,
        prefill: { name: o.user.name, email: o.user.email },
        theme: { color: '#4f46e5' },
        // 2) on success the server verifies the signature before saving the order
        handler: async (resp) => {
          try {
            await api('/payments/verify', { method: 'POST', body: resp });
            await refreshCart(); // cart is cleared server-side
            notify('Payment successful! Order placed.');
            nav('/orders');
          } catch (e) {
            notify(e.message, 'err');
          } finally {
            setPaying(false);
          }
        },
        modal: { ondismiss: () => setPaying(false) },
      });
      rzp.on('payment.failed', (r) => {
        notify(r.error?.description || 'Payment failed', 'err');
        setPaying(false);
      });
      rzp.open();
    } catch (e) {
      notify(e.message, 'err');
      setPaying(false);
    }
  };

  if (!cart.items.length)
    return (
      <div className="center">
        <h2>Your cart is empty</h2>
        <Link className="btn" to="/">Continue shopping</Link>
      </div>
    );

  return (
    <>
      <h1>Your cart</h1>
      <div className="cart-layout">
        <div className="panel">
          {cart.items.map(({ product: p, quantity }) => (
            <div className="cart-row" key={p._id}>
              <img src={p.imageUrl || PLACEHOLDER} alt="" onError={(e) => (e.currentTarget.src = PLACEHOLDER)} />
              <div className="grow">
                <Link to={`/products/${p._id}`}><strong>{p.name}</strong></Link>
                <div className="muted">{money(p.price)} each</div>
              </div>
              <div className="qty">
                <button aria-label="Decrease" disabled={quantity <= 1} onClick={() => setQuantity(p._id, quantity - 1)}>−</button>
                <span>{quantity}</span>
                <button aria-label="Increase" disabled={quantity >= p.stock} onClick={() => setQuantity(p._id, quantity + 1)}>+</button>
              </div>
              <strong className="line-total">{money(p.price * quantity)}</strong>
              <button className="btn small ghost danger" onClick={() => removeFromCart(p._id)}>Remove</button>
            </div>
          ))}
        </div>
        <aside className="panel summary">
          <h3>Order summary</h3>
          <div className="row"><span>Items</span><span>{cart.count}</span></div>
          <div className="row total"><span>Total</span><strong>{money(cart.total)}</strong></div>
          <button className="btn block" disabled={paying} onClick={checkout}>{paying ? 'Processing…' : 'Pay with Razorpay'}</button>
          <p className="muted small-text">Test mode – use Razorpay test card 4111 1111 1111 1111, any future expiry, any CVV, OTP 1234 (or test UPI success@razorpay).</p>
        </aside>
      </div>
    </>
  );
}
