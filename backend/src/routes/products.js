const router = require('express').Router();
const multer = require('multer');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { authenticate, authorize } = require('../middleware/auth');
const { wrap, HttpError } = require('../middleware/error');
const { uploadBuffer, deleteImage } = require('../utils/cloudinary');

// Memory storage: the file never touches the server disk, it is streamed to Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    /^image\/(jpe?g|png|webp|gif)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, 'Only JPG, PNG, WEBP or GIF images are allowed')),
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const staff = [authenticate, authorize('admin', 'sales')];

// ---------- Public ----------

// GET /api/products?q=&category=&minPrice=&maxPrice=&sort=&page=&limit=
router.get(
  '/',
  wrap(async (req, res) => {
    const { q, category, minPrice, maxPrice, sort } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

    const filter = {};
    if (q && typeof q === 'string') {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { category: rx }];
    }
    if (category && typeof category === 'string') filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '' && !isNaN(minPrice)) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '' && !isNaN(maxPrice)) filter.price.$lte = Number(maxPrice);
      if (!Object.keys(filter.price).length) delete filter.price;
    }

    const sortMap = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      newest: { createdAt: -1 },
      name: { name: 1 },
    };
    const sortBy = sortMap[sort] || sortMap.newest;

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sortBy).skip((page - 1) * limit).limit(limit).populate('seller', 'name'),
      Product.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
  })
);

router.get(
  '/categories',
  wrap(async (req, res) => {
    const categories = await Product.distinct('category');
    res.json(categories.sort());
  })
);

// Products owned by the logged-in staff member (admin sees all).
router.get(
  '/mine',
  ...staff,
  wrap(async (req, res) => {
    const filter = req.user.role === 'admin' ? {} : { seller: req.user._id };
    const items = await Product.find(filter).sort({ createdAt: -1 }).populate('seller', 'name');
    res.json({ items });
  })
);

router.get(
  '/:id',
  wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Product not found');
    const product = await Product.findById(req.params.id).populate('seller', 'name');
    if (!product) throw new HttpError(404, 'Product not found');
    res.json(product);
  })
);

// ---------- Protected ----------

function readFields(body, { partial = false } = {}) {
  const out = {};
  const { name, description, price, category, stock } = body || {};
  if (!partial || name !== undefined) {
    if (!name || !String(name).trim()) throw new HttpError(400, 'Name is required');
    out.name = String(name).trim();
  }
  if (!partial || category !== undefined) {
    if (!category || !String(category).trim()) throw new HttpError(400, 'Category is required');
    out.category = String(category).trim();
  }
  if (!partial || price !== undefined) {
    const p = Number(price);
    if (price === undefined || price === '' || isNaN(p) || p < 0) throw new HttpError(400, 'Valid price is required');
    out.price = p;
  }
  if (description !== undefined) out.description = String(description);
  if (stock !== undefined && stock !== '') {
    const s = Number(stock);
    if (isNaN(s) || s < 0 || !Number.isInteger(s)) throw new HttpError(400, 'Stock must be a non-negative integer');
    out.stock = s;
  }
  return out;
}

router.post(
  '/',
  ...staff,
  upload.single('image'),
  wrap(async (req, res) => {
    const fields = readFields(req.body);
    if (req.file) {
      const { url, publicId } = await uploadBuffer(req.file.buffer);
      fields.imageUrl = url;
      fields.imagePublicId = publicId;
    }
    // Owner is always the caller - a client-supplied seller field is ignored.
    const product = await Product.create({ ...fields, seller: req.user._id });
    res.status(201).json(product);
  })
);

// Ownership check: admin can touch anything, sales only their own products.
async function loadOwned(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Product not found');
  const product = await Product.findById(req.params.id);
  if (!product) throw new HttpError(404, 'Product not found');
  if (req.user.role !== 'admin' && !product.seller.equals(req.user._id)) {
    throw new HttpError(403, 'Forbidden: you can only modify your own products');
  }
  return product;
}

router.put(
  '/:id',
  ...staff,
  upload.single('image'),
  wrap(async (req, res) => {
    const product = await loadOwned(req);
    Object.assign(product, readFields(req.body, { partial: true }));
    if (req.file) {
      const { url, publicId } = await uploadBuffer(req.file.buffer);
      const oldId = product.imagePublicId;
      product.imageUrl = url;
      product.imagePublicId = publicId;
      await product.save();
      deleteImage(oldId);
    } else {
      await product.save();
    }
    res.json(product);
  })
);

router.delete(
  '/:id',
  ...staff,
  wrap(async (req, res) => {
    const product = await loadOwned(req);
    await product.deleteOne();
    deleteImage(product.imagePublicId);
    res.json({ message: 'Product deleted' });
  })
);

module.exports = router;
