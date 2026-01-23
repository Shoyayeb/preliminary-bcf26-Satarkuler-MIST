const db = require('../config/database');

const locationModel = {
  async create({ name, type, city }) {
    const query = `
      INSERT INTO locations (name, type, city)
      VALUES ($1, $2, $3)
      RETURNING id, name, type, city
    `;
    const result = await db.query(query, [name, type, city]);
    return result.rows[0];
  },

  async findAll() {
    const query = `
      SELECT id, name, type, city
      FROM locations
      ORDER BY created_at DESC
    `;
    const result = await db.query(query);
    return result.rows;
  },

  async findById(id) {
    const query = `
      SELECT id, name, type, city
      FROM locations
      WHERE id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  async findByType(type) {
    const query = `
      SELECT id, name, type, city
      FROM locations
      WHERE type = $1
      ORDER BY created_at DESC
    `;
    const result = await db.query(query, [type]);
    return result.rows;
  },
};

module.exports = locationModel;
