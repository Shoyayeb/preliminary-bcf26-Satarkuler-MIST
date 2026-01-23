const express = require('express');
const router = express.Router();
const locationModel = require('../models/locationModel');

const VALID_TYPES = ['PRODUCER', 'WAREHOUSE', 'RETAILER', 'HOSPITAL'];

router.post('/', async (req, res) => {
  try {
    const { name, type, city } = req.body;

    if (!name || !type || !city) {
      return res.status(400).json({ error: 'Missing required fields: name, type, city' });
    }

    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ error: `Invalid type. Must be one of: ${VALID_TYPES.join(', ')}` });
    }

    if (typeof name !== 'string' || typeof city !== 'string') {
      return res.status(400).json({ error: 'Invalid field types: name and city must be strings' });
    }

    const location = await locationModel.create({ name, type, city });
    res.status(201).json(location);
  } catch (error) {
    console.error('Error creating location:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const locations = await locationModel.findAll();
    res.status(200).json(locations);
  } catch (error) {
    console.error('Error listing locations:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
