const express = require('express');
const router = express.Router();
const routeModel = require('../models/routeModel');
const locationModel = require('../models/locationModel');

router.post('/', async (req, res) => {
  try {
    const { fromLocationId, toLocationId, capacity, minShipment } = req.body;

    if (!fromLocationId || !toLocationId || capacity === undefined || minShipment === undefined) {
      return res.status(400).json({ error: 'Missing required fields: fromLocationId, toLocationId, capacity, minShipment' });
    }

    if (typeof capacity !== 'number' || capacity <= 0) {
      return res.status(400).json({ error: 'Invalid field: capacity must be a positive number' });
    }

    if (typeof minShipment !== 'number' || minShipment <= 0) {
      return res.status(400).json({ error: 'Invalid field: minShipment must be a positive number' });
    }

    if (minShipment > capacity) {
      return res.status(400).json({ error: 'Invalid field: minShipment must be <= capacity' });
    }

    const fromLocation = await locationModel.findById(fromLocationId);
    if (!fromLocation) {
      return res.status(404).json({ error: 'Source location (fromLocationId) not found' });
    }

    const toLocation = await locationModel.findById(toLocationId);
    if (!toLocation) {
      return res.status(404).json({ error: 'Destination location (toLocationId) not found' });
    }

    const route = await routeModel.create({ fromLocationId, toLocationId, capacity, minShipment });
    res.status(201).json(route);
  } catch (error) {
    console.error('Error creating route:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const routes = await routeModel.findAll();
    res.status(200).json(routes);
  } catch (error) {
    console.error('Error listing routes:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
