const request = require('supertest');
const app = require('../src/app');
const { getPool, closeDatabase } = require('./setup');

describe('POST /temps/validate - Temperature Validation', () => {
  let pool;
  let locationIds = {};
  let productIds = {};

  beforeAll(async () => {
    pool = getPool();
    // Clean up test data
    await pool.query('DELETE FROM demands');
    await pool.query('DELETE FROM routes');
    await pool.query('DELETE FROM storage_units');
    await pool.query('DELETE FROM products');
    await pool.query('DELETE FROM locations');

    // Create test locations
    const producer = await pool.query(
      "INSERT INTO locations (name, type, city) VALUES ('Test Farm', 'PRODUCER', 'Dhaka') RETURNING id"
    );
    locationIds.producer = producer.rows[0].id;

    const warehouse1 = await pool.query(
      "INSERT INTO locations (name, type, city) VALUES ('Cold Warehouse', 'WAREHOUSE', 'Dhaka') RETURNING id"
    );
    locationIds.warehouse1 = warehouse1.rows[0].id;

    const warehouse2 = await pool.query(
      "INSERT INTO locations (name, type, city) VALUES ('Frozen Only Warehouse', 'WAREHOUSE', 'Khulna') RETURNING id"
    );
    locationIds.warehouse2 = warehouse2.rows[0].id;

    const retailer = await pool.query(
      "INSERT INTO locations (name, type, city) VALUES ('Test Retailer', 'RETAILER', 'Dhaka') RETURNING id"
    );
    locationIds.retailer = retailer.rows[0].id;

    const hospital = await pool.query(
      "INSERT INTO locations (name, type, city) VALUES ('Test Hospital', 'HOSPITAL', 'Dhaka') RETURNING id"
    );
    locationIds.hospital = hospital.rows[0].id;

    // Create products
    // Fresh milk: needs 2-6°C (cold storage)
    const freshMilk = await pool.query(
      'INSERT INTO products (name, min_temperature, max_temperature) VALUES ($1, $2, $3) RETURNING id',
      ['Fresh Milk', 2, 6]
    );
    productIds.freshMilk = freshMilk.rows[0].id;

    // Frozen vaccine: needs -20 to -10°C (deep frozen)
    const frozenVaccine = await pool.query(
      'INSERT INTO products (name, min_temperature, max_temperature) VALUES ($1, $2, $3) RETURNING id',
      ['Frozen Vaccine', -20, -10]
    );
    productIds.frozenVaccine = frozenVaccine.rows[0].id;

    // Ice cream: needs -18 to -5°C (frozen)
    const iceCream = await pool.query(
      'INSERT INTO products (name, min_temperature, max_temperature) VALUES ($1, $2, $3) RETURNING id',
      ['Ice Cream', -18, -5]
    );
    productIds.iceCream = iceCream.rows[0].id;

    // Create storage units
    // Warehouse1 has both cold and frozen storage
    await pool.query(
      'INSERT INTO storage_units (location_id, min_temperature, max_temperature, capacity) VALUES ($1, $2, $3, $4)',
      [locationIds.warehouse1, 0, 10, 200] // Cold storage: 0°C to 10°C
    );
    await pool.query(
      'INSERT INTO storage_units (location_id, min_temperature, max_temperature, capacity) VALUES ($1, $2, $3, $4)',
      [locationIds.warehouse1, -25, -5, 300] // Frozen storage: -25°C to -5°C
    );

    // Warehouse2 only has frozen storage (no cold)
    await pool.query(
      'INSERT INTO storage_units (location_id, min_temperature, max_temperature, capacity) VALUES ($1, $2, $3, $4)',
      [locationIds.warehouse2, -25, -10, 200] // Deep frozen only
    );

    // Create routes
    // Producer -> Warehouse1
    await pool.query(
      'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4)',
      [locationIds.producer, locationIds.warehouse1, 300, 50]
    );

    // Producer -> Warehouse2
    await pool.query(
      'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4)',
      [locationIds.producer, locationIds.warehouse2, 200, 30]
    );

    // Warehouse1 -> Retailer
    await pool.query(
      'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4)',
      [locationIds.warehouse1, locationIds.retailer, 150, 20]
    );

    // Warehouse1 -> Hospital
    await pool.query(
      'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4)',
      [locationIds.warehouse1, locationIds.hospital, 100, 25]
    );

    // Warehouse2 -> Hospital (only frozen route)
    await pool.query(
      'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4)',
      [locationIds.warehouse2, locationIds.hospital, 80, 15]
    );
  });

  afterAll(async () => {
    // Clean up
    await pool.query('DELETE FROM demands');
    await pool.query('DELETE FROM routes');
    await pool.query('DELETE FROM storage_units');
    await pool.query('DELETE FROM products');
    await pool.query('DELETE FROM locations');
    await closeDatabase();
  });

  beforeEach(async () => {
    // Clear demands before each test
    await pool.query('DELETE FROM demands');
  });

  describe('Valid Temperature Scenarios', () => {
    test('should return valid=true when no demands exist for the date', async () => {
      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-01' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ valid: true });
    });

    test('should return valid=true when fresh milk can be stored in cold storage', async () => {
      // Fresh milk (2-6°C) fits in cold storage (0-10°C)
      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [locationIds.retailer, productIds.freshMilk, '2026-03-02', 50, 100]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-02' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ valid: true });
    });

    test('should return valid=true when frozen vaccine can be stored in frozen storage', async () => {
      // Frozen vaccine (-20 to -10°C) fits in frozen storage (-25 to -5°C)
      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [locationIds.hospital, productIds.frozenVaccine, '2026-03-03', 30, 50]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-03' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ valid: true });
    });

    test('should return valid=true when ice cream can be stored in frozen storage', async () => {
      // Ice cream (-18 to -5°C) fits in frozen storage (-25 to -5°C)
      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [locationIds.retailer, productIds.iceCream, '2026-03-04', 40, 80]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-04' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ valid: true });
    });

    test('should return valid=true when multiple compatible products are demanded', async () => {
      // Both fresh milk and ice cream on same day
      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [locationIds.retailer, productIds.freshMilk, '2026-03-05', 50, 100]
      );
      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [locationIds.retailer, productIds.iceCream, '2026-03-05', 40, 80]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-05' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ valid: true });
    });
  });

  describe('Invalid Temperature Scenarios', () => {
    test('should return valid=false when product cannot be stored anywhere', async () => {
      // Create a location with no suitable storage route
      const isolatedRetailer = await pool.query(
        "INSERT INTO locations (name, type, city) VALUES ('Isolated Retailer', 'RETAILER', 'Remote') RETURNING id"
      );
      const isolatedId = isolatedRetailer.rows[0].id;

      // Create route from warehouse2 (only frozen) to isolated retailer
      await pool.query(
        'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4)',
        [locationIds.warehouse2, isolatedId, 50, 10]
      );

      // Fresh milk needs cold storage (2-6°C) but warehouse2 only has deep frozen (-25 to -10°C)
      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [isolatedId, productIds.freshMilk, '2026-03-10', 20, 40]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-10' });

      expect(response.status).toBe(200);
      expect(response.body.valid).toBe(false);
      expect(response.body.issues).toBeDefined();
      expect(response.body.issues.length).toBeGreaterThan(0);
      expect(response.body.issues[0]).toContain('Fresh Milk');
      expect(response.body.issues[0]).toContain('temperature incompatible');

      // Cleanup
      await pool.query('DELETE FROM demands WHERE location_id = $1', [isolatedId]);
      await pool.query('DELETE FROM routes WHERE to_location_id = $1', [isolatedId]);
      await pool.query('DELETE FROM locations WHERE id = $1', [isolatedId]);
    });

    test('should return valid=false with specific product name in issues', async () => {
      // Create a scenario where a specific product cannot be stored
      const isolatedRetailer2 = await pool.query(
        "INSERT INTO locations (name, type, city) VALUES ('Isolated Store 2', 'RETAILER', 'Far') RETURNING id"
      );
      const isolatedId2 = isolatedRetailer2.rows[0].id;

      // Route only from warehouse2 (frozen only, no cold storage)
      await pool.query(
        'INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment) VALUES ($1, $2, $3, $4)',
        [locationIds.warehouse2, isolatedId2, 60, 10]
      );

      // Fresh milk requires cold storage
      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [isolatedId2, productIds.freshMilk, '2026-03-11', 25, 50]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-11' });

      expect(response.status).toBe(200);
      expect(response.body.valid).toBe(false);
      expect(response.body.issues).toContainEqual(
        expect.stringContaining('Fresh Milk')
      );

      // Cleanup
      await pool.query('DELETE FROM demands WHERE location_id = $1', [isolatedId2]);
      await pool.query('DELETE FROM routes WHERE to_location_id = $1', [isolatedId2]);
      await pool.query('DELETE FROM locations WHERE id = $1', [isolatedId2]);
    });
  });

  describe('Edge Cases', () => {
    test('should return 400 when date is missing', async () => {
      const response = await request(app)
        .post('/temps/validate')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    test('should return 400 when date format is invalid', async () => {
      const response = await request(app)
        .post('/temps/validate')
        .send({ date: 'invalid-date' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    test('should handle date with no routes to destination', async () => {
      // Create an isolated location with no incoming routes
      const isolatedRetailer3 = await pool.query(
        "INSERT INTO locations (name, type, city) VALUES ('No Routes Retailer', 'RETAILER', 'Nowhere') RETURNING id"
      );
      const isolatedId3 = isolatedRetailer3.rows[0].id;

      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [isolatedId3, productIds.freshMilk, '2026-03-15', 30, 60]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-15' });

      expect(response.status).toBe(200);
      expect(response.body.valid).toBe(false);
      expect(response.body.issues).toContainEqual(
        expect.stringContaining('No routes found')
      );

      // Cleanup
      await pool.query('DELETE FROM demands WHERE location_id = $1', [isolatedId3]);
      await pool.query('DELETE FROM locations WHERE id = $1', [isolatedId3]);
    });

    test('should return valid=true for exact temperature range match', async () => {
      // Create a product with exact match to storage unit range
      const exactMatchProduct = await pool.query(
        'INSERT INTO products (name, min_temperature, max_temperature) VALUES ($1, $2, $3) RETURNING id',
        ['Exact Match Product', 0, 10] // Exactly matches cold storage (0-10°C)
      );

      await pool.query(
        'INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity) VALUES ($1, $2, $3, $4, $5)',
        [locationIds.retailer, exactMatchProduct.rows[0].id, '2026-03-16', 20, 40]
      );

      const response = await request(app)
        .post('/temps/validate')
        .send({ date: '2026-03-16' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ valid: true });

      // Cleanup
      await pool.query('DELETE FROM demands WHERE product_id = $1', [exactMatchProduct.rows[0].id]);
      await pool.query('DELETE FROM products WHERE id = $1', [exactMatchProduct.rows[0].id]);
    });
  });
});
