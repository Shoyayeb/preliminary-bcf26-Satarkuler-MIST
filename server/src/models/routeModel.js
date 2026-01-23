const db = require('../config/database');

const routeModel = {
  async create({ fromLocationId, toLocationId, capacity, minShipment }) {
    const query = `
      INSERT INTO routes (from_location_id, to_location_id, capacity, min_shipment)
      VALUES ($1, $2, $3, $4)
      RETURNING id, from_location_id as "fromLocationId", to_location_id as "toLocationId", capacity, min_shipment as "minShipment"
    `;
    const result = await db.query(query, [fromLocationId, toLocationId, capacity, minShipment]);
    return result.rows[0];
  },

  async findAll() {
    const query = `
      SELECT id, from_location_id as "fromLocationId", to_location_id as "toLocationId", capacity, min_shipment as "minShipment"
      FROM routes
      ORDER BY created_at DESC
    `;
    const result = await db.query(query);
    return result.rows;
  },

  async findByToLocationId(toLocationId) {
    const query = `
      SELECT id, from_location_id as "fromLocationId", to_location_id as "toLocationId", capacity, min_shipment as "minShipment"
      FROM routes
      WHERE to_location_id = $1
      ORDER BY created_at DESC
    `;
    const result = await db.query(query, [toLocationId]);
    return result.rows;
  },

  async findByFromLocationId(fromLocationId) {
    const query = `
      SELECT id, from_location_id as "fromLocationId", to_location_id as "toLocationId", capacity, min_shipment as "minShipment"
      FROM routes
      WHERE from_location_id = $1
      ORDER BY created_at DESC
    `;
    const result = await db.query(query, [fromLocationId]);
    return result.rows;
  },

  async findById(id) {
    const query = `
      SELECT id, from_location_id as "fromLocationId", to_location_id as "toLocationId", capacity, min_shipment as "minShipment"
      FROM routes
      WHERE id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  async findAllWithDetails() {
    const query = `
      SELECT 
        r.id, 
        r.from_location_id as "fromLocationId", 
        r.to_location_id as "toLocationId", 
        r.capacity, 
        r.min_shipment as "minShipment",
        fl.name as "fromLocationName",
        fl.type as "fromLocationType",
        tl.name as "toLocationName",
        tl.type as "toLocationType"
      FROM routes r
      JOIN locations fl ON r.from_location_id = fl.id
      JOIN locations tl ON r.to_location_id = tl.id
      ORDER BY r.created_at DESC
    `;
    const result = await db.query(query);
    return result.rows;
  },
};

module.exports = routeModel;
