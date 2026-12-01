const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Product = require('../models/Product');

const DEMO_USERS = [
  { name: 'Admin', email: 'admin@example.com', password: 'Admin@123', role: 'admin' },
  { name: 'Sam Sales', email: 'sales@example.com', password: 'Sales@123', role: 'sales' },
  { name: 'Uma User', email: 'user@example.com', password: 'User@123', role: 'user' },
];

const img = (slug) => `https://picsum.photos/seed/${slug}/600/450`;

const DEMO_PRODUCTS = [
  ['Wireless Headphones', 'Over-ear Bluetooth headphones with 30h battery.', 2499, 'Electronics', 'headphones'],
  ['Smart Watch', 'Fitness tracking watch with heart-rate monitor.', 3999, 'Electronics', 'watch'],
  ['Portable Speaker', 'Water-resistant speaker with deep bass.', 1799, 'Electronics', 'speaker'],
  ['Cotton T-Shirt', 'Soft 100% cotton crew-neck tee.', 499, 'Fashion', 'tshirt'],
  ['Denim Jacket', 'Classic fit denim jacket.', 1899, 'Fashion', 'jacket'],
  ['Running Shoes', 'Lightweight breathable running shoes.', 2999, 'Fashion', 'shoes'],
  ['Ceramic Mug Set', 'Set of 4 handmade ceramic mugs.', 799, 'Home', 'mugs'],
  ['Desk Lamp', 'Adjustable LED desk lamp with dimmer.', 1199, 'Home', 'lamp'],
  ['Yoga Mat', 'Non-slip 6mm yoga mat.', 899, 'Sports', 'yoga'],
  ['Stainless Water Bottle', 'Insulated 750ml bottle, keeps cold 24h.', 649, 'Sports', 'bottle'],
  ['JavaScript: The Good Parts', 'Classic programming book.', 550, 'Books', 'book'],
  ['Notebook Pack', 'Pack of 3 ruled notebooks.', 299, 'Books', 'notebook'],
];

// Idempotent: safe to run on every startup.
async function seedDemo() {
  const byEmail = {};
  for (const u of DEMO_USERS) {
    let doc = await User.findOne({ email: u.email });
    if (!doc) doc = await User.create({ ...u, password: await bcrypt.hash(u.password, 10) });
    byEmail[u.email] = doc;
  }
  if ((await Product.countDocuments()) === 0) {
    const sellers = [byEmail['sales@example.com']._id, byEmail['admin@example.com']._id];
    await Product.insertMany(
      DEMO_PRODUCTS.map(([name, description, price, category, slug], i) => ({
        name, description, price, category, imageUrl: img(slug), stock: 50, seller: sellers[i % 2 === 0 ? 0 : 1],
      }))
    );
  }
  console.log('Demo data ready');
}

module.exports = { seedDemo, DEMO_USERS };
