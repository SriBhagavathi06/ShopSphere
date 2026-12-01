// Integration tests. Needs a MongoDB reachable at TEST_MONGO_URI
// (default mongodb://127.0.0.1:27017/shopsphere_test). Run: npm test
process.env.JWT_SECRET = 'test-secret';
process.env.RAZORPAY_KEY_ID = 'rzp_test_dummy';
process.env.RAZORPAY_KEY_SECRET = 'dummy_secret';
process.env.RAZORPAY_MOCK = 'true';
process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const mongoose = require('mongoose');
const app = require('../src/app');
const { seedDemo } = require('../src/utils/seed');

let server, base;
const tokens = {};

async function api(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, body: json };
}

before(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/shopsphere_test');
  await mongoose.connection.dropDatabase();
  await seedDemo();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  const creds = {
    admin: ['admin@example.com', 'Admin@123'],
    sales: ['sales@example.com', 'Sales@123'],
    user: ['user@example.com', 'User@123'],
  };
  for (const [role, [email, password]] of Object.entries(creds)) {
    const r = await api('POST', '/api/auth/login', { body: { email, password } });
    assert.equal(r.status, 200);
    tokens[role] = r.body.token;
  }
});

after(async () => {
  server.close();
  await mongoose.disconnect();
});

test('passwords are stored hashed, never plain', async () => {
  const User = require('../src/models/User');
  const u = await User.findOne({ email: 'user@example.com' }).select('+password');
  assert.ok(u.password.startsWith('$2'));
  assert.notEqual(u.password, 'User@123');
});

