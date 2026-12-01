const router = require('express').Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap, HttpError } = require('../middleware/error');

router.use(authenticate, authorize('user'));

let client;
function razorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
    throw new HttpError(500, 'Payments are not configured on the server');
  if (!client)
    client = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  return client;
}

// Step 1: build the order from the SERVER-SIDE cart (client never sends prices),
// create a Razorpay order and a "pending" Order document.
router.post(
  '/create-order',
  wrap(async (req, res) => {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    const lines = (cart ? cart.items : []).filter((i) => i.product);
    if (!lines.length) throw new HttpError(400, 'Your cart is empty');

    for (const l of lines) {
      if (l.quantity > l.product.stock)
        throw new HttpError(400, `"${l.product.name}" only has ${l.product.stock} left in stock`);
    }

    const items = lines.map((l) => ({
      product: l.product._id,
      seller: l.product.seller,
      name: l.product.name,
      price: l.product.price,
      quantity: l.quantity,
      imageUrl: l.product.imageUrl,
    }));
    const totalAmount = Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
    const amountPaise = Math.round(totalAmount * 100);
    if (amountPaise < 100) throw new HttpError(400, 'Minimum order amount is ₹1');

    let rzpOrder;
    if (process.env.RAZORPAY_MOCK === 'true' && process.env.NODE_ENV !== 'production') {
      // Test-only escape hatch so the API can be exercised without network access.
      rzpOrder = { id: `order_mock_${crypto.randomBytes(6).toString('hex')}`, amount: amountPaise, currency: 'INR' };
    } else {
      rzpOrder = await razorpay().orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
        notes: { userId: String(req.user._id) },
      });
    }

    const order = await Order.create({
      user: req.user._id,
      items,
      totalAmount,
      status: 'pending',
      razorpayOrderId: rzpOrder.id,
    });

    res.status(201).json({
      orderId: order._id,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      user: { name: req.user.name, email: req.user.email },
    });
  })
);

// Step 2: verify the HMAC signature Razorpay returns. Only then is the order marked paid.
router.post(
  '/verify',
  wrap(async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (![razorpay_order_id, razorpay_payment_id, razorpay_signature].every((v) => typeof v === 'string' && v))
      throw new HttpError(400, 'Missing payment details');

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) throw new HttpError(500, 'Payments are not configured on the server');

    const expected = crypto.createHmac('sha256', secret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(razorpay_signature);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b))
      throw new HttpError(400, 'Payment verification failed: invalid signature');

    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id, user: req.user._id });
    if (!order) throw new HttpError(404, 'Order not found');

    // Idempotent: a repeated callback must not double-decrement stock.
    if (order.status === 'pending') {
      const claimed = await Order.findOneAndUpdate(
        { _id: order._id, status: 'pending' },
        { status: 'paid', razorpayPaymentId: razorpay_payment_id, paidAt: new Date() },
        { new: true }
      );
      if (claimed) {
        for (const it of order.items) {
          await Product.updateOne({ _id: it.product, stock: { $gte: it.quantity } }, { $inc: { stock: -it.quantity } });
        }
        await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
      }
    }

    const fresh = await Order.findById(order._id);
    res.json({ message: 'Payment verified', order: fresh });
  })
);

module.exports = router;
