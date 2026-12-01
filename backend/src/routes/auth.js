const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { wrap, HttpError } = require('../middleware/error');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// Public registration ALWAYS creates a plain "user". Only an admin can change roles.
router.post(
  '/register',
  wrap(async (req, res) => {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) throw new HttpError(400, 'name, email and password are required');
    if (typeof email !== 'string' || !EMAIL_RE.test(email)) throw new HttpError(400, 'Invalid email');
    if (typeof password !== 'string' || password.length < 6)
      throw new HttpError(400, 'Password must be at least 6 characters');

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) throw new HttpError(409, 'Email already registered');

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: String(name), email, password: hash, role: 'user' });
    res.status(201).json({ token: signToken(user), user: user.toSafeJSON() });
  })
);

router.post(
  '/login',
  wrap(async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string')
      throw new HttpError(400, 'email and password are required');

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    const ok = user && (await bcrypt.compare(password, user.password));
    if (!ok) throw new HttpError(401, 'Invalid email or password');

    res.json({ token: signToken(user), user: user.toSafeJSON() });
  })
);

router.get('/me', authenticate, (req, res) => res.json({ user: req.user.toSafeJSON() }));

module.exports = router;
