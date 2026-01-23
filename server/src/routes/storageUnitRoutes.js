const express = require('express');
const router = express.Router();
const storageUnitModel = require('../models/storageUnitModel');
const locationModel = require('../models/locationModel');

router.post('/', async (req, res) => {
  try {
    const { locationId, minTemperature, maxTemperature, capacity } = req.body;

    if (!locationId || minTemperature === undefined || maxTemperature === undefined || capacity === undefined) {
      return res.status(400).json({ error: 'Missing required fields: locationId, minTemperature, maxTemperature, capacity' });
    }

    if (typeof minTemperature !== 'number' || typeof maxTemperature !== 'number') {
      return res.status(400).json({ error: 'Invalid field types: minTemperature and maxTemperature must be numbers' });
    }

    if (typeof capacity !== 'number' || capacity <= 0) {
      return res.status(400).json({ error: 'Invalid field: capacity must be a positive number' });
    }

    if (minTemperature > maxTemperature) {
      return res.status(400).json({ error: 'Invalid temperature range: minTemperature must be <= maxTemperature' });
    }

    const location = await locationModel.findById(locationId);
    if (!location) {
      return res.status(404).json({ error: 'Location not found' });
    }

    if (location.type !== 'WAREHOUSE') {
      return res.status(400).json({ error: 'Storage units can only be created at WAREHOUSE locations' });
    }

    const storageUnit = await storageUnitModel.create({ locationId, minTemperature, maxTemperature, capacity });
    res.status(201).json(storageUnit);
  } catch (error) {
    console.error('Error creating storage unit:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const storageUnits = await storageUnitModel.findAll();
    res.status(200).json(storageUnits);
  } catch (error) {
    console.error('Error listing storage units:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
