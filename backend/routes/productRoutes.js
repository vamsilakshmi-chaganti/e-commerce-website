const express = require('express');
const router = express.Router();
const Joi = require('joi');
const Product = require('../models/product');

const productSchema = Joi.object({
  name: Joi.string().min(1).max(200).required(),
  price: Joi.number().precision(2).min(0).required(),
  description: Joi.string().allow('', null),
  image: Joi.string().uri().allow('', null),
  category: Joi.string().allow('', null),
  stock: Joi.number().integer().min(0).default(0),
});

// GET /api/products - list all products
router.get('/', async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/:id - get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: 'Invalid product id' });
  }
});

// POST /api/products - create a product
router.post('/', async (req, res) => {
  const { error, value } = productSchema.validate(req.body, { stripUnknown: true });
  if (error) return res.status(400).json({ error: 'Validation failed', details: error.details });

  try {
    const product = new Product(value);
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: 'Failed to create product', details: err.message });
  }
});

// PUT /api/products/:id - update a product
router.put('/:id', async (req, res) => {
  const { error, value } = productSchema.validate(req.body, { stripUnknown: true });
  if (error) return res.status(400).json({ error: 'Validation failed', details: error.details });

  try {
    const product = await Product.findByIdAndUpdate(req.params.id, value, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: 'Failed to update product', details: err.message });
  }
});

// DELETE /api/products/:id - delete a product
router.delete('/:id', async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: 'Failed to delete product', details: err.message });
  }
});

module.exports = router;