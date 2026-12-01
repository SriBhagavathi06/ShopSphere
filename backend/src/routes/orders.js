const router = require('express').Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap, HttpError } = require('../middleware/error');

router.use(authenticate);

const PLACED = { $ne: 'pending' }; // unpaid checkouts are not real orders

// User: own order history
router.get(
  '/mine',
  authorize('user'),
  wrap(async (req, res) => {
    const orders = await Order.find({ user: req.user._id, status: PLACED }).sort({ createdAt: -1 });
    res.json({ orders });
  })
);

// Sales person: orders containing their products (only THEIR line items are returned)
router.get(
  '/seller',
  authorize('sales'),
  wrap(async (req, res) => {
    const orders = await Order.find({ 'items.seller': req.user._id, status: PLACED })
      .sort({ createdAt: -1 })
      .populate('user', 'name email');
    const result = orders.map((o) => {
      const items = o.items.filter((i) => i.seller && i.seller.equals(req.user._id));
      return {
        _id: o._id,
        status: o.status,
        createdAt: o.createdAt,
        customer: o.user ? { name: o.user.name, email: o.user.email } : null,
        items,
        subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
      };
    });
    res.json({ orders: result });
  })
);

// Admin: every order
router.get(
  '/',
  authorize('admin'),
  wrap(async (req, res) => {
    const filter = req.query.includePending === 'true' ? {} : { status: PLACED };
    const orders = await Order.find(filter).sort({ createdAt: -1 }).populate('user', 'name email');
    res.json({ orders });
  })
);

// Admin: update status
router.patch(
  '/:id/status',
  authorize('admin'),
  wrap(async (req, res) => {
    const { status } = req.body || {};
    if (!['paid', 'shipped', 'delivered', 'cancelled'].includes(status)) throw new HttpError(400, 'Invalid status');
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Order not found');
    const order = await Order.findById(req.params.id);
    if (!order) throw new HttpError(404, 'Order not found');
    if (order.status === 'pending') throw new HttpError(400, 'Cannot update an unpaid order');
    order.status = status;
    await order.save();
    res.json({ order });
  })
);

module.exports = router;
