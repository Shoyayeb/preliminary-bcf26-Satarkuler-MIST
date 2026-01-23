# FrostByte Logistics - Database Schema Documentation

## Overview

This document describes the relational database schema for the FrostByte Logistics cold-chain management system. The database is designed using PostgreSQL and follows normalized design principles.

---

## Entity Relationship Diagram

```
┌─────────────┐       ┌──────────────────┐       ┌─────────────┐
│  locations  │◄──────│  storage_units   │       │  products   │
│             │       │                  │       │             │
│ id (PK)     │       │ id (PK)          │       │ id (PK)     │
│ name        │       │ location_id (FK) │       │ name        │
│ type        │       │ min_temperature  │       │ min_temp    │
│ city        │       │ max_temperature  │       │ max_temp    │
└─────────────┘       │ capacity         │       └──────┬──────┘
      │               └──────────────────┘              │
      │                                                 │
      │         ┌─────────────────┐                    │
      │         │     routes      │                    │
      ├────────►│                 │                    │
      │         │ id (PK)         │                    │
      │         │ from_loc_id(FK) │                    │
      └────────►│ to_loc_id (FK)  │                    │
                │ capacity        │                    │
                │ min_shipment    │                    │
                └─────────────────┘                    │
                                                       │
      ┌────────────────────────────────────────────────┘
      │
      ▼
┌─────────────────┐
│    demands      │
│                 │
│ id (PK)         │
│ location_id(FK) │◄─── locations.id
│ product_id (FK) │◄─── products.id
│ date            │
│ min_quantity    │
│ max_quantity    │
└─────────────────┘
```

---

## Tables

### 1. locations

Stores all logistics network nodes: producers, warehouses, retailers, and hospitals.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique identifier |
| `name` | VARCHAR(255) | NOT NULL | Location name |
| `type` | location_type | NOT NULL | ENUM: PRODUCER, WAREHOUSE, RETAILER, HOSPITAL |
| `city` | VARCHAR(255) | NOT NULL | City where location is situated |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation time |

**Indexes:**
- Primary key on `id`
- Index on `type` for filtering queries

**Business Rules:**
- Only WAREHOUSE type locations can have storage units

---

### 2. products

Stores temperature-sensitive products with their allowed temperature ranges.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique identifier |
| `name` | VARCHAR(255) | NOT NULL | Product name |
| `min_temperature` | DECIMAL(5,2) | NOT NULL | Minimum allowed temperature (°C) |
| `max_temperature` | DECIMAL(5,2) | NOT NULL | Maximum allowed temperature (°C) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation time |

**Constraints:**
- CHECK: `min_temperature <= max_temperature`

**Indexes:**
- Primary key on `id`

---

### 3. storage_units

Stores cold storage units at warehouse locations with temperature ranges and capacity.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique identifier |
| `location_id` | UUID | NOT NULL, FOREIGN KEY → locations(id) | Reference to warehouse |
| `min_temperature` | DECIMAL(5,2) | NOT NULL | Minimum storage temperature (°C) |
| `max_temperature` | DECIMAL(5,2) | NOT NULL | Maximum storage temperature (°C) |
| `capacity` | INTEGER | NOT NULL, CHECK > 0 | Maximum storage capacity (units) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation time |

**Constraints:**
- CHECK: `min_temperature <= max_temperature`
- CHECK: `capacity > 0`
- FOREIGN KEY: `location_id` references `locations(id)` ON DELETE CASCADE

**Indexes:**
- Primary key on `id`
- Index on `location_id` for join queries

**Business Rules:**
- `location_id` must reference a location with `type = 'WAREHOUSE'`
- One warehouse can have multiple storage units (different temperature zones)

---

### 4. routes

Stores directed transport routes between locations with capacity constraints.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique identifier |
| `from_location_id` | UUID | NOT NULL, FOREIGN KEY → locations(id) | Source location |
| `to_location_id` | UUID | NOT NULL, FOREIGN KEY → locations(id) | Destination location |
| `capacity` | INTEGER | NOT NULL, CHECK > 0 | Maximum route capacity (units) |
| `min_shipment` | INTEGER | NOT NULL, CHECK > 0 | Minimum shipment requirement (units) |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation time |

