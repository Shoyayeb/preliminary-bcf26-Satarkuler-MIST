const express = require('express');
const router = express.Router();
const productModel = require('../models/productModel');

router.post('/', async (req, res) => {
  try {
    const { name, minTemperature, maxTemperature } = req.body;

    if (!name || minTemperature === undefined || maxTemperature === undefined) {
      return res.status(400).json({ error: 'Missing required fields: name, minTemperature, maxTemperature' });
    }

    if (typeof name !== 'string') {
      return res.status(400).json({ error: 'Invalid field type: name must be a string' });
    }

    if (typeof minTemperature !== 'number' || typeof maxTemperature !== 'number') {
      return res.status(400).json({ error: 'Invalid field types: minTemperature and maxTemperature must be numbers' });
    }

    if (minTemperature > maxTemperature) {
      return res.status(400).json({ error: 'Invalid temperature range: minTemperature must be <= maxTemperature' });
    }

    const product = await productModel.create({ name, minTemperature, maxTemperature });
    res.status(201).json(product);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const products = await productModel.findAll();
    res.status(200).json(products);
  } catch (error) {
    console.error('Error listing products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
