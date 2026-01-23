const db = require('../config/database');

const productModel = {
  async create({ name, minTemperature, maxTemperature }) {
    const query = `
      INSERT INTO products (name, min_temperature, max_temperature)
      VALUES ($1, $2, $3)
      RETURNING id, name, min_temperature as "minTemperature", max_temperature as "maxTemperature"
    `;
    const result = await db.query(query, [name, minTemperature, maxTemperature]);
    return result.rows[0];
  },

  async findAll() {
    const query = `
      SELECT id, name, min_temperature as "minTemperature", max_temperature as "maxTemperature"
      FROM products
      ORDER BY created_at DESC
    `;
    const result = await db.query(query);
    return result.rows;
  },

  async findById(id) {
    const query = `
      SELECT id, name, min_temperature as "minTemperature", max_temperature as "maxTemperature"
      FROM products
      WHERE id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },
};

module.exports = productModel;
