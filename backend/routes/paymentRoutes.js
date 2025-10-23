const express = require('express');
const router = express.Router();

// POST /api/payments/create - stub for creating a payment order
router.post('/create', async (req, res) => {
  try {
    // In production integrate with Razorpay/Stripe etc.
    // Here we return a fake payment object for frontend to simulate client-side payment flow
    const id = `pay_${Math.random().toString(36).slice(2, 10)}`;
    return res.json({ success: true, paymentId: id, provider: 'stub' });
  } catch (e) {
    console.error('Payment stub error', e);
    return res.status(500).json({ error: 'payment_error' });
  }
});

module.exports = router;
