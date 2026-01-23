const express = require('express');
const router = express.Router();
const locationModel = require('../models/locationModel');
const productModel = require('../models/productModel');
const storageUnitModel = require('../models/storageUnitModel');
const routeModel = require('../models/routeModel');
const demandModel = require('../models/demandModel');
const networkValidationService = require('../services/networkValidationService');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

router.get('/summary', async (req, res) => {
  try {
    const [locations, products, storageUnits, routes, demands] = await Promise.all([
      locationModel.findAll(),
      productModel.findAll(),
      storageUnitModel.findAll(),
      routeModel.findAll(),
      demandModel.findAll(),
    ]);

    res.status(200).json({
      locations,
      products,
      storageUnits,
      routes,
      demands,
    });
  } catch (error) {
    console.error('Error getting network summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/validate', async (req, res) => {
  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ error: 'Missing required field: date' });
    }

    if (!DATE_REGEX.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    const result = await networkValidationService.validateNetwork(date);
    res.status(200).json(result);
  } catch (error) {
    console.error('Error validating network:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
