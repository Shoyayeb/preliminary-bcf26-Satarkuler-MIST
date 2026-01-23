const db = require('../config/database');
const demandModel = require('../models/demandModel');
const routeModel = require('../models/routeModel');
const storageUnitModel = require('../models/storageUnitModel');

const temperatureValidationService = {
  async validateTemperature(date) {
    const demands = await demandModel.findByDateWithDetails(date);
    
    if (demands.length === 0) {
      return { valid: true };
    }

    const issues = [];

    for (const demand of demands) {
      const routesToLocation = await routeModel.findByToLocationId(demand.locationId);
      
      if (routesToLocation.length === 0) {
        issues.push(`No routes found to deliver to ${demand.locationName}`);
        continue;
      }

      let canBeStored = false;
      const checkedWarehouses = [];

      for (const route of routesToLocation) {
        const sourceLocationQuery = await db.query(
          'SELECT id, name, type FROM locations WHERE id = $1',
          [route.fromLocationId]
        );
        const sourceLocation = sourceLocationQuery.rows[0];

        if (!sourceLocation) continue;

        if (sourceLocation.type === 'WAREHOUSE') {
          checkedWarehouses.push(sourceLocation.name);
          const storageUnits = await storageUnitModel.findByLocationId(sourceLocation.id);

          for (const unit of storageUnits) {
            const productMinTemp = parseFloat(demand.productMinTemp);
            const productMaxTemp = parseFloat(demand.productMaxTemp);
            const unitMinTemp = parseFloat(unit.minTemperature);
            const unitMaxTemp = parseFloat(unit.maxTemperature);

            if (unitMinTemp <= productMinTemp && unitMaxTemp >= productMaxTemp) {
              canBeStored = true;
              break;
            }
          }

          if (canBeStored) break;
        } else if (sourceLocation.type === 'PRODUCER') {
          const producerToWarehouseRoutes = await routeModel.findByFromLocationId(sourceLocation.id);
          
          for (const pwRoute of producerToWarehouseRoutes) {
            const warehouseQuery = await db.query(
              'SELECT id, name, type FROM locations WHERE id = $1 AND type = $2',
              [pwRoute.toLocationId, 'WAREHOUSE']
            );
            const warehouse = warehouseQuery.rows[0];

            if (warehouse) {
              checkedWarehouses.push(warehouse.name);
              const storageUnits = await storageUnitModel.findByLocationId(warehouse.id);

              for (const unit of storageUnits) {
                const productMinTemp = parseFloat(demand.productMinTemp);
                const productMaxTemp = parseFloat(demand.productMaxTemp);
                const unitMinTemp = parseFloat(unit.minTemperature);
                const unitMaxTemp = parseFloat(unit.maxTemperature);

                if (unitMinTemp <= productMinTemp && unitMaxTemp >= productMaxTemp) {
                  canBeStored = true;
                  break;
                }
              }

              if (canBeStored) break;
            }
          }

          if (canBeStored) break;
        }
      }

      if (!canBeStored) {
        const warehouseList = [...new Set(checkedWarehouses)].join(', ') || 'any warehouse';
        issues.push(
          `Product ${demand.productName} is temperature incompatible with storage at location ${warehouseList} for ${demand.locationName}`
        );
      }
    }

    if (issues.length > 0) {
      return { valid: false, issues };
    }

    return { valid: true };
  },
};

module.exports = temperatureValidationService;