**Constraints:**
- CHECK: `capacity > 0`
- CHECK: `min_shipment > 0`
- CHECK: `min_shipment <= capacity`
- FOREIGN KEY: `from_location_id` references `locations(id)` ON DELETE CASCADE
- FOREIGN KEY: `to_location_id` references `locations(id)` ON DELETE CASCADE

**Indexes:**
- Primary key on `id`
- Index on `from_location_id`
- Index on `to_location_id`
- Composite index on `(from_location_id, to_location_id)`

**Business Rules:**
- Valid route combinations:
  - PRODUCER → WAREHOUSE
  - WAREHOUSE → RETAILER
  - WAREHOUSE → HOSPITAL

---

### 5. demands

Stores delivery commitments/requirements for specific dates.

| Column | Data Type | Constraints | Description |
|--------|-----------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, DEFAULT gen_random_uuid() | Unique identifier |
| `location_id` | UUID | NOT NULL, FOREIGN KEY → locations(id) | Delivery destination |
| `product_id` | UUID | NOT NULL, FOREIGN KEY → products(id) | Product to deliver |
| `date` | DATE | NOT NULL | Delivery date |
| `min_quantity` | INTEGER | NOT NULL, CHECK > 0 | Minimum required quantity |
| `max_quantity` | INTEGER | NOT NULL, CHECK > 0 | Maximum acceptable quantity |
| `created_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Record creation time |

**Constraints:**
- CHECK: `min_quantity > 0`
- CHECK: `max_quantity > 0`
- CHECK: `min_quantity <= max_quantity`
- FOREIGN KEY: `location_id` references `locations(id)` ON DELETE CASCADE
- FOREIGN KEY: `product_id` references `products(id)` ON DELETE CASCADE

**Indexes:**
- Primary key on `id`
- Index on `date` for date-based queries
- Index on `location_id`
- Index on `product_id`
- Composite index on `(date, location_id)`

---

## Custom Types

### location_type (ENUM)

```sql
CREATE TYPE location_type AS ENUM ('PRODUCER', 'WAREHOUSE', 'RETAILER', 'HOSPITAL');
```

---

## Relationships Summary

| Parent Table | Child Table | Relationship | On Delete |
|--------------|-------------|--------------|-----------|
| locations | storage_units | One-to-Many | CASCADE |
| locations | routes (from) | One-to-Many | CASCADE |
| locations | routes (to) | One-to-Many | CASCADE |
| locations | demands | One-to-Many | CASCADE |
| products | demands | One-to-Many | CASCADE |

---

## Design Decisions

1. **UUID Primary Keys**: Using UUIDs for distributed-friendly identifiers and API exposure safety.

2. **Decimal for Temperature**: Using DECIMAL(5,2) allows temperatures from -999.99 to 999.99°C with 2 decimal precision.

3. **Soft Constraints via Application Layer**: Route type validation (PRODUCER→WAREHOUSE, etc.) is enforced at the application level for flexibility.

4. **CASCADE Deletes**: Orphan records are automatically removed when parent entities are deleted.

5. **Timestamps**: All tables include `created_at` for audit purposes.

---

## Query Patterns

### Get all storage units for a warehouse
```sql
SELECT * FROM storage_units WHERE location_id = ?;
```

### Get all routes from a location
```sql
SELECT * FROM routes WHERE from_location_id = ?;
```

### Get all demands for a specific date
```sql
SELECT d.*, l.name as location_name, p.name as product_name
FROM demands d
JOIN locations l ON d.location_id = l.id
JOIN products p ON d.product_id = p.id
WHERE d.date = ?;
```

### Check temperature compatibility
```sql
SELECT su.* FROM storage_units su
JOIN locations l ON su.location_id = l.id
WHERE l.type = 'WAREHOUSE'
  AND su.min_temperature <= ? -- product min temp
  AND su.max_temperature >= ?; -- product max temp
```