test('register always yields role=user, even if role is sent', async () => {
  const r = await api('POST', '/api/auth/register', {
    body: { name: 'Eve', email: 'eve@example.com', password: 'secret1', role: 'admin' },
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.user.role, 'user');
  assert.equal((await api('POST', '/api/auth/register', { body: { name: 'E', email: 'eve@example.com', password: 'secret1' } })).status, 409);
});

test('login rejects wrong password; protected routes need a token', async () => {
  assert.equal((await api('POST', '/api/auth/login', { body: { email: 'user@example.com', password: 'nope' } })).status, 401);
  assert.equal((await api('GET', '/api/cart')).status, 401);
  assert.equal((await api('GET', '/api/cart', { token: 'garbage' })).status, 401);
});

test('RBAC: admin-only routes reject sales and user with 403', async () => {
  for (const role of ['sales', 'user']) {
    assert.equal((await api('GET', '/api/admin/stats', { token: tokens[role] })).status, 403);
    assert.equal((await api('GET', '/api/admin/users', { token: tokens[role] })).status, 403);
    assert.equal((await api('GET', '/api/orders', { token: tokens[role] })).status, 403);
  }
  assert.equal((await api('GET', '/api/admin/stats', { token: tokens.admin })).status, 200);
});

test('RBAC: plain users cannot create products; sales/admin can', async () => {
  const body = { name: 'X', price: 10, category: 'Test' };
  assert.equal((await api('POST', '/api/products', { token: tokens.user, body })).status, 403);
  assert.equal((await api('POST', '/api/products', { body })).status, 401);
  assert.equal((await api('POST', '/api/products', { token: tokens.sales, body })).status, 201);
});

test('RBAC: sales can only edit/delete their OWN products; admin can edit any', async () => {
  const list = (await api('GET', '/api/products?limit=50')).body.items;
  const User = require('../src/models/User');
  const sales = await User.findOne({ email: 'sales@example.com' });
  const mine = list.find((p) => String(p.seller._id) === String(sales._id));
  const notMine = list.find((p) => String(p.seller._id) !== String(sales._id));
  assert.ok(mine && notMine);

  const put = (id, token) => fetch(`${base}/api/products/${id}`, {
    method: 'PUT', headers: { Authorization: `Bearer ${token}` },
    body: (() => { const f = new FormData(); f.append('price', '123'); return f; })(),
  });
  assert.equal((await put(notMine._id, tokens.sales)).status, 403);
  assert.equal((await put(mine._id, tokens.sales)).status, 200);
  assert.equal((await put(mine._id, tokens.admin)).status, 200);
  assert.equal((await api('DELETE', `/api/products/${notMine._id}`, { token: tokens.sales })).status, 403);
  assert.equal((await api('DELETE', `/api/products/${notMine._id}`, { token: tokens.user })).status, 403);
});

test('image upload without Cloudinary config fails cleanly (no file stored locally)', async () => {
  const f = new FormData();
  f.append('name', 'Pic'); f.append('price', '5'); f.append('category', 'T');
  f.append('image', new Blob([Buffer.from('fakepng')], { type: 'image/png' }), 'a.png');
  const r = await fetch(`${base}/api/products`, { method: 'POST', headers: { Authorization: `Bearer ${tokens.sales}` }, body: f });
  assert.equal(r.status, 500);
});

test('search and filters: keyword, category, price range', async () => {
  const kw = (await api('GET', '/api/products?q=headphones')).body;
  assert.ok(kw.items.length >= 1 && /headphones/i.test(kw.items[0].name));
  const cat = (await api('GET', '/api/products?category=fashion')).body;
  assert.ok(cat.items.length >= 1 && cat.items.every((p) => p.category === 'Fashion'));
  const range = (await api('GET', '/api/products?minPrice=500&maxPrice=1000')).body;
  assert.ok(range.items.every((p) => p.price >= 500 && p.price <= 1000));
  assert.ok((await api('GET', '/api/products/categories')).body.includes('Books'));
});

test('cart & wishlist: only shoppers; quantity + count work', async () => {
  assert.equal((await api('GET', '/api/cart', { token: tokens.sales })).status, 403);
  assert.equal((await api('GET', '/api/wishlist', { token: tokens.admin })).status, 403);

  const p = (await api('GET', '/api/products?limit=2')).body.items;
  let r = await api('POST', '/api/cart/items', { token: tokens.user, body: { productId: p[0]._id, quantity: 2 } });
  assert.equal(r.status, 200); assert.equal(r.body.count, 2);
  r = await api('POST', '/api/cart/items', { token: tokens.user, body: { productId: p[1]._id } });
  assert.equal(r.body.count, 3);
  r = await api('PUT', `/api/cart/items/${p[0]._id}`, { token: tokens.user, body: { quantity: 1 } });
  assert.equal(r.body.count, 2);
  assert.equal((await api('PUT', `/api/cart/items/${p[0]._id}`, { token: tokens.user, body: { quantity: 0 } })).status, 400);
  r = await api('DELETE', `/api/cart/items/${p[1]._id}`, { token: tokens.user });
  assert.equal(r.body.count, 1);

  r = await api('POST', `/api/wishlist/${p[0]._id}`, { token: tokens.user });
  assert.deepEqual(r.body.ids, [p[0]._id]);
  r = await api('DELETE', `/api/wishlist/${p[0]._id}`, { token: tokens.user });
  assert.deepEqual(r.body.ids, []);
});

test('payments: forged signature is rejected; valid signature creates a real order', async () => {
  const Product = require('../src/models/Product');
  const before = (await api('GET', '/api/cart', { token: tokens.user })).body;
  assert.ok(before.count >= 1);
  const item = before.items[0];
  const stockBefore = (await Product.findById(item.product._id)).stock;

  const created = await api('POST', '/api/payments/create-order', { token: tokens.user });
  assert.equal(created.status, 201);
  assert.equal(created.body.amount, Math.round(before.total * 100));

  // pending orders are not visible in history
  assert.equal((await api('GET', '/api/orders/mine', { token: tokens.user })).body.orders.length, 0);

  const rzpOrder = created.body.razorpayOrderId;
  const bad = await api('POST', '/api/payments/verify', {
    token: tokens.user,
    body: { razorpay_order_id: rzpOrder, razorpay_payment_id: 'pay_fake', razorpay_signature: 'f'.repeat(64) },
  });
  assert.equal(bad.status, 400);
  assert.equal((await api('GET', '/api/orders/mine', { token: tokens.user })).body.orders.length, 0);
  assert.ok((await api('GET', '/api/cart', { token: tokens.user })).body.count >= 1, 'cart untouched after failed verify');

  const payId = 'pay_test123';
  const sig = crypto.createHmac('sha256', 'dummy_secret').update(`${rzpOrder}|${payId}`).digest('hex');
  const ok = await api('POST', '/api/payments/verify', {
    token: tokens.user,
    body: { razorpay_order_id: rzpOrder, razorpay_payment_id: payId, razorpay_signature: sig },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.order.status, 'paid');

  // replay must not double-decrement stock
  await api('POST', '/api/payments/verify', {
    token: tokens.user,
    body: { razorpay_order_id: rzpOrder, razorpay_payment_id: payId, razorpay_signature: sig },
  });
  const stockAfter = (await Product.findById(item.product._id)).stock;
  assert.equal(stockBefore - item.quantity, stockAfter);

  assert.equal((await api('GET', '/api/cart', { token: tokens.user })).body.count, 0);
  const hist = (await api('GET', '/api/orders/mine', { token: tokens.user })).body.orders;
  assert.equal(hist.length, 1);

  // another user cannot verify this order
  const eve = (await api('POST', '/api/auth/login', { body: { email: 'eve@example.com', password: 'secret1' } })).body.token;
  assert.equal((await api('POST', '/api/payments/verify', {
    token: eve, body: { razorpay_order_id: rzpOrder, razorpay_payment_id: payId, razorpay_signature: sig },
  })).status, 404);
});

test('order dashboards: seller sees only own items, admin sees all + stats', async () => {
  const Order = require('../src/models/Order');
  const User = require('../src/models/User');
  const sales = await User.findOne({ email: 'sales@example.com' });

  const s = (await api('GET', '/api/orders/seller', { token: tokens.sales })).body.orders;
  const o = (await Order.find({ status: 'paid' }))[0];
  const expectedMine = o.items.filter((i) => String(i.seller) === String(sales._id));
  if (expectedMine.length) {
    assert.equal(s.length, 1);
    assert.equal(s[0].items.length, expectedMine.length);
    assert.ok(s[0].items.every((i) => String(i.seller) === String(sales._id)));
  } else {
    assert.equal(s.length, 0);
  }
  assert.equal((await api('GET', '/api/orders/seller', { token: tokens.user })).status, 403);

  const all = (await api('GET', '/api/orders', { token: tokens.admin })).body.orders;
  assert.equal(all.length, 1);
  const st = (await api('GET', '/api/admin/stats', { token: tokens.admin })).body;
  assert.equal(st.totalOrders, 1);
  assert.equal(st.totalSales, all[0].totalAmount);

  const upd = await api('PATCH', `/api/orders/${all[0]._id}/status`, { token: tokens.admin, body: { status: 'shipped' } });
  assert.equal(upd.body.order.status, 'shipped');
  assert.equal((await api('PATCH', `/api/orders/${all[0]._id}/status`, { token: tokens.sales, body: { status: 'shipped' } })).status, 403);
});

test('admin user management: role change is enforced immediately; no self-demotion', async () => {
  const users = (await api('GET', '/api/admin/users', { token: tokens.admin })).body.users;
  const eve = users.find((u) => u.email === 'eve@example.com');
  const admin = users.find((u) => u.email === 'admin@example.com');

  assert.equal((await api('PATCH', `/api/admin/users/${admin.id}/role`, { token: tokens.admin, body: { role: 'user' } })).status, 400);
  assert.equal((await api('PATCH', `/api/admin/users/${eve.id}/role`, { token: tokens.admin, body: { role: 'superuser' } })).status, 400);

  const eveToken = (await api('POST', '/api/auth/login', { body: { email: 'eve@example.com', password: 'secret1' } })).body.token;
  assert.equal((await api('GET', '/api/orders/seller', { token: eveToken })).status, 403);
  assert.equal((await api('PATCH', `/api/admin/users/${eve.id}/role`, { token: tokens.admin, body: { role: 'sales' } })).status, 200);
  assert.equal((await api('GET', '/api/orders/seller', { token: eveToken })).status, 200); // old token, new role
  assert.equal((await api('DELETE', `/api/admin/users/${admin.id}`, { token: tokens.admin })).status, 400);
  assert.equal((await api('DELETE', `/api/admin/users/${eve.id}`, { token: tokens.admin })).status, 200);
});
