# Indian Travelgo: Entity-Relationship (ER) Architecture & Module Schematics
**Platform**: Indian Travelgo (*Stay. Explore. Ride. Discover. All in One Place*)  
**Database**: PostgreSQL 16 LTS with PostGIS  
**Document**: Architectural Data Models & Mermaid ER Diagrams  
**Path**: `docs/02_database/ER-DIAGRAM.md`  
**Status**: APPROVED / PRODUCTION-READY  

---

## 1. High-Level Modular Domain Relationships

Indian Travelgo's database is structured into bounded module domains connected via strict foreign key relationships, preserving relational integrity across the modular monolith while facilitating future microservice decomposition if ever warranted.

```mermaid
flowchart TD
    subgraph IdentityCompliance ["Auth & Identity Domain"]
        AUTH[auth_users]
        PROF[user_profiles]
        KYC[user_kyc_verifications]
        BANK[user_bank_accounts]
        AUTH --- PROF
        PROF --- KYC
        PROF --- BANK
    end

    subgraph LocationDomain ["Zero-Cost Geospatial Domain"]
        STATE[loc_states]
        CITY[loc_cities]
        DEST[loc_destinations]
        ATTR[loc_attractions]
        STATE --> CITY
        CITY --> DEST
        DEST --> ATTR
    end

    subgraph ListingsDomain ["Catalog: Stays & Vehicles"]
        PROP[prop_properties]
        HUB[veh_hubs]
        VEH[veh_vehicles]
        PROF -->|Hosts| PROP
        CITY -->|Geocoded In| PROP
        PROF -->|Operates| HUB
        CITY -->|Located In| HUB
        HUB -->|Houses Fleet| VEH
    end

    subgraph BookingPaymentDomain ["Transaction & Financial Core"]
        BOOK[book_bookings]
        B_PROP[book_property_reservations]
        B_VEH[book_vehicle_rentals]
        ORDER[pay_orders]
        JOURNAL[pay_ledger_journals]
        ENTRY[pay_ledger_entries]
        PAYOUT[pay_partner_payouts]

        PROF -->|Guest Creates| BOOK
        BOOK --- B_PROP
        PROP --- B_PROP
        BOOK --- B_VEH
        VEH --- B_VEH
        BOOK --> ORDER
        ORDER --> JOURNAL
        JOURNAL --> ENTRY
        BOOK --> PAYOUT
    end

    subgraph EngagementAdmin ["Reviews, AI & Governance"]
        REV[review_reviews]
        ASK[askme_conversations]
        DISP[admin_disputes]

        BOOK --> REV
        AUTH --> ASK
        BOOK --> DISP
    end
```

---

## 2. Detailed Comprehensive Mermaid ER Diagram

