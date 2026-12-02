const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Product = require("../models/Product");

const DEMO_USERS = [
  {
    name: "Admin",
    email: "admin@example.com",
    password: "Admin@123",
    role: "admin",
  },
  {
    name: "Sam Sales",
    email: "sales@example.com",
    password: "Sales@123",
    role: "sales",
  },
  {
    name: "Uma User",
    email: "user@example.com",
    password: "User@123",
    role: "user",
  },
];

const DEMO_PRODUCTS = [
  {
    name: "Wireless Headphones",
    description: "Over-ear Bluetooth headphones with 30h battery.",
    price: 2499,
    category: "Electronics",
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
  },
  {
    name: "Smart Watch",
    description: "Fitness tracking watch with heart-rate monitor.",
    price: 3999,
    category: "Electronics",
    imageUrl:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
  },
  {
    name: "Portable Speaker",
    description: "Water-resistant speaker with deep bass.",
    price: 1799,
    category: "Electronics",
    imageUrl:
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600",
  },
  {
    name: "Cotton T-Shirt",
    description: "Soft 100% cotton crew-neck tee.",
    price: 499,
    category: "Fashion",
    imageUrl:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
  },
  {
    name: "Denim Jacket",
    description: "Classic fit denim jacket.",
    price: 1899,
    category: "Fashion",
    imageUrl: "https://images.unsplash.com/photo-1543076447-215ad9ba6923?w=600",
  },
  {
    name: "Running Shoes",
    description: "Lightweight breathable running shoes.",
    price: 2999,
    category: "Fashion",
    imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
  },
  {
    name: "Ceramic Mug Set",
    description: "Set of 4 handmade ceramic mugs.",
    price: 799,
    category: "Home",
    imageUrl:
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600",
  },
  {
    name: "Desk Lamp",
    description: "Adjustable LED desk lamp with dimmer.",
    price: 1199,
    category: "Home",
    imageUrl:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600",
  },
  {
    name: "Yoga Mat",
    description: "Non-slip 6mm yoga mat.",
    price: 899,
    category: "Sports",
    imageUrl:
      "https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=600",
  },
  {
    name: "Stainless Water Bottle",
    description: "Insulated 750ml bottle, keeps cold 24h.",
    price: 649,
    category: "Sports",
    imageUrl:
      "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600",
  },
  {
    name: "JavaScript: The Good Parts",
    description: "Classic programming book.",
    price: 550,
    category: "Books",
    imageUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600",
  },
  {
    name: "Notebook Pack",
    description: "Pack of 3 ruled notebooks.",
    price: 299,
    category: "Books",
    imageUrl:
      "https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=600",
  },
];

// Create demo users and update demo products.
async function seedDemo() {
  const byEmail = {};

  // Create demo users if they do not already exist.
  for (const u of DEMO_USERS) {
    let doc = await User.findOne({ email: u.email });

    if (!doc) {
      doc = await User.create({
        ...u,
        password: await bcrypt.hash(u.password, 10),
      });
    }

    byEmail[u.email] = doc;
  }

  const sellers = [
    byEmail["sales@example.com"]._id,
    byEmail["admin@example.com"]._id,
  ];

  // Update existing demo products or create them if missing.
  for (let i = 0; i < DEMO_PRODUCTS.length; i++) {
    const product = DEMO_PRODUCTS[i];

    const existingProduct = await Product.findOne({
      name: product.name,
    });

    const productData = {
      ...product,
      seller: sellers[i % 2],
    };

    if (existingProduct) {
      existingProduct.name = productData.name;
      existingProduct.description = productData.description;
      existingProduct.price = productData.price;
      existingProduct.category = productData.category;
      existingProduct.imageUrl = productData.imageUrl;
      await existingProduct.save();
    } else {
      await Product.create(productData);
    }
  }

  console.log("Demo data ready");
}

module.exports = { seedDemo, DEMO_USERS };
