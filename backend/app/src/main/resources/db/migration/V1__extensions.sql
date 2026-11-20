-- ============================================================================
-- Migration: V1__extensions.sql
-- Description: Enable PostgreSQL Extensions for Geo-Spatial, Crypto, and Trigram Search
-- Target Database: PostgreSQL 16 (travellgo_db)
-- Author: TravellGo Core Architecture Team
-- ============================================================================

-- 1. PostGIS Extension: Used for geo-spatial distance, bounding box & location calculations
CREATE EXTENSION IF NOT EXISTS postgis;

-- 2. pgcrypto Extension: Used for UUID generation (gen_random_uuid) and AES-256 encryption functions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 3. pg_trgm Extension: Used for trigram fuzzy string matching in location & listing autocomplete
CREATE EXTENSION IF NOT EXISTS pg_trgm;
