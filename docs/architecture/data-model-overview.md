# Indian Travelgo — Data Model Overview

**Document Status:** Architecture & API Handoff Baseline  
**Database Engine:** PostgreSQL 16 + PostGIS + `pg_trgm` (Flyway-managed migrations)  
**Detailed Schema Reference:** [Database Design](../02_database/DATABASE-DESIGN.md) | [ER Diagram](../02_database/ER-DIAGRAM.md)

---

## 1. Migration Reality Check (Implemented vs. Planned)

| Migration / Module | Table Prefix | Status | Core Tables |
|---|---|---|---|
| `V1__extensions.sql` | — | **Implemented** | Enables `pgcrypto` / `pg_trgm` / `postgis` |
| `V2__create_identity_tables.sql` | `auth_`, `user_` | **Implemented** | `auth_users`, `auth_roles`, `auth_user_roles`, `auth_otp_challenges`, `auth_sessions`, `auth_refresh_tokens`, `user_profiles`, `user_consents`, `auth_role_requests`, `auth_audit_events` |
| `V3__create_location_tables.sql` | `loc_` | **Implemented** | `loc_states`, `loc_cities`, `loc_destinations`, `loc_attractions` (seeded with Goa, Rajasthan, Himachal Pradesh) |
| Planned `V4+` (Properties) | `prop_` | **Proposed (Not Yet Implemented)** | `prop_properties`, `prop_media`, `prop_amenities`, `prop_availability_calendar`, `prop_pricing_rules`, `prop_reviews` |
| Planned `V5+` (Bookings & Wishlist) | `book_`, `wish_` | **Proposed (Not Yet Implemented)** | `book_bookings`, `book_status_history`, `wish_items` |
| Planned `V6+` (Payments & Ledger) | `pay_` | **Proposed (Not Yet Implemented)** | `pay_orders`, `pay_transactions`, `pay_webhook_events`, `pay_refunds`, `pay_ledger_entries` |
| Planned `V7+` (Local Vendors & Onboarding) | `vend_`, `onb_` | **Proposed (Not Yet Implemented)** | `vend_providers`, `vend_vehicles`, `onb_partner_applications`, `onb_vendor_applications` |
| Planned `V8+` (Ask Me & Notifications) | `askme_`, `notif_` | **Proposed (Not Yet Implemented)** | `askme_threads`, `askme_messages`, `notif_messages`, `notif_device_tokens` |

---

## 2. High-Level Entity Relationship Diagram

```mermaid
erDiagram
    auth_users ||--o{ auth_user_roles : "holds"
    auth_users ||--|| user_profiles : "has"
    auth_users ||--o{ user_consents : "records"
    auth_users ||--o{ wish_items : "saves"
    auth_users ||--o{ book_bookings : "books"
    auth_users ||--o{ askme_threads : "asks"

    loc_states ||--o{ loc_cities : "contains"
    loc_cities ||--o{ loc_destinations : "highlights"
    loc_destinations ||--o{ loc_attractions : "curates"
    loc_cities ||--o{ prop_properties : "hosts"
    loc_cities ||--o{ vend_providers : "hosts"

    prop_properties ||--o{ prop_media : "displays"
    prop_properties ||--o{ prop_availability_calendar : "tracks"
    prop_properties ||--o{ book_bookings : "reserved_in"

    book_bookings ||--o{ pay_orders : "paid_by"
    pay_orders ||--o{ pay_webhook_events : "reconciled_by"
    vend_providers ||--o{ vend_vehicles : "lists"
```

---

## 3. Key Domain Modeling Rules

1. **Money in Paise (`BIGINT`):** All rates, fees, taxes, refunds, and ledger amounts are stored strictly as `BIGINT` paise (`starting_price_paise`, `nightly_base_paise`, `total_payable_paise`). Zero `FLOAT`/`DOUBLE` for financial columns.
2. **Spatial Indexing (`GEOGRAPHY(Point, 4326)`):** `loc_cities`, `loc_destinations`, `loc_attractions`, and planned `prop_properties` / `vend_providers` use PostGIS `GIST` indexes for fast `ST_DWithin` radial queries (`< 15ms`) without external Places APIs.
3. **No Mandatory Traveller KYC Columns:** `auth_users` and `user_profiles` store only email/phone, display name, avatar, and language. No Aadhaar/PAN columns exist for ordinary travellers.
4. **Separate Partner & Vendor Entities:** Accommodation hosts (`prop_properties` + `onb_partner_applications`) and local transport vendors (`vend_providers` + `onb_vendor_applications`) are modeled separately because their compliance gates, inventory models, and commission rules differ.
5. **Immutable Audit & Webhook Logs:** `auth_audit_events`, `user_consents`, `pay_webhook_events`, and `pay_ledger_entries` are append-only for financial and legal traceability.
