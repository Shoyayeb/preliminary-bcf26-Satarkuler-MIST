const db = require('../config/database');

const storageUnitModel = {
  async create({ locationId, minTemperature, maxTemperature, capacity }) {
    const query = `
      INSERT INTO storage_units (location_id, min_temperature, max_temperature, capacity)
      VALUES ($1, $2, $3, $4)
      RETURNING id, location_id as "locationId", min_temperature as "minTemperature", max_temperature as "maxTemperature", capacity
    `;
    const result = await db.query(query, [locationId, minTemperature, maxTemperature, capacity]);
    return result.rows[0];
  },

  async findAll() {
    const query = `
      SELECT id, location_id as "locationId", min_temperature as "minTemperature", max_temperature as "maxTemperature", capacity
      FROM storage_units
      ORDER BY created_at DESC
    `;
    const result = await db.query(query);
    return result.rows;
  },

  async findByLocationId(locationId) {
    const query = `
      SELECT id, location_id as "locationId", min_temperature as "minTemperature", max_temperature as "maxTemperature", capacity
      FROM storage_units
      WHERE location_id = $1
      ORDER BY created_at DESC
    `;
    const result = await db.query(query, [locationId]);
    return result.rows;
  },

  async findById(id) {
    const query = `
      SELECT id, location_id as "locationId", min_temperature as "minTemperature", max_temperature as "maxTemperature", capacity
      FROM storage_units
      WHERE id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = storageUnitModel;
