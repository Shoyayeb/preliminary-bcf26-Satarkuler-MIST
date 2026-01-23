const request = require('supertest');
const app = require('../src/app');
const {
  cleanDatabase,
  closeDatabase,
  createTestLocation,
  createTestProduct,
  createTestStorageUnit,
  createTestRoute,
  createTestDemand,
} = require('./setup');

describe('POST /network/validate', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  // ==================== VALIDATION ERRORS ====================

  describe('Validation Errors', () => {
    it('should return 400 when date is missing', async () => {
      const response = await request(app)
        .post('/network/validate')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 for invalid date format', async () => {
      const response = await request(app)
        .post('/network/validate')
        .send({ date: '2026/01/16' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 for invalid date string', async () => {
      const response = await request(app)
        .post('/network/validate')
        .send({ date: 'invalid-date' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });

  // ==================== FEASIBLE CASES ====================

  describe('Feasible Network', () => {
    it('should return feasible: true when no demands exist for the date', async () => {
      const response = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-16' });

      expect(response.status).toBe(200);
      expect(response.body.feasible).toBe(true);
    });

    it('should return feasible: true when demands are within capacity', async () => {
      // Setup: Create the logistics network
      const producer = await createTestLocation({ name: 'Farm Alpha', type: 'PRODUCER', city: 'Bogura' });
      const warehouse = await createTestLocation({ name: 'Central Warehouse', type: 'WAREHOUSE', city: 'Dhaka' });
      const retailer = await createTestLocation({ name: 'FreshMart', type: 'RETAILER', city: 'Dhaka' });

      const product = await createTestProduct({ name: 'Fresh Milk', minTemperature: 2, maxTemperature: 6 });

      await createTestStorageUnit({
        locationId: warehouse.id,
        minTemperature: 0,
        maxTemperature: 10,
        capacity: 500,
      });

      await createTestRoute({
        fromLocationId: producer.id,
        toLocationId: warehouse.id,
        capacity: 300,
        minShipment: 50,
      });

      await createTestRoute({
        fromLocationId: warehouse.id,
        toLocationId: retailer.id,
        capacity: 250,
        minShipment: 40,
      });

      // Create a demand within capacity limits
      await createTestDemand({
        locationId: retailer.id,
        productId: product.id,
        date: '2026-01-16',
        minQuantity: 70,
        maxQuantity: 100,
      });

      const response = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-16' });

      expect(response.status).toBe(200);
      expect(response.body.feasible).toBe(true);
    });
  });

  // ==================== MAX CAPACITY VIOLATION (ROUTE) ====================

  describe('MAX_CAPACITY_VIOLATION - Route', () => {
    it('should return MAX_CAPACITY_VIOLATION when demand exceeds route capacity', async () => {
      // Setup network
      const producer = await createTestLocation({ name: 'Farm Alpha', type: 'PRODUCER', city: 'Bogura' });
      const warehouse = await createTestLocation({ name: 'Central Warehouse', type: 'WAREHOUSE', city: 'Dhaka' });
      const retailer1 = await createTestLocation({ name: 'FreshMart Uttara', type: 'RETAILER', city: 'Dhaka' });
      const retailer2 = await createTestLocation({ name: 'FreshMart Dhanmondi', type: 'RETAILER', city: 'Dhaka' });

      const product = await createTestProduct({ name: 'Fresh Milk', minTemperature: 2, maxTemperature: 6 });

      await createTestStorageUnit({
        locationId: warehouse.id,
        minTemperature: 0,
        maxTemperature: 10,
        capacity: 1000,
      });

      await createTestRoute({
        fromLocationId: producer.id,
        toLocationId: warehouse.id,
        capacity: 300,
        minShipment: 50,
      });

      // Route to retailer 1 with capacity 250
      await createTestRoute({
        fromLocationId: warehouse.id,
        toLocationId: retailer1.id,
        capacity: 250,
        minShipment: 40,
      });

      // Route to retailer 2 with capacity 150
      await createTestRoute({
        fromLocationId: warehouse.id,
        toLocationId: retailer2.id,
        capacity: 150,
        minShipment: 20,
      });

      // Create demands that exceed combined route capacity (250 + 150 = 400)
      await createTestDemand({
        locationId: retailer1.id,
        productId: product.id,
        date: '2026-01-17',
        minQuantity: 420,
        maxQuantity: 460,
      });

      await createTestDemand({
        locationId: retailer2.id,
        productId: product.id,
        date: '2026-01-17',
        minQuantity: 250,
        maxQuantity: 340,
      });

      const response = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-17' });

      expect(response.status).toBe(200);
      expect(response.body.feasible).toBe(false);
      expect(response.body.issues).toContain('MAX_CAPACITY_VIOLATION');
    });
  });

  // ==================== MAX CAPACITY VIOLATION (STORAGE) ====================

  describe('MAX_CAPACITY_VIOLATION - Storage', () => {
    it('should return MAX_CAPACITY_VIOLATION when demand exceeds storage capacity', async () => {
      // Setup network
      const producer = await createTestLocation({ name: 'Farm Alpha', type: 'PRODUCER', city: 'Bogura' });
      const warehouse = await createTestLocation({ name: 'Central Warehouse', type: 'WAREHOUSE', city: 'Dhaka' });
      const retailer = await createTestLocation({ name: 'FreshMart', type: 'RETAILER', city: 'Dhaka' });

      const product1 = await createTestProduct({ name: 'Fresh Milk', minTemperature: 2, maxTemperature: 6 });
      const product2 = await createTestProduct({ name: 'Ice Cream', minTemperature: -18, maxTemperature: -5 });

      // Limited storage capacity
      await createTestStorageUnit({
        locationId: warehouse.id,
        minTemperature: -25,
        maxTemperature: -5,
        capacity: 500,
      });

      await createTestStorageUnit({
        locationId: warehouse.id,
        minTemperature: 0,
        maxTemperature: 10,
        capacity: 300,
      });

      await createTestRoute({
        fromLocationId: producer.id,
        toLocationId: warehouse.id,
        capacity: 1000,
        minShipment: 50,
      });

      await createTestRoute({
        fromLocationId: warehouse.id,
        toLocationId: retailer.id,
        capacity: 1000,
        minShipment: 40,
      });

      // Create demands that exceed storage capacity
      await createTestDemand({
        locationId: retailer.id,
        productId: product1.id,
        date: '2026-01-18',
        minQuantity: 400,
        maxQuantity: 500,
      });

      await createTestDemand({
        locationId: retailer.id,
        productId: product2.id,
        date: '2026-01-18',
        minQuantity: 600,
        maxQuantity: 700,
      });

      const response = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-18' });

      expect(response.status).toBe(200);
      expect(response.body.feasible).toBe(false);
      expect(response.body.issues).toContain('MAX_CAPACITY_VIOLATION');
    });
  });

  // ==================== MIN CAPACITY VIOLATION ====================

  describe('MIN_CAPACITY_VIOLATION', () => {
    it('should return MIN_CAPACITY_VIOLATION when demand is below route minimum', async () => {
      // Setup network
      const producer = await createTestLocation({ name: 'Vaccine Factory', type: 'PRODUCER', city: 'Gazipur' });
      const warehouse = await createTestLocation({ name: 'North Storage Hub', type: 'WAREHOUSE', city: 'Rajshahi' });
      const hospital = await createTestLocation({ name: 'City Hospital', type: 'HOSPITAL', city: 'Dhaka' });

      const product = await createTestProduct({ name: 'Frozen Vaccine', minTemperature: -20, maxTemperature: -10 });

      await createTestStorageUnit({
        locationId: warehouse.id,
        minTemperature: -25,
        maxTemperature: -5,
        capacity: 500,
      });

      await createTestRoute({
        fromLocationId: producer.id,
        toLocationId: warehouse.id,
        capacity: 220,
        minShipment: 40,
      });

      // Route with high minShipment requirement (25)
      await createTestRoute({
        fromLocationId: warehouse.id,
        toLocationId: hospital.id,
        capacity: 80,
        minShipment: 25,
      });

      // Create demand below the minimum shipment requirement
      await createTestDemand({
        locationId: hospital.id,
        productId: product.id,
        date: '2026-01-19',
        minQuantity: 5,
        maxQuantity: 10,
      });

      const response = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-19' });

      expect(response.status).toBe(200);
      expect(response.body.feasible).toBe(false);
      expect(response.body.issues).toContain('MIN_CAPACITY_VIOLATION');
    });

    it('should return MIN_CAPACITY_VIOLATION with details when multiple routes are below minimum', async () => {
      // Setup network with multiple routes to hospital
      const producer = await createTestLocation({ name: 'Vaccine Factory', type: 'PRODUCER', city: 'Gazipur' });
      const warehouse1 = await createTestLocation({ name: 'North Storage Hub', type: 'WAREHOUSE', city: 'Rajshahi' });
      const warehouse2 = await createTestLocation({ name: 'South Distribution Hub', type: 'WAREHOUSE', city: 'Khulna' });
      const hospital = await createTestLocation({ name: 'City Hospital', type: 'HOSPITAL', city: 'Dhaka' });

      const product = await createTestProduct({ name: 'Frozen Vaccine', minTemperature: -20, maxTemperature: -10 });

      await createTestStorageUnit({
        locationId: warehouse1.id,
        minTemperature: -25,
        maxTemperature: -5,
        capacity: 500,
      });

      await createTestStorageUnit({
        locationId: warehouse2.id,
        minTemperature: -25,
        maxTemperature: -5,
        capacity: 500,
      });

      await createTestRoute({
        fromLocationId: producer.id,
        toLocationId: warehouse1.id,
        capacity: 220,
        minShipment: 40,
      });

      await createTestRoute({
        fromLocationId: producer.id,
        toLocationId: warehouse2.id,
        capacity: 180,
        minShipment: 30,
      });

      // Route from warehouse1 to hospital with minShipment 25
      await createTestRoute({
        fromLocationId: warehouse1.id,
        toLocationId: hospital.id,
        capacity: 80,
        minShipment: 25,
      });

      // Route from warehouse2 to hospital with minShipment 15
      await createTestRoute({
        fromLocationId: warehouse2.id,
        toLocationId: hospital.id,
        capacity: 60,
        minShipment: 15,
      });

      // Create demand below both minimum shipment requirements
      await createTestDemand({
        locationId: hospital.id,
        productId: product.id,
        date: '2026-01-19',
        minQuantity: 5,
        maxQuantity: 10,
      });

      const response = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-19' });

      expect(response.status).toBe(200);
      expect(response.body.feasible).toBe(false);
      expect(response.body.issues).toContain('MIN_CAPACITY_VIOLATION');
    });
  });

  // ==================== EDGE CASES ====================

  describe('Edge Cases', () => {
    it('should handle demands on different dates independently', async () => {
      const producer = await createTestLocation({ name: 'Farm', type: 'PRODUCER', city: 'Bogura' });
      const warehouse = await createTestLocation({ name: 'Warehouse', type: 'WAREHOUSE', city: 'Dhaka' });
      const retailer = await createTestLocation({ name: 'Retailer', type: 'RETAILER', city: 'Dhaka' });

      const product = await createTestProduct({ name: 'Milk', minTemperature: 2, maxTemperature: 6 });

      await createTestStorageUnit({
        locationId: warehouse.id,
        minTemperature: 0,
        maxTemperature: 10,
        capacity: 100,
      });

      await createTestRoute({
        fromLocationId: producer.id,
        toLocationId: warehouse.id,
        capacity: 100,
        minShipment: 10,
      });

      await createTestRoute({
        fromLocationId: warehouse.id,
        toLocationId: retailer.id,
        capacity: 100,
        minShipment: 10,
      });

      // Demand on date A (within capacity)
      await createTestDemand({
        locationId: retailer.id,
        productId: product.id,
        date: '2026-01-20',
        minQuantity: 50,
        maxQuantity: 80,
      });

      // Demand on date B (exceeds capacity)
      await createTestDemand({
        locationId: retailer.id,
        productId: product.id,
        date: '2026-01-21',
        minQuantity: 150,
        maxQuantity: 200,
      });

      // Validate date A - should be feasible
      const responseA = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-20' });

      expect(responseA.status).toBe(200);
      expect(responseA.body.feasible).toBe(true);

      // Validate date B - should fail
      const responseB = await request(app)
        .post('/network/validate')
        .send({ date: '2026-01-21' });

      expect(responseB.status).toBe(200);
      expect(responseB.body.feasible).toBe(false);
      expect(responseB.body.issues).toContain('MAX_CAPACITY_VIOLATION');
    });
  });
});
