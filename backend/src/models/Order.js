const mongoose = require('mongoose');

// Items are snapshots so order history survives product edits/deletes.
const orderItemSchema = new mongoose.Schema(
  {
    _id: false,
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: String,
    price: Number,
    quantity: Number,
    imageUrl: String,
  }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [orderItemSchema],
    totalAmount: { type: Number, required: true }, // in INR
    status: {
      type: String,
      enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    razorpayOrderId: { type: String, index: true },
    razorpayPaymentId: String,
    paidAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
