# FrostByte Logistics - Microservice Architecture

## Overview

This document outlines the microservice architecture design for the FrostByte Logistics cold-chain validation system. The architecture is designed for scalability, maintainability, and clear separation of concerns.

---

## Architecture Diagram

```
                                    ┌─────────────────────────────────────────────────────────┐
                                    │                    API Gateway                           │
                                    │                   (Port 8000)                            │
                                    └─────────────────────┬───────────────────────────────────┘
                                                          │
                    ┌─────────────────────────────────────┼─────────────────────────────────────┐
                    │                                     │                                     │
                    ▼                                     ▼                                     ▼
    ┌───────────────────────────┐     ┌───────────────────────────┐     ┌───────────────────────────┐
    │    Location Service       │     │    Inventory Service      │     │   Validation Service      │
    │                           │     │                           │     │                           │
    │  • POST /locations        │     │  • POST /products         │     │  • POST /temps/validate   │
    │  • GET /locations         │     │  • GET /products          │     │  • POST /network/validate │
    │                           │     │  • POST /storage-units    │     │  • GET /network/summary   │
    │                           │     │  • GET /storage-units     │     │                           │
    └───────────┬───────────────┘     │  • POST /demands          │     └───────────┬───────────────┘
                │                     │  • GET /demands           │                 │
                │                     └───────────┬───────────────┘                 │
                │                                 │                                 │
                │                                 │                                 │
                │     ┌───────────────────────────┴───────────────┐                 │
                │     │                                           │                 │
                │     ▼                                           │                 │
                │     ┌───────────────────────────┐               │                 │
                │     │    Transport Service      │               │                 │
                │     │                           │               │                 │
                │     │  • POST /routes           │               │                 │
                │     │  • GET /routes            │               │                 │
                │     └───────────┬───────────────┘               │                 │
                │                 │                               │                 │
                ▼                 ▼                               ▼                 ▼
    ┌─────────────────────────────────────────────────────────────────────────────────────────┐
    │                                    PostgreSQL Database                                   │
    │                                                                                         │
    │  ┌──────────┐  ┌──────────┐  ┌───────────────┐  ┌──────────┐  ┌──────────┐             │
    │  │locations │  │products  │  │storage_units  │  │ routes   │  │ demands  │             │
    │  └──────────┘  └──────────┘  └───────────────┘  └──────────┘  └──────────┘             │
    │                                                                                         │
    └─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Microservices

### 1. Location Service

**Responsibility:** Manages all logistics network nodes including producers, warehouses, retailers, and hospitals.

| Aspect | Details |
|--------|---------|
| **Domain** | Location management |
| **APIs** | POST /locations, GET /locations |
| **Database Tables** | `locations` |
| **Dependencies** | None |

**Key Operations:**
- Create new locations with type validation (PRODUCER, WAREHOUSE, RETAILER, HOSPITAL)
- List all locations with optional filtering by type
- Validate location existence for other services

---

### 2. Inventory Service

**Responsibility:** Manages products, storage units, and delivery demands. Handles temperature-sensitive product definitions and storage capacity tracking.

| Aspect | Details |
|--------|---------|
| **Domain** | Product & storage management |
| **APIs** | POST/GET /products, POST/GET /storage-units, POST/GET /demands |
| **Database Tables** | `products`, `storage_units`, `demands` |
| **Dependencies** | Location Service (for warehouse validation) |

**Key Operations:**
- Create products with temperature range specifications
- Create storage units at warehouse locations with capacity limits
- Register delivery demands for specific dates
- Validate temperature range constraints

**Business Rules:**
- Storage units can only be created at WAREHOUSE type locations
- Product temperature range: minTemperature ≤ maxTemperature
- Demand quantity range: minQuantity ≤ maxQuantity

---

### 3. Transport Service

**Responsibility:** Manages directed transport routes between locations with capacity constraints.

| Aspect | Details |
|--------|---------|
| **Domain** | Route management |
| **APIs** | POST /routes, GET /routes |
| **Database Tables** | `routes` |
| **Dependencies** | Location Service (for location validation) |

**Key Operations:**
- Create routes with capacity and minimum shipment requirements
- Validate route endpoints exist
- List all available routes

**Business Rules:**
- Valid route types:
  - PRODUCER → WAREHOUSE
  - WAREHOUSE → RETAILER
  - WAREHOUSE → HOSPITAL
- minShipment ≤ capacity

---

### 4. Validation Service

**Responsibility:** Core business logic for validating delivery feasibility. Determines if delivery plans can be executed without violating constraints.

| Aspect | Details |
|--------|---------|
| **Domain** | Network validation & feasibility checking |
| **APIs** | POST /temps/validate, POST /network/validate, GET /network/summary |
| **Database Tables** | All tables (read-only access) |
| **Dependencies** | All other services (read-only) |

**Key Operations:**

#### Temperature Validation (`POST /temps/validate`)
- Validates temperature compatibility of products for delivery commitments
- Rule: Product temperature range must fit WITHIN storage unit temperature range at supplying warehouse

#### Network Validation (`POST /network/validate`)
- Validates if all demands can be fulfilled considering:
  - **MAX_CAPACITY_VIOLATION**: Route or storage capacity exceeded
  - **MIN_CAPACITY_VIOLATION**: Shipment below route minimum requirement

#### Network Summary (`GET /network/summary`)
- Returns complete snapshot of logistics network state

---

## API to Microservice Mapping

| API Endpoint | HTTP Method | Microservice | Description |
|--------------|-------------|--------------|-------------|
| `/locations` | POST | Location Service | Create a new location |
| `/locations` | GET | Location Service | List all locations |
| `/products` | POST | Inventory Service | Create a new product |
| `/products` | GET | Inventory Service | List all products |
| `/storage-units` | POST | Inventory Service | Create a storage unit |
| `/storage-units` | GET | Inventory Service | List all storage units |
| `/routes` | POST | Transport Service | Create a transport route |
| `/routes` | GET | Transport Service | List all routes |
| `/demands` | POST | Inventory Service | Create a delivery demand |
| `/demands` | GET | Inventory Service | List all demands |
| `/network/summary` | GET | Validation Service | Get network snapshot |
| `/temps/validate` | POST | Validation Service | Temperature compatibility check |
| `/network/validate` | POST | Validation Service | Full logistics feasibility check |

---

## Database Schema to Microservice Mapping

| Database Table | Primary Service | Access by Other Services |
|----------------|-----------------|--------------------------|
| `locations` | Location Service | Read by all services |
| `products` | Inventory Service | Read by Validation Service |
| `storage_units` | Inventory Service | Read by Validation Service |
| `routes` | Transport Service | Read by Validation Service |
| `demands` | Inventory Service | Read by Validation Service |

---

## Communication Patterns

### Current Implementation (Monolithic)
- Direct database access from all components
- Synchronous function calls between modules

### Future Microservice Implementation
- **Synchronous Communication**: REST APIs for CRUD operations
- **Service Discovery**: Each service registers with API Gateway
- **Data Consistency**: Each service owns its database tables
- **Read Replicas**: Validation Service uses read replicas for cross-service queries

---

## Scaling Considerations

### Horizontal Scaling
| Service | Scaling Strategy |
|---------|------------------|
| Location Service | Stateless, scale based on read load |
| Inventory Service | Scale based on demand creation load |
| Transport Service | Stateless, minimal scaling needed |
| Validation Service | CPU-intensive, scale based on validation requests |

### Database Scaling
- Read replicas for Validation Service queries
- Connection pooling per service
- Partitioning demands table by date for high-volume scenarios

---

## Service Boundaries Rationale

1. **Location Service**: Isolated because locations are foundational entities referenced by all other services.

2. **Inventory Service**: Groups products, storage, and demands because they form the supply-demand core of the business.

3. **Transport Service**: Separated because route management is distinct from inventory and can evolve independently.

4. **Validation Service**: Isolated because it performs complex cross-cutting calculations that span all domains but doesn't modify data.

---

## Future Enhancements

1. **Event-Driven Architecture**: Publish events when demands are created to trigger automatic validation
2. **Caching Layer**: Redis cache for frequently accessed location and route data
3. **Circuit Breaker**: Resilience patterns for inter-service communication
4. **API Versioning**: Version APIs for backward compatibility during service evolution
