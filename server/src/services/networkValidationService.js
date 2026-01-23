const demandModel = require('../models/demandModel');
const routeModel = require('../models/routeModel');
const storageUnitModel = require('../models/storageUnitModel');
const locationModel = require('../models/locationModel');

const networkValidationService = {
  async validateNetwork(date) {
    const demands = await demandModel.findByDateWithDetails(date);

    if (demands.length === 0) {
      return { feasible: true };
    }

    const issues = [];
    const minCapacityViolations = [];

    const allRoutes = await routeModel.findAllWithDetails();
    const allStorageUnits = await storageUnitModel.findAll();
    const allLocations = await locationModel.findAll();

    const warehouseMap = new Map();
    allLocations.filter(l => l.type === 'WAREHOUSE').forEach(w => {
      warehouseMap.set(w.id, { ...w, storageUnits: [], inboundRoutes: [], outboundRoutes: [] });
    });

    allStorageUnits.forEach(su => {
      if (warehouseMap.has(su.locationId)) {
        warehouseMap.get(su.locationId).storageUnits.push(su);
      }
    });

    allRoutes.forEach(route => {
      if (warehouseMap.has(route.fromLocationId)) {
        warehouseMap.get(route.fromLocationId).outboundRoutes.push(route);
      }
      if (warehouseMap.has(route.toLocationId)) {
        warehouseMap.get(route.toLocationId).inboundRoutes.push(route);
      }
    });

    const routeUsage = new Map();
    const storageUsage = new Map();

    for (const demand of demands) {
      const routesToDestination = allRoutes.filter(r => r.toLocationId === demand.locationId);

      if (routesToDestination.length === 0) {
        issues.push('MAX_CAPACITY_VIOLATION');
        return { feasible: false, issues: [...new Set(issues)] };
      }

      const totalRouteCapacity = routesToDestination.reduce((sum, r) => sum + r.capacity, 0);

      if (demand.minQuantity > totalRouteCapacity) {
        if (!issues.includes('MAX_CAPACITY_VIOLATION')) {
          issues.push('MAX_CAPACITY_VIOLATION');
        }
      }

      const demandPerRoute = Math.ceil(demand.minQuantity / routesToDestination.length);

      for (const route of routesToDestination) {
        const currentUsage = routeUsage.get(route.id) || 0;
        routeUsage.set(route.id, currentUsage + demandPerRoute);

        if (route.fromLocationType === 'WAREHOUSE') {
          const currentStorageUsage = storageUsage.get(route.fromLocationId) || 0;
          storageUsage.set(route.fromLocationId, currentStorageUsage + demandPerRoute);
        }
      }
    }

    for (const [routeId, usage] of routeUsage) {
      const route = allRoutes.find(r => r.id === routeId);
      if (route && usage > route.capacity) {
        if (!issues.includes('MAX_CAPACITY_VIOLATION')) {
          issues.push('MAX_CAPACITY_VIOLATION');
        }
      }
    }

    for (const [warehouseId, usage] of storageUsage) {
      const warehouse = warehouseMap.get(warehouseId);
      if (warehouse) {
        const totalStorageCapacity = warehouse.storageUnits.reduce((sum, su) => sum + su.capacity, 0);
        if (usage > totalStorageCapacity) {
          if (!issues.includes('MAX_CAPACITY_VIOLATION')) {
            issues.push('MAX_CAPACITY_VIOLATION');
          }
        }
      }
    }

    for (const demand of demands) {
      const routesToDestination = allRoutes.filter(r => r.toLocationId === demand.locationId);

      for (const route of routesToDestination) {
        if (demand.maxQuantity < route.minShipment) {
          const allRoutesHaveMinViolation = routesToDestination.every(r => demand.maxQuantity < r.minShipment);
          
          if (allRoutesHaveMinViolation) {
            if (!issues.includes('MIN_CAPACITY_VIOLATION')) {
              issues.push('MIN_CAPACITY_VIOLATION');
            }
            
            const fromLocation = allLocations.find(l => l.id === route.fromLocationId);
            const toLocation = allLocations.find(l => l.id === route.toLocationId);
            
            minCapacityViolations.push({
              from: fromLocation?.name || route.fromLocationId,
              to: toLocation?.name || route.toLocationId,
              used_capacity: demand.maxQuantity,
              minShipment: route.minShipment
            });
          }
        }
      }
    }

    if (issues.length > 0) {
      const result = { feasible: false, issues: [...new Set(issues)] };
      if (minCapacityViolations.length > 0) {
        result.min_capacity_violations = minCapacityViolations;
      }
      return result;
    }

    return { feasible: true };
  },
};

module.exports = networkValidationService;
