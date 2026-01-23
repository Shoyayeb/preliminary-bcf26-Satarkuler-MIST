const request = require('supertest');
const app = require('../src/app');
const { cleanDatabase, closeDatabase } = require('./setup');

describe('POST /locations', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  // ==================== SUCCESS CASES ====================

  describe('Success Cases', () => {
    it('should create a PRODUCER location successfully', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Farm Alpha',
          type: 'PRODUCER',
          city: 'Bogura',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Farm Alpha');
      expect(response.body.type).toBe('PRODUCER');
      expect(response.body.city).toBe('Bogura');
    });

    it('should create a WAREHOUSE location successfully', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Central Cold Warehouse',
          type: 'WAREHOUSE',
          city: 'Dhaka',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Central Cold Warehouse');
      expect(response.body.type).toBe('WAREHOUSE');
      expect(response.body.city).toBe('Dhaka');
    });

    it('should create a RETAILER location successfully', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'FreshMart Uttara',
          type: 'RETAILER',
          city: 'Dhaka',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('FreshMart Uttara');
      expect(response.body.type).toBe('RETAILER');
      expect(response.body.city).toBe('Dhaka');
    });

    it('should create a HOSPITAL location successfully', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'City General Hospital',
          type: 'HOSPITAL',
          city: 'Dhaka',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('City General Hospital');
      expect(response.body.type).toBe('HOSPITAL');
      expect(response.body.city).toBe('Dhaka');
    });

    it('should return a valid UUID for the created location', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Test Location',
          type: 'WAREHOUSE',
          city: 'Test City',
        });

      expect(response.status).toBe(201);
      // UUID format validation
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      expect(response.body.id).toMatch(uuidRegex);
    });
  });

  // ==================== FAILURE CASES ====================

  describe('Failure Cases - Missing Fields', () => {
    it('should return 400 when name is missing', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          type: 'WAREHOUSE',
          city: 'Dhaka',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when type is missing', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Test Location',
          city: 'Dhaka',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when city is missing', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Test Location',
          type: 'WAREHOUSE',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when all fields are missing', async () => {
      const response = await request(app)
        .post('/locations')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when body is empty', async () => {
      const response = await request(app)
        .post('/locations')
        .send();

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Failure Cases - Invalid Type', () => {
    it('should return 400 for invalid location type', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Test Location',
          type: 'INVALID_TYPE',
          city: 'Dhaka',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 for lowercase location type', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Test Location',
          type: 'warehouse',
          city: 'Dhaka',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 for numeric type', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Test Location',
          type: 123,
          city: 'Dhaka',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('Failure Cases - Invalid Field Types', () => {
    it('should return 400 when name is not a string', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 123,
          type: 'WAREHOUSE',
          city: 'Dhaka',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when city is not a string', async () => {
      const response = await request(app)
        .post('/locations')
        .send({
          name: 'Test Location',
          type: 'WAREHOUSE',
          city: 456,
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
  });
});

describe('GET /locations', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it('should return empty array when no locations exist', async () => {
    const response = await request(app).get('/locations');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('should return all created locations', async () => {
    // Create multiple locations
    await request(app)
      .post('/locations')
      .send({ name: 'Location 1', type: 'PRODUCER', city: 'City 1' });
    
    await request(app)
      .post('/locations')
      .send({ name: 'Location 2', type: 'WAREHOUSE', city: 'City 2' });

    const response = await request(app).get('/locations');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[0]).toHaveProperty('id');
    expect(response.body[0]).toHaveProperty('name');
    expect(response.body[0]).toHaveProperty('type');
    expect(response.body[0]).toHaveProperty('city');
  });
});
