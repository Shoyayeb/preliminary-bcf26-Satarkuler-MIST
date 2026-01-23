const express = require('express');
const app = require('./app');

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`FrostByte Logistics Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
