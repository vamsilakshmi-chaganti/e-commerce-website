const express = require('express');
const router = express.Router();
const Order = require('../models/order');
const mongoose = require('mongoose');

// POST /api/orders - create an order
router.post('/', async (req, res) => {
  try {
    const { items, subtotal, gst, total, shipping, paymentMethod } = req.body;
    // Server-side API key check for writes
    if (process.env.API_KEY) {
      const apiKey = req.header('x-api-key');
      if (!apiKey || apiKey !== process.env.API_KEY) return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'No items' });
    if (typeof subtotal !== 'number' || typeof gst !== 'number' || typeof total !== 'number') return res.status(400).json({ error: 'Invalid totals' });
    if (!shipping || !shipping.name || !shipping.address1) return res.status(400).json({ error: 'Invalid shipping' });

    const order = new Order({ items, subtotal, gst, total, shipping, paymentMethod });
    const savedOrder = await order.save();

    // create payment info for UPI/CARD (stub)
    let payment = null;
    if (paymentMethod === 'UPI') {
      const vpa = process.env.UPI_MERCHANT_VPA || 'test@upi';
      const note = `Order ${savedOrder._id}`;
      const amount = savedOrder.total;
      const uri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent('Shop')}&am=${encodeURIComponent(amount)}&cu=INR&tn=${encodeURIComponent(note)}`;
      payment = { method: 'UPI', qrData: uri };
    } else if (paymentMethod === 'CARD') {
      payment = { method: 'CARD', qrData: `https://example.com/pay/${savedOrder._id}` };
    }

    return res.status(201).json({ id: savedOrder._id, payment });
  } catch (err) {
    console.error('Order creation failed', err);
    return res.status(500).json({ error: 'Order creation failed' });
  }
});

// GET /api/orders/:id - fetch order (public)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // If MongoDB is unavailable, check the in-memory fallback first
    if (id && id.toString().startsWith('local_')) {
      const local = inMemoryOrders.find(o => o._id === id);
      if (local) return res.json(local);
      return res.status(404).json({ error: 'Not found' });
    }

    const order = await Order.findById(id).lean();
    if (!order) return res.status(404).json({ error: 'Not found' });
    return res.json(order);
  } catch (e) {
    console.error('Fetch order failed', e);
    return res.status(500).json({ error: 'Fetch failed' });
  }
});

module.exports = router;
