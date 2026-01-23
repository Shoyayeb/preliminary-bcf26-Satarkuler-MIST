-- FrostByte Logistics Database Initialization Script
-- This script runs automatically when the PostgreSQL container starts
-- PostgreSQL DDL Script
-- Version: 1.0

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
DO $$ BEGIN
    CREATE TYPE location_type AS ENUM ('PRODUCER', 'WAREHOUSE', 'RETAILER', 'HOSPITAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;



CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type location_type NOT NULL,
    city VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_locations_type ON locations(type);

-- ---------------------------------------------

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    min_temperature DECIMAL(5,2) NOT NULL,
    max_temperature DECIMAL(5,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_products_temp_range CHECK (min_temperature <= max_temperature)
);

-- ---------------------------------------------

CREATE TABLE IF NOT EXISTS storage_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL,
    min_temperature DECIMAL(5,2) NOT NULL,
    max_temperature DECIMAL(5,2) NOT NULL,
    capacity INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_storage_units_location 
        FOREIGN KEY (location_id) 
        REFERENCES locations(id) 
        ON DELETE CASCADE,

    CONSTRAINT chk_storage_units_temp_range CHECK (min_temperature <= max_temperature),

    CONSTRAINT chk_storage_units_capacity CHECK (capacity > 0)
);
CREATE INDEX IF NOT EXISTS idx_storage_units_location_id ON storage_units(location_id);

-- ---------------------------------------------

CREATE TABLE IF NOT EXISTS routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_location_id UUID NOT NULL,
    to_location_id UUID NOT NULL,
    capacity INTEGER NOT NULL,
    min_shipment INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_routes_from_location 
        FOREIGN KEY (from_location_id) 
        REFERENCES locations(id) 
        ON DELETE CASCADE,
    
    CONSTRAINT fk_routes_to_location 
        FOREIGN KEY (to_location_id) 
        REFERENCES locations(id) 
        ON DELETE CASCADE,

    CONSTRAINT chk_routes_capacity CHECK (capacity > 0),
    CONSTRAINT chk_routes_min_shipment CHECK (min_shipment > 0),
    CONSTRAINT chk_routes_shipment_capacity CHECK (min_shipment <= capacity)
);

CREATE INDEX IF NOT EXISTS idx_routes_from_location_id ON routes(from_location_id);
CREATE INDEX IF NOT EXISTS idx_routes_to_location_id ON routes(to_location_id);
CREATE INDEX IF NOT EXISTS idx_routes_from_to ON routes(from_location_id, to_location_id);

-- ---------------------------------------------

CREATE TABLE IF NOT EXISTS demands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id UUID NOT NULL,
    product_id UUID NOT NULL,
    date DATE NOT NULL,
    min_quantity INTEGER NOT NULL,
    max_quantity INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    

    CONSTRAINT fk_demands_location 
        FOREIGN KEY (location_id) 
        REFERENCES locations(id) 
        ON DELETE CASCADE,

    CONSTRAINT fk_demands_product 
        FOREIGN KEY (product_id) 
        REFERENCES products(id) 
        ON DELETE CASCADE,

    CONSTRAINT chk_demands_min_quantity CHECK (min_quantity > 0),
    CONSTRAINT chk_demands_max_quantity CHECK (max_quantity > 0),
    CONSTRAINT chk_demands_quantity_range CHECK (min_quantity <= max_quantity)
);


CREATE INDEX IF NOT EXISTS idx_demands_date ON demands(date);
CREATE INDEX IF NOT EXISTS idx_demands_location_id ON demands(location_id);
CREATE INDEX IF NOT EXISTS idx_demands_product_id ON demands(product_id);
CREATE INDEX IF NOT EXISTS idx_demands_date_location ON demands(date, location_id);

