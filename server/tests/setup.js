const { Pool } = require('pg');

// Create a new pool for each test file
const createPool = () => new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/frostbyte',
});

// Shared pool instance
let testPool = null;

const getPool = () => {
  if (!testPool) {
    testPool = createPool();
  }
  return testPool;
};

// Helper to clean all tables before tests
const cleanDatabase = async () => {
  const pool = getPool();
  await pool.query('DELETE FROM demands');
  await pool.query('DELETE FROM routes');
  await pool.query('DELETE FROM storage_units');
  await pool.query('DELETE FROM products');
  await pool.query('DELETE FROM locations');
};

// Helper to close connection pool
const closeDatabase = async () => {
  if (testPool) {
    await testPool.end();
    testPool = null;
  }
};

// Helper to create test data
const createTestLocation = async (data) => {
  const pool = getPool();
  const { name, type, city } = data;
  const result = await pool.query(
    'INSERT INTO locations (name, type, city) VALUES ($1, $2, $3) RETURNING id, name, type, city',
    [name, type, city]
  );
  return result.rows[0];
};

const createTestProduct = async (data) => {
  const pool = getPool();
  const { name, minTemperature, maxTemperature } = data;
  const result = await pool.query(
    'INSERT INTO products (name, min_temperature, max_temperature) VALUES ($1, $2, $3) RETURNING id, name, min_temperature as "minTemperature", max_temperature as "maxTemperature"',
    [name, minTemperature, maxTemperature]
  );
  return result.rows[0];
};

const createTestStorageUnit = async (data) => {
  const pool = getPool();
  const { locationId, minTemperature, maxTemperature, capacity } = data;
  const result = await pool.query(
    'INSERT INTO storage_units (location_id, min_temperature, max_temperature, capacity) VALUES ($1, $2, $3, $4) RETURNING id, location_id as "locationId", min_temperature as "minTemperature", max_temperature as "maxTemperature", capacity',
    [locationId, minTemperature, maxTemperature, capacity]
  );
  return result.rows[0];
};

const createTestRoute = async (data) => {
  const pool = getPool();
  const { fromLocationId, toLocationId, capacity, minShipment } = data;
  const result = await pool.query(
    'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4) RETURNING id, from_location_id as "fromLocationId", to_location_id as "toLocationId", capacity, min_shipment as "minShipment"',
    [fromLocationId, toLocationId, capacity, minShipment]
  );
  return result.rows[0];
};

const createTestDemand = async (data) => {
  const pool = getPool();
  const { locationId, productId, date, minQuantity, maxQuantity } = data;
  const result = await pool.query(
    'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5) RETURNING id, location_id as "locationId", product_id as "productId", date, min_quantity as "minQuantity", max_quantity as "maxQuantity"',
    [locationId, productId, date, minQuantity, maxQuantity]
  );
  const row = result.rows[0];
  if (row && row.date) {
    row.date = row.date.toISOString().split('T')[0];
  }
  return row;
};

module.exports = {
  getPool,
  cleanDatabase,
  closeDatabase,
  createTestLocation,
  createTestProduct,
  createTestStorageUnit,
  createTestRoute,
  createTestDemand,
};
