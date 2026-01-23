const db = require('../config/database');

const demandModel = {
  async create({ locationId, productId, date, minQuantity, maxQuantity }) {
    const query = `
      INSERT INTO demands (location_id, product_id, date, min_quantity, max_quantity)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, location_id as "locationId", product_id as "productId", date, min_quantity as "minQuantity", max_quantity as "maxQuantity"
    `;
    const result = await db.query(query, [locationId, productId, date, minQuantity, maxQuantity]);
    // Format date to YYYY-MM-DD
    const row = result.rows[0];
    if (row && row.date) {
      row.date = row.date.toISOString().split('T')[0];
    }
    return row;
  },

  async findAll() {
    const query = `
      SELECT id, location_id as "locationId", product_id as "productId", date, min_quantity as "minQuantity", max_quantity as "maxQuantity"
      FROM demands
      ORDER BY date DESC, created_at DESC
    `;
    const result = await db.query(query);
    // Format dates
    return result.rows.map(row => ({
      ...row,
      date: row.date ? row.date.toISOString().split('T')[0] : row.date
    }));
  },

  async findByDate(date) {
    const query = `
      SELECT id, location_id as "locationId", product_id as "productId", date, min_quantity as "minQuantity", max_quantity as "maxQuantity"
      FROM demands
      WHERE date = $1
      ORDER BY created_at DESC
    `;
    const result = await db.query(query, [date]);
    return result.rows.map(row => ({
      ...row,
      date: row.date ? row.date.toISOString().split('T')[0] : row.date
    }));
  },

  async findByDateWithDetails(date) {
    const query = `
      SELECT 
        d.id, 
        d.location_id as "locationId", 
        d.product_id as "productId", 
        d.date, 
        d.min_quantity as "minQuantity", 
        d.max_quantity as "maxQuantity",
        l.name as "locationName",
        l.type as "locationType",
        l.city as "locationCity",
        p.name as "productName",
        p.min_temperature as "productMinTemp",
        p.max_temperature as "productMaxTemp"
      FROM demands d
      JOIN locations l ON d.location_id = l.id
      JOIN products p ON d.product_id = p.id
      WHERE d.date = $1
      ORDER BY d.created_at DESC
    `;
    const result = await db.query(query, [date]);
    return result.rows.map(row => ({
      ...row,
      date: row.date ? row.date.toISOString().split('T')[0] : row.date
    }));
  },

  async findById(id) {
    const query = `
      SELECT id, location_id as "locationId", product_id as "productId", date, min_quantity as "minQuantity", max_quantity as "maxQuantity"
      FROM demands
      WHERE id = $1
    `;
    const result = await db.query(query, [id]);
    const row = result.rows[0];
    if (row && row.date) {
      row.date = row.date.toISOString().split('T')[0];
    }
    return row;
  },
};

module.exports = demandModel;
