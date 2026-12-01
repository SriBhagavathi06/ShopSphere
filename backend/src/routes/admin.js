const router = require('express').Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const { ROLES } = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap, HttpError } = require('../middleware/error');
const { deleteImage } = require('../utils/cloudinary');

router.use(authenticate, authorize('admin'));

router.get(
  '/stats',
  wrap(async (req, res) => {
    const realOrders = { status: { $in: ['paid', 'shipped', 'delivered'] } };
    const [revenue, totalOrders, totalUsers, totalProducts, byStatus, byRole] = await Promise.all([
      Order.aggregate([{ $match: realOrders }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      Order.countDocuments({ status: { $ne: 'pending' } }),
      User.countDocuments(),
      Product.countDocuments(),
      Order.aggregate([{ $match: { status: { $ne: 'pending' } } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    ]);
    res.json({
      totalSales: revenue[0]?.total || 0,
      totalOrders,
      totalUsers,
      totalProducts,
      ordersByStatus: Object.fromEntries(byStatus.map((r) => [r._id, r.count])),
      usersByRole: Object.fromEntries(byRole.map((r) => [r._id, r.count])),
    });
  })
);

router.get(
  '/users',
  wrap(async (req, res) => {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users: users.map((u) => u.toSafeJSON()) });
  })
);

router.patch(
  '/users/:id/role',
  wrap(async (req, res) => {
    const { role } = req.body || {};
    if (!ROLES.includes(role)) throw new HttpError(400, `Role must be one of: ${ROLES.join(', ')}`);
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'User not found');
    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, 'User not found');
    if (user._id.equals(req.user._id) && role !== 'admin')
      throw new HttpError(400, 'You cannot remove your own admin role');
    user.role = role;
    await user.save();
    res.json({ user: user.toSafeJSON() });
  })
);

router.delete(
  '/users/:id',
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'User not found');
    const user = await User.findById(req.params.id);
    if (!user) throw new HttpError(404, 'User not found');
    if (user._id.equals(req.user._id)) throw new HttpError(400, 'You cannot delete your own account');

    const products = await Product.find({ seller: user._id });
    await Promise.all(products.map((p) => deleteImage(p.imagePublicId)));
    await Promise.all([
      Product.deleteMany({ seller: user._id }),
      Cart.deleteOne({ user: user._id }),
      Wishlist.deleteOne({ user: user._id }),
      user.deleteOne(),
    ]);
    res.json({ message: 'User deleted' });
  })
);

module.exports = router;
