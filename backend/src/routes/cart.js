const router = require('express').Router();
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap, HttpError } = require('../middleware/error');

// Cart & wishlist belong to the shopper role.
router.use(authenticate, authorize('user'));

async function getCart(userId) {
  return (await Cart.findOne({ user: userId })) || (await Cart.create({ user: userId, items: [] }));
}

async function present(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  const items = [];
  let dirty = false;
  for (const it of cart ? cart.items : []) {
    if (!it.product) { dirty = true; continue; } // product was deleted
    items.push({ product: it.product, quantity: it.quantity });
  }
  if (dirty) {
    cart.items = cart.items.filter((i) => i.product);
    await cart.save();
  }
  const total = items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return { items, total, count };
}

const parseQty = (v) => {
  const q = Number(v);
  if (!Number.isInteger(q) || q < 1 || q > 99) throw new HttpError(400, 'Quantity must be an integer between 1 and 99');
  return q;
};

router.get('/', wrap(async (req, res) => res.json(await present(req.user._id))));

// Add (or increase) an item
router.post(
  '/items',
  wrap(async (req, res) => {
    const { productId } = req.body || {};
    const quantity = parseQty(req.body?.quantity ?? 1);
    if (!mongoose.isValidObjectId(productId)) throw new HttpError(400, 'Invalid productId');
    const product = await Product.findById(productId);
    if (!product) throw new HttpError(404, 'Product not found');

    const cart = await getCart(req.user._id);
    const existing = cart.items.find((i) => i.product.equals(product._id));
    const newQty = (existing ? existing.quantity : 0) + quantity;
    if (newQty > product.stock) throw new HttpError(400, `Only ${product.stock} in stock`);
    if (existing) existing.quantity = newQty;
    else cart.items.push({ product: product._id, quantity });
    await cart.save();
    res.json(await present(req.user._id));
  })
);

// Set exact quantity
router.put(
  '/items/:productId',
  wrap(async (req, res) => {
    const quantity = parseQty(req.body?.quantity);
    const cart = await getCart(req.user._id);
    const item = cart.items.find((i) => i.product.equals(req.params.productId));
    if (!item) throw new HttpError(404, 'Item not in cart');
    const product = await Product.findById(item.product);
    if (product && quantity > product.stock) throw new HttpError(400, `Only ${product.stock} in stock`);
    item.quantity = quantity;
    await cart.save();
    res.json(await present(req.user._id));
  })
);

router.delete(
  '/items/:productId',
  wrap(async (req, res) => {
    const cart = await getCart(req.user._id);
    cart.items = cart.items.filter((i) => !i.product.equals(req.params.productId));
    await cart.save();
    res.json(await present(req.user._id));
  })
);

router.delete(
  '/',
  wrap(async (req, res) => {
    const cart = await getCart(req.user._id);
    cart.items = [];
    await cart.save();
    res.json(await present(req.user._id));
  })
);

module.exports = router;