```mermaid
erDiagram
    %% ==========================================
    %% AUTH & USER MODULE
    %% ==========================================
    auth_users ||--|| user_profiles : "has profile (1:1)"
    auth_users ||--o{ auth_refresh_tokens : "owns sessions (1:N)"
    auth_users ||--o{ auth_otp_logs : "requests OTPs (1:N)"
    user_profiles ||--o{ user_kyc_verifications : "submits KYC (1:N)"
    user_profiles ||--o{ user_bank_accounts : "registers bank accounts (1:N)"
    user_profiles ||--o{ user_consent_logs : "records consents (1:N)"

    auth_users {
        UUID id PK
        VARCHAR phone_e164 UK
        VARCHAR email UK
        BOOLEAN is_phone_verified
        auth_role_enum_array roles
        TIMESTAMPTZ created_at
    }

    user_profiles {
        UUID id PK, FK
        VARCHAR first_name
        VARCHAR last_name
        VARCHAR state_code
        VARCHAR city
        VARCHAR pincode
    }

    user_kyc_verifications {
        UUID id PK
        UUID user_id FK
        VARCHAR pan_number UK
        VARCHAR aadhaar_masked
        VARCHAR driving_license_number
        VARCHAR commercial_permit_number
        kyc_status_enum status
    }

    user_bank_accounts {
        UUID id PK
        UUID user_id FK
        VARCHAR account_holder_name
        TEXT account_number_encrypted
        VARCHAR ifsc_code
        BOOLEAN is_primary
    }

    %% ==========================================
    %% LOCATION MODULE
    %% ==========================================
    loc_states ||--o{ loc_cities : "contains cities (1:N)"
    loc_cities ||--o{ loc_destinations : "contains tourist hubs (1:N)"
    loc_destinations ||--o{ loc_attractions : "features spots (1:N)"

    loc_states {
        VARCHAR code PK
        VARCHAR name UK
        VARCHAR gst_state_code UK
    }

    loc_cities {
        UUID id PK
        VARCHAR state_code FK
        VARCHAR name
        VARCHAR slug UK
        GEOMETRY coordinates
    }

    loc_destinations {
        UUID id PK
        UUID city_id FK
        VARCHAR name
        VARCHAR slug UK
        GEOMETRY coordinates
    }

    loc_attractions {
        UUID id PK
        UUID destination_id FK
        VARCHAR name
        VARCHAR category
        BIGINT entry_fee_paise
        GEOMETRY coordinates
    }

    %% ==========================================
    %% ACCOMMODATION MODULE
    %% ==========================================
    user_profiles ||--o{ prop_properties : "hosts properties (1:N)"
    loc_cities ||--o{ prop_properties : "located in city (1:N)"
    prop_properties ||--o{ prop_amenities : "offers amenities (1:N)"
    prop_properties ||--o{ prop_photos : "displays photos (1:N)"
    prop_properties ||--o{ prop_pricing_rules : "has surge rules (1:N)"
    prop_properties ||--o{ prop_availability : "has calendar locks (1:N)"

    prop_properties {
        UUID id PK
        UUID host_id FK
        UUID city_id FK
        VARCHAR title
        property_type_enum property_type
        property_status_enum status
        BIGINT base_tariff_paise
        BIGINT cleaning_fee_paise
        INT max_guests
        GEOMETRY coordinates
    }

    %% ==========================================
    %% VEHICLE RENTAL MODULE
    %% ==========================================
    user_profiles ||--o{ veh_hubs : "operates hubs (1:N)"
    loc_cities ||--o{ veh_hubs : "situated in city (1:N)"
    veh_hubs ||--o{ veh_vehicles : "parks fleet (1:N)"
    user_profiles ||--o{ veh_vehicles : "owns vehicle (1:N)"
    veh_vehicles ||--o{ veh_inspections : "undergoes inspections (1:N)"

    veh_hubs {
        UUID id PK
        UUID provider_id FK
        UUID city_id FK
        VARCHAR name
        GEOMETRY coordinates
        VARCHAR contact_phone
    }

    veh_vehicles {
        UUID id PK
        UUID provider_id FK
        UUID hub_id FK
        VARCHAR registration_number UK
        vehicle_category_enum category
        BIGINT daily_rate_paise
        BIGINT security_deposit_paise
        vehicle_status_enum status
        BOOLEAN is_commercial_permit_verified
    }

    veh_inspections {
        UUID id PK
        UUID vehicle_id FK
        UUID booking_id FK
        inspection_type_enum inspection_type
        INT odometer_reading_km
        INT fuel_percentage
        TEXT photo_front_url
        TEXT photo_back_url
        BOOLEAN handover_otp_verified
    }

    %% ==========================================
    %% BOOKING & RESERVATION MODULE
    %% ==========================================
    user_profiles ||--o{ book_bookings : "reserves (1:N)"
    book_bookings ||--|| book_property_reservations : "stay details (1:1)"
    book_bookings ||--|| book_vehicle_rentals : "rental details (1:1)"
    prop_properties ||--o{ book_property_reservations : "booked dates (1:N)"
    veh_vehicles ||--o{ book_vehicle_rentals : "rented schedule (1:N)"
    book_bookings ||--o| book_cancellations : "cancellation (1:0..1)"

    book_bookings {
        UUID id PK
        VARCHAR booking_reference UK
        UUID guest_id FK
        booking_type_enum booking_type
        booking_status_enum status
        BIGINT base_amount_paise
        BIGINT gst_section_9_5_paise
        BIGINT security_deposit_paise
        BIGINT total_amount_paise
    }

    book_property_reservations {
        UUID id PK
        UUID booking_id FK, UK
        UUID property_id FK
        DATE check_in_date
        DATE check_out_date
        INT num_guests
    }

    book_vehicle_rentals {
        UUID id PK
        UUID booking_id FK, UK
        UUID vehicle_id FK
        UUID hub_id FK
        TIMESTAMPTZ start_time
        TIMESTAMPTZ end_time
        BOOLEAN driving_license_verified
    }

    %% ==========================================
    %% FINANCIAL & IMMUTABLE LEDGER MODULE
    %% ==========================================
    book_bookings ||--o{ pay_orders : "gateway attempts (1:N)"
    pay_ledger_journals ||--|{ pay_ledger_entries : "contains balanced lines (1:N)"
    pay_ledger_accounts ||--o{ pay_ledger_entries : "account transactions (1:N)"
    book_bookings ||--o{ pay_partner_payouts : "scheduled payouts (1:N)"
    user_profiles ||--o{ pay_partner_payouts : "partner receives (1:N)"

    pay_orders {
        UUID id PK
        UUID booking_id FK
        UUID user_id FK
        VARCHAR rzp_order_id UK
        BIGINT amount_paise
        pay_order_status_enum status
        VARCHAR receipt_reference UK
    }

    pay_ledger_accounts {
        VARCHAR account_code PK
        VARCHAR account_name
        VARCHAR account_type
        VARCHAR normal_balance
    }

    pay_ledger_journals {
        UUID id PK
        pay_transaction_type_enum transaction_type
        UUID reference_id
        VARCHAR idempotency_key UK
    }

    pay_ledger_entries {
        UUID id PK
        UUID journal_id FK
        VARCHAR account_code FK
        BIGINT debit_paise
        BIGINT credit_paise
    }

    pay_partner_payouts {
        UUID id PK
        UUID booking_id FK
        UUID partner_id FK
        VARCHAR payout_type
        BIGINT gross_amount_paise
        BIGINT commission_amount_paise
        BIGINT tds_amount_paise
        BIGINT net_payout_paise
        TIMESTAMPTZ eligible_at
        pay_payout_status_enum status
    }

    %% ==========================================
    %% REVIEWS & DISPUTES
    %% ==========================================
    book_bookings ||--o| review_reviews : "guest review (1:0..1)"
    review_reviews ||--o| review_responses : "partner reply (1:0..1)"
    book_bookings ||--o{ admin_disputes : "disputed claims (1:N)"

    review_reviews {
        UUID id PK
        UUID booking_id FK, UK
        UUID author_id FK
        UUID property_id FK
        UUID vehicle_id FK
        INT rating
        TEXT review_text
    }

    admin_disputes {
        UUID id PK
        UUID booking_id FK
        UUID raised_by FK
        VARCHAR dispute_category
        BIGINT claim_amount_paise
        dispute_status_enum status
    }
```

