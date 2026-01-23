const express = require('express');

// Import routes
const locationRoutes = require('./routes/locationRoutes');
const productRoutes = require('./routes/productRoutes');
const storageUnitRoutes = require('./routes/storageUnitRoutes');
const routeRoutes = require('./routes/routeRoutes');
const demandRoutes = require('./routes/demandRoutes');
const networkRoutes = require('./routes/networkRoutes');
const validationRoutes = require('./routes/validationRoutes');

const app = express();

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/locations', locationRoutes);
app.use('/products', productRoutes);
app.use('/storage-units', storageUnitRoutes);
app.use('/routes', routeRoutes);
app.use('/demands', demandRoutes);
app.use('/network', networkRoutes);
app.use('/temps', validationRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

module.exports = app;
