const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema({
  id: String,
  name: String,
  price: Number,
  quantity: Number,
});

const OrderSchema = new mongoose.Schema({
  items: [OrderItemSchema],
  subtotal: Number,
  gst: Number,
  total: Number,
  paymentMethod: String,
  shipping: {
    name: String,
    address1: String,
    address2: String,
    city: String,
    state: String,
    pincode: String,
    phone: String,
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Order', OrderSchema);