---

## 3. Relational Cardinalities & Constraint Rules

### 3.1 Referential Integrity (`ON DELETE` Matrix)

| Parent Table | Child Table | Foreign Key Column | Action | Architectural Justification |
| :--- | :--- | :--- | :--- | :--- |
| `auth_users` | `user_profiles` | `id` | `CASCADE` | User profile cannot exist without identity credential |
| `user_profiles` | `prop_properties` | `host_id` | `RESTRICT` | Cannot delete host profile while active properties exist |
| `prop_properties` | `prop_photos` | `property_id` | `CASCADE` | Listing deletion removes associated gallery records |
| `prop_properties` | `book_property_reservations`| `property_id` | `RESTRICT` | Permanent preservation of historical booking audit logs |
| `book_bookings` | `pay_orders` | `booking_id` | `RESTRICT` | Financial gateway orders cannot be orphaned or deleted |
| `pay_ledger_journals` | `pay_ledger_entries` | `journal_id` | `RESTRICT` | Immutable ledger: Journal and balanced lines cannot be deleted |
| `pay_ledger_accounts` | `pay_ledger_entries` | `account_code` | `RESTRICT` | Chart of accounts entries must preserve referential integrity |

### 3.2 Polymorphic Review & Booking Structure
To prevent relational schema bloat while keeping single sources of truth:
- **`book_bookings`**: Acts as the master transaction root containing financial aggregations (`total_amount_paise`, `gst_section_9_5_paise`). It links 1:1 with either `book_property_reservations` (for Stays) OR `book_vehicle_rentals` (for Commercial Vehicles).
- **`review_reviews`**: Checked via database constraint `chk_review_target`:
  ```sql
  CONSTRAINT chk_review_target CHECK (
      (property_id IS NOT NULL AND vehicle_id IS NULL) OR
      (vehicle_id IS NOT NULL AND property_id IS NULL)
  )
  ```
  This ensures a review belongs either to a Property or a Vehicle, never both and never neither.

---

## 4. Geospatial & Trigram Indexing Strategies

### 4.1 PostGIS Spatial Indexing (`GIST`)
- Indexed Columns: `coordinates` (`GEOMETRY(Point, 4326)`) on `loc_cities`, `loc_destinations`, `loc_attractions`, `prop_properties`, and `veh_hubs`.
- Query Pattern: Radius proximity search:
  ```sql
  -- Find commercial vehicle hubs within 10 km radius of guest location
  SELECT hub.id, hub.name, ST_DistanceSphere(hub.coordinates, ST_SetSRID(ST_MakePoint(73.7438, 15.5494), 4326)) AS distance_meters
  FROM veh_hubs hub
  WHERE ST_DWithin(hub.coordinates, ST_SetSRID(ST_MakePoint(73.7438, 15.5494), 4326), 0.09) -- ~10 km
  ORDER BY distance_meters ASC
  LIMIT 20;
  ```

### 4.2 In-House Fuzzy Autocomplete Indexing (`GIN` with `gin_trgm_ops`)
- Indexed Columns: `name` on `loc_destinations`, `loc_attractions`, `loc_cities`, and `title` on `prop_properties`.
- Query Pattern: Zero-cost instant typeahead:
  ```sql
  -- User types "anjna bech" -> Matches "Anjuna Beach" via Trigram similarity
  SELECT id, name, similarity(name, 'anjna bech') AS sim_score
  FROM loc_attractions
  WHERE name % 'anjna bech'
  ORDER BY sim_score DESC
  LIMIT 5;
  ```
