# HopStay

HopStay is an India-focused travel marketplace. This repository is at the **application foundation** stage; accommodation, location, booking, payment, and other product modules are not implemented yet.

## Current workspace

- `backend/`: Java 21 and Spring Boot modular-monolith scaffold.
- `apps/web/`: Next.js App Router guest-facing web foundation.
- `apps/mobile/`: Expo / React Native iOS and Android foundation.
- `packages/design-tokens/`: Shared web/native brand tokens.
- `docs/`: Product, architecture, and phased development planning.

## Prerequisites

- Java 21
- Maven 3.9+
- Node.js 24.18.0 and npm 10+
- Docker Desktop with Compose, for local PostgreSQL/PostGIS, Redis, and MinIO

## Local development

From the repository root in PowerShell:

```powershell
docker compose up -d
npm ci
npm run dev:web
```

In another terminal, run the mobile app:

```powershell
npm run start:mobile
```

Run the backend using the local development profile:

```powershell
$env:SPRING_PROFILES_ACTIVE = "dev"
mvn -f backend\pom.xml -pl app -am spring-boot:run
```

The mobile app can be opened in Expo Go for the current scaffold. iOS simulator/device builds require the appropriate Apple tooling; Google Maps SDK configuration will be added with the location/maps phase. No map or Places requests are made by the current clients.

## Checks

```powershell
npm run validate
npm run bundle:mobile
npm run test:backend
```

The backend currently denies application routes that do not yet have an implemented authentication policy. Only the health endpoint is public. Do not loosen this default to make future APIs work; add an explicit authorization policy with the identity phase.

## Location policy

Google Places APIs and unapproved paid location-search substitutes are excluded from the MVP. Maps are renderers only; location search and markers must come from HopStay's backend. See [the platform architecture](docs/01_architecture/PLATFORM-ARCHITECTURE.md).
