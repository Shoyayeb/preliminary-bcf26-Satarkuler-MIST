const express = require('express');
const router = express.Router();
const demandModel = require('../models/demandModel');
const locationModel = require('../models/locationModel');
const productModel = require('../models/productModel');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

router.post('/', async (req, res) => {
  try {
    const { locationId, productId, date, minQuantity, maxQuantity } = req.body;

    if (!locationId || !productId || !date || minQuantity === undefined || maxQuantity === undefined) {
      return res.status(400).json({ error: 'Missing required fields: locationId, productId, date, minQuantity, maxQuantity' });
    }

    if (!DATE_REGEX.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    if (typeof minQuantity !== 'number' || minQuantity <= 0) {
      return res.status(400).json({ error: 'Invalid field: minQuantity must be a positive number' });
    }

    if (typeof maxQuantity !== 'number' || maxQuantity <= 0) {
      return res.status(400).json({ error: 'Invalid field: maxQuantity must be a positive number' });
    }

    if (minQuantity > maxQuantity) {
      return res.status(400).json({ error: 'Invalid quantity range: minQuantity must be <= maxQuantity' });
    }

    const location = await locationModel.findById(locationId);
    if (!location) {
      return res.status(404).json({ error: 'Location not found' });
    }

    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const demand = await demandModel.create({ locationId, productId, date, minQuantity, maxQuantity });
    res.status(201).json(demand);
  } catch (error) {
    console.error('Error creating demand:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const demands = await demandModel.findAll();
    res.status(200).json(demands);
  } catch (error) {
    console.error('Error listing demands:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
