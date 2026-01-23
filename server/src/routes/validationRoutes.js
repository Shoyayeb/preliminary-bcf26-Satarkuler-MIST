const express = require('express');
const router = express.Router();
const temperatureValidationService = require('../services/temperatureValidationService');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

router.post('/validate', async (req, res) => {
  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ error: 'Missing required field: date' });
    }

    if (!DATE_REGEX.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' });
    }

    const result = await temperatureValidationService.validateTemperature(date);
    res.status(200).json(result);
  } catch (error) {
    console.error('Error validating temperature:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
