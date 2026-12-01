const router = require('express').Router();
const mongoose = require('mongoose');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap, HttpError } = require('../middleware/error');

router.use(authenticate, authorize('user'));

async function present(userId) {
  const wl = await Wishlist.findOne({ user: userId }).populate('products');
  const products = (wl ? wl.products : []).filter(Boolean);
  return { items: products, ids: products.map((p) => String(p._id)) };
}

router.get('/', wrap(async (req, res) => res.json(await present(req.user._id))));

router.post(
  '/:productId',
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.productId)) throw new HttpError(400, 'Invalid product id');
    if (!(await Product.exists({ _id: req.params.productId }))) throw new HttpError(404, 'Product not found');
    await Wishlist.updateOne(
      { user: req.user._id },
      { $addToSet: { products: req.params.productId } },
      { upsert: true }
    );
    res.status(201).json(await present(req.user._id));
  })
);

router.delete(
  '/:productId',
  wrap(async (req, res) => {
    await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
    res.json(await present(req.user._id));
  })
);

module.exports = router;
