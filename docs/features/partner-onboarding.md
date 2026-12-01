# Feature Specification: Accommodation Partner Onboarding (Host Verification)

**Feature ID:** `FEAT-12`  
**Status:** Proposed / Phase 02, Phase 03 & Phase 08 Planning Baseline  
**Primary Platforms:** Web Partner Portal (Next.js 15 primary), Mobile Host Onboarding (`Profile` -> `List Your Stay`)  
**Primary Navigation Touchpoints:** `Profile` tab -> `Become an Accommodation Partner` / `Host Dashboard`  
**Related Docs:** [Product Requirements & MVP](../00_PRODUCT_AND_MVP.md) | [Vendor Onboarding](vendor-onboarding.md) | [Property Management](property-management.md) | [Phase 12 Admin Backoffice](../04_phases/phase-12-admin-backoffice.md)

---

## 1. Feature Overview & Separation Rules

Accommodation Partner Onboarding converts an authenticated TravelGo user into a verified Accommodation Host (`ROLE_HOST`) capable of publishing homestays, villas, heritage havelis, eco-cottages, hostels, and boutique hotels on Indian Travelgo.

### Critical Separation & Compliance Rules
1. **Strictly SEPARATE from Local Vendor Onboarding:**
   - Accommodation partners (`ROLE_HOST`) and Local Service Vendors (`ROLE_VENDOR` — scooters, bikes, cars, local transport) follow **completely separate onboarding flows**, document checklists, review queues, and commercial terms. A user who operates both a homestay and a scooter rental completes each onboarding flow independently.
2. **Traveller vs. Partner Compliance Boundary:**
   - Ordinary travellers (`ROLE_GUEST`) NEVER submit Aadhaar/PAN/selfie.
   - Accommodation Partners undergo structured partner & payout verification **before** their properties can move to `PUBLISHED`, aligned with Indian tax/payout compliance (e.g., PAN / Bank Account verification for INR payouts, GSTIN if registered, and property ownership/authorization proof). Payment-provider payout compliance is handled via verified payout onboarding where legally applicable.
3. **Commercial Terms Transparency (Proposed / Open Commission):**
   - Accommodation stays are TravelGo's primary revenue vertical.
   - **Commission Rate Status:** An **8% accommodation commission** has been previously proposed, and the exact final commission rate is **STILL TO BE FINALIZED** (`PROPOSED / OPEN`). During onboarding, partners review and accept the currently active platform partner terms version without misleading fixed promises.
4. **Document Upload != Verification:** Uploading documents transitions partner status to `SUBMITTED_FOR_REVIEW`, never `VERIFIED`. Only an audited admin review (`APPROVE` / `REQUEST_CHANGES` / `REJECT`) grants `VERIFIED_HOST` status.

---

## 2. User Journey (Mermaid Diagram)

```mermaid
flowchart TD
    A["Authenticated User taps 'List Your Stay / Become a Host' in Profile Tab"] --> B["Dedicated Accommodation Partner Welcome: Explain Stay Hosting, Payouts & Proposed/Configurable Commission Terms"]
    B --> C["Step 1: Host Profile & Property Business Type (Individual Homeowner / Registered Hospitality Business)"]
    C --> D["Step 2: Contact & Property Address Details (Bound to Internal TravelGo City/Locality)"]
    D --> E["Step 3: Scoped Host Verification & Payout Details (PAN/Tax Info, Bank IFSC/Account for INR Payouts, Property Authorization/Utility Proof)"]
    E --> F{"Client & Server Format Validation"}
    F -- "Invalid IFSC / PAN Format / Missing Mandatory Proof" --> F1["Inline Field Error in #F36B45 -> Stay on Step 3"]
    F1 --> E
    F -- "Valid" --> G["Upload Documents via Presigned Secure URLs (S3-Compatible Private Bucket)"]
    G --> H{"Upload Succeeded?"}
    H -- "Network / File Size > 10MB Error" --> H1["Show Retry Upload per File"]
    H1 --> G
    H -- "Uploaded" --> I["Step 4: Accept Accommodation Partner Terms & Submit -> POST /api/v1/partners/accommodation/onboarding/submit"]

    I --> J["Status -> PENDING_VERIFICATION (Host can create DRAFT property listings while waiting)"]
    J --> K["Admin Backoffice Review Queue (Audit Logged)"]
    K --> L{"Admin Review Decision"}
    L -- "Changes Requested (e.g., Blurry Bank Proof / Mismatched Name)" --> M["Notify Host (In-App + Email) -> Re-open Highlighted Step for Resubmission"]
    M --> E
    L -- "Rejected (Ineligible / Fraudulent)" --> N["Status -> REJECTED with Audited Reason + Support Appeal Path"]
    L -- "Approved" --> O["Grant ROLE_HOST + VERIFIED_HOST -> Unlock Property Submission to Live Marketplace"]
```

---

## 3. Onboarding Steps & Collected Information

1. **Partner Classification:** Individual Homestay Host vs. Registered Entity (LLP/Pvt Ltd/Proprietorship).
2. **Host Identity & Tax Info (Scoped to Payout/Host Compliance Only):** Legal name, PAN (for statutory TDS/payout compliance where applicable), optional GSTIN (mandatory if above statutory threshold or GST-registered), and emergency caretaker contact.
3. **Bank Payout Account:** Account holder name, Bank Account Number, IFSC code (verified via penny-drop/gateway beneficiary verification where supported by payment partner).
4. **Property Authorization Proof:** Electricity/water bill, lease/NOC, or municipal property registration showing right to host at the listed premises.
5. **Agreement Acceptance:** Explicit acceptance of Accommodation Partner Agreement (referencing active policy version; commission rate clearly displayed as current policy / proposed 8% still to be finalized if pre-launch).

---

## 4. Proposed API Contracts (Not Yet Implemented)

1. **`GET /api/v1/partners/accommodation/onboarding`** — *Proposed API Contract (Not Yet Implemented)*
   - Returns current accommodation partner onboarding status (`NOT_STARTED`, `DRAFT`, `PENDING_VERIFICATION`, `CHANGES_REQUESTED`, `APPROVED`, `REJECTED`), saved step data (masked sensitive numbers), and reviewer notes.
2. **`PUT /api/v1/partners/accommodation/onboarding`** — *Proposed API Contract (Not Yet Implemented)*
   - Auto-saves onboarding step data without requiring completion of all steps.
3. **`POST /api/v1/partners/accommodation/onboarding/documents/presign`** — *Proposed API Contract (Not Yet Implemented)*
   - Issues short-lived presigned upload URL for private compliance bucket (never publicly readable).
4. **`POST /api/v1/partners/accommodation/onboarding/submit`** — *Proposed API Contract (Not Yet Implemented)*
   - Validates completeness, records partner agreement consent, and queues application for admin audit.

---

## 5. Acceptance Criteria

1. Accommodation Partner Onboarding is completely independent from Local Vendor Onboarding (`vendor-onboarding.md`) in UI navigation, data schema, and API endpoints.
2. An accommodation partner cannot publish a property (`PUBLISHED`) until admin verification approves their onboarding status (`APPROVED`).
3. Sensitive documents are uploaded strictly to private encrypted storage via presigned URLs and masked when read back (e.g., `XXXXXX1234`).
4. Any `CHANGES_REQUESTED` decision specifies exact field-level feedback and allows targeted re-upload without wiping unrelated steps.
5. Onboarding copy transparently labels the accommodation commission terms as governed by active admin policy (and notes proposed 8% is subject to finalization in pre-launch docs).
