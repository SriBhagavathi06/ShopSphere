const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verifies the JWT and loads the CURRENT user from the DB, so role changes /
// deleted accounts take effect immediately (role is never trusted from the token).
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Authentication required' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: 'User no longer exists' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// Role guard: authorize('admin', 'sales') etc. Returns 403 for anyone else.
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Authentication required' });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: `Forbidden: requires role ${roles.join(' or ')}` });
  }
  next();
};

module.exports = { authenticate, authorize };
