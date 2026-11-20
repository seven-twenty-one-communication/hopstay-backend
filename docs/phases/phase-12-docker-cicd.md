# Phase 12: Docker, CI/CD & Deployment Infrastructure

> **Document Version:** 1.0  
> **Last Updated:** 2026-11-20  
> **Status:** Production Specification  
> **Targets:** Docker Engine, Docker Compose, GitHub Actions, Cloud Hosting  
> **Repository Config:** Root `/Dockerfile`, `/docker-compose.yml`, `/.github/workflows/`

---

## 1. Objective

Establish an enterprise-grade containerization, continuous integration, continuous delivery (CI/CD), and multi-cloud deployment pipeline for the TravellGo **Modular Monolith**. This phase delivers optimized multi-stage Docker builds for the Spring Boot 3.4.x backend and Next.js 15 frontend, an automated developer orchestration environment via Docker Compose (PostgreSQL 16 with PostGIS, Redis 7, MinIO local S3 emulator), automated GitHub Actions test and deployment workflows, and comprehensive deployment runbooks targeting cost-effective cloud platforms for the Indian travel marketplace.

---

## 2. Scope

### In-Scope
- **Multi-Stage Containerization**:
  - Backend: Java 21 LTS Maven build containerizing into `eclipse-temurin:21-jre-alpine` with layered Spring Boot extracts.
  - Frontend: Node.js 20 Alpine builder with Next.js standalone output mode and minimal production footprint.
- **Orchestration Configurations**:
  - `docker-compose.yml` (Development): PostgreSQL 16 + PostGIS, Redis 7 Alpine, MinIO (S3 mock), Spring Boot monolith (port 8080), Next.js frontend (port 3000).
  - `docker-compose.prod.yml` (Production): Containerized application instances wired to managed cloud databases and external object stores.
- **Continuous Integration Pipeline (`.github/workflows/ci.yml`)**:
  - Static code analysis and linting (Checkstyle, ESLint).
  - Automated unit and integration testing via Testcontainers (PostgreSQL + Redis).
  - Automated Docker image creation and pushing to GitHub Container Registry (`ghcr.io`).
- **Continuous Deployment Pipeline (`.github/workflows/deploy.yml`)**:
  - Automated deployment triggers on release tags or manual dispatch.
  - Automated Flyway schema migration execution prior to rolling container update.
  - Post-deployment automated health check probe verification (`/actuator/health`).
- **Cloud Deployment Matrix & Budget Plans**:
  - Detailed hosting architecture and pricing options (Railway, Render, DigitalOcean, AWS) calibrated in Indian Rupees (INR).
- **Environment Configuration & Secrets Isolation**:
  - Comprehensive `.env.example` and `application-prod.yml` with strict zero-hardcoded-secret enforcement.

### Out-of-Scope
- Kubernetes / Helm chart management (unnecessary complexity for a modular monolith at this stage).
- Multi-region active-active database clustering (single managed PostgreSQL instance in AWS `ap-south-1` / Mumbai region is sufficient).

---

## 3. Prerequisites (Phase Dependencies)

| Dependent Module / Phase | Prerequisite Artifact | Purpose |
|:---|:---|:---|
| **Phase 0: Project Setup** | Root `pom.xml`, Maven multi-module parent | Compiles `common` and `app` modules into a single bootable JAR. |
| **Phases 1–10: Monolith Modules** | Flyway migrations `V1` to `V12` in `resources/db/migration` | Ensures database auto-initialization on startup. |
| **Phase 11: Frontend** | `frontend/package.json`, `next.config.js` | Generates standalone Next.js production build artifacts. |
| **Spring Actuator** | `spring-boot-starter-actuator` | Exposes liveness and readiness health probes for Docker/Cloud orchestrators. |

---

## 4. Business Logic & Deployment Architecture

### 4.1 Deployment Architecture Overview
TravellGo operates as a **single deployable Spring Boot JAR** alongside a **single Next.js frontend application**, connected to managed cloud persistence layers in the Indian region (`ap-south-1` Mumbai) to maintain minimal latency (<30ms).

```mermaid
flowchart TD
    subgraph ClientLayer [Client & Edge Layer]
        Users[Indian Travelers & Hosts] --> Cloudflare[Cloudflare CDN / DNS / Free SSL]
    end

    subgraph HostEnv [Production Cloud Environment - ap-south-1 Mumbai]
        Cloudflare -->|Port 443 / HTTPS| NextFrontend[Next.js 15 Frontend Container :3000]
        Cloudflare -->|/api/* HTTPS| SpringBackend[Spring Boot Modular Monolith JAR :8080]
        NextFrontend -->|SSR API Calls| SpringBackend
        
        SpringBackend -->|Read/Write Pool| ManagedPG[(Managed PostgreSQL 16 + PostGIS)]
        SpringBackend -->|Cache & Date Locks| ManagedRedis[(Managed Redis 7)]
        SpringBackend -->|Asset Storage| S3Bucket[(AWS S3 / Indian Bucket)]
    end

    subgraph ExternalIntegrations [Indian Third-Party APIs]
        SpringBackend -->|Payment Escrow| Razorpay[Razorpay API]
        SpringBackend -->|DLT-Approved SMS| Fast2SMS[Fast2SMS Gateway]
        SpringBackend -->|Place Recommendations| Gemini[Google Gemini API]
    end
```

### 4.2 Production Pipeline Execution Sequence
1. Developer pushes code to `main` branch.
2. GitHub Actions runs `.github/workflows/ci.yml`:
   - Runs Maven verify with Testcontainers.
   - Builds Next.js frontend and checks type safety.
   - Builds and tags Docker images.
3. On release tag creation (e.g. `v1.0.4`), `.github/workflows/deploy.yml` triggers:
   - Connects to production environment.
   - Runs Flyway database migrations (`flyway:migrate`).
   - Pulls newly tagged Docker images.
   - Executes zero-downtime rolling restart.
   - Pings `https://api.travellgo.in/actuator/health` to confirm `STATUS: UP`.

---

## 5. Database Changes & Migration Management

### 5.1 Flyway Automated Migration Strategy
- Flyway migrations are located in `backend/app/src/main/resources/db/migration/`:
  - `V1__init_auth.sql`
  - `V2__create_user_profiles.sql`
  - `V3__create_property_tables.sql`
  - `V4__postgis_search_setup.sql`
  - `V5__create_booking_tables.sql`
  - `V6__create_payment_tables.sql`
  - `V7__create_review_tables.sql`
  - `V8__create_notification_tables.sql`
  - `V9__create_explore_tables.sql`
  - `V12__create_admin_tables.sql`
- In local development, Flyway executes automatically on Spring Boot application startup (`spring.flyway.enabled=true`).
- In production CI/CD, the deployment workflow executes migrations explicitly before starting the updated application container.

---

## 6. Backend Tasks (Implementation Checklist)

- [ ] **Multi-Stage Backend Dockerfile (`/Dockerfile`)**:
  - [ ] Stage 1 (Builder): Maven 3.9 + Eclipse Temurin 21; caching `~/.m2` dependency layer; builds fat JAR.
  - [ ] Stage 2 (Extractor): Extracts application layers (`dependencies`, `spring-boot-loader`, `snapshot-dependencies`, `application`) for optimal Docker caching.
  - [ ] Stage 3 (Runtime): Lightweight `eclipse-temurin:21-jre-alpine` running as a non-privileged `travellgo` user.
  - [ ] Set JVM options: `-XX:+UseZGC -XX:MaxRAMPercentage=75.0 -Duser.timezone=Asia/Kolkata`.
- [ ] **Development Docker Compose (`/docker-compose.yml`)**:
  - [ ] PostgreSQL 16 with PostGIS extension (`postgis/postgis:16-3.4-alpine`) on port `5432`.
  - [ ] Redis 7 Alpine with persistent append-only storage on port `6379`.
  - [ ] MinIO local object storage on ports `9000` (API) and `9001` (Console) with automatic bucket creation for `travellgo-media`.
  - [ ] Backend container linked with health dependencies.
  - [ ] Frontend container mounted for live development.
- [ ] **Production Configuration (`application-prod.yml`)**:
  - [ ] Dynamic variable injection for PostgreSQL JDBC URL, credentials, Hikari pool sizing.
  - [ ] Redis standalone/cluster URL with SSL (`rediss://`).
  - [ ] AWS S3 credentials and bucket name (`travellgo-prod-media-mumbai`).
  - [ ] Strict CORS configuration restricted to `https://travellgo.in` and `https://www.travellgo.in`.
- [ ] **GitHub Actions Workflows**:
  - [ ] Create `.github/workflows/ci.yml` (Maven test, ESLint, Docker build).
  - [ ] Create `.github/workflows/deploy.yml` (automated SSH / webhook deploy script).

---

## 7. Frontend Tasks (Next.js 15 Docker Setup)

- [ ] **Multi-Stage Frontend Dockerfile (`/frontend/Dockerfile`)**:
  - [ ] Stage 1 (Dependencies): Node 20 Alpine, caching `pnpm-lock.yaml` or `package-lock.json`.
  - [ ] Stage 2 (Builder): Compiles Next.js application with `output: 'standalone'` in `next.config.js`.
  - [ ] Stage 3 (Runtime): Minimal Alpine image; copies public assets and `.next/standalone`; non-root `nextjs` user.
- [ ] **Environment Variable Wiring**:
  - [ ] Bake build-time public variables (`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`).
  - [ ] Configure client-side proxy or absolute path mapping.

---

## 8. API Contracts & Infrastructure Endpoints

### 8.1 Health Check API (`GET /actuator/health`)
Used by Docker health probes, AWS Target Groups, and UptimeRobot.

**Response `200 OK`**:
```json
{
  "status": "UP",
  "components": {
    "db": {
      "status": "UP",
      "details": {
        "database": "PostgreSQL",
        "validationQuery": "isValid()"
      }
    },
    "redis": {
      "status": "UP",
      "details": {
        "version": "7.2.4"
      }
    },
    "diskSpace": {
      "status": "UP",
      "details": {
        "total": 104857600000,
        "free": 64857600000,
        "threshold": 10485760
      }
    }
  }
}
```

### 8.2 Application Info API (`GET /actuator/info`)
Provides build and Git commit metadata for operational verification.

**Response `200 OK`**:
```json
{
  "app": {
    "name": "TravellGo Modular Monolith",
    "version": "1.0.0",
    "java": {
      "version": "21.0.5"
    },
    "environment": "production",
    "region": "ap-south-1"
  }
}
```

---

## 9. Configuration Files & Manifests

### 9.1 Multi-Stage Backend Dockerfile (`/Dockerfile`)

```dockerfile
# ==========================================
# Stage 1: Build JAR using Maven & Java 21
# ==========================================
FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build

# Copy root POM and module definitions
COPY pom.xml .
COPY backend/pom.xml backend/pom.xml
COPY backend/common/pom.xml backend/common/pom.xml
COPY backend/app/pom.xml backend/app/pom.xml

# Download dependencies (cached layer)
RUN mvn -B -f backend/pom.xml dependency:go-offline

# Copy source code and build
COPY backend/common/src backend/common/src
COPY backend/app/src backend/app/src
RUN mvn -B -f backend/pom.xml clean package -DskipTests

# ==========================================
# Stage 2: Extract Spring Boot Layered JAR
# ==========================================
FROM eclipse-temurin:21-jre-alpine AS extractor
WORKDIR /build
COPY --from=builder /build/backend/app/target/*.jar app.jar
RUN java -Djarmode=layertools -jar app.jar extract

# ==========================================
# Stage 3: Minimal Production Alpine Runtime
# ==========================================
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

# Install curl for container healthcheck
RUN apk add --no-cache curl tzdata && \
    cp /usr/share/zoneinfo/Asia/Kolkata /etc/localtime && \
    echo "Asia/Kolkata" > /etc/timezone

# Create non-root system user
RUN addgroup -S travellgo && adduser -S travellgo -G travellgo
USER travellgo:travellgo

# Copy extracted layers in optimal caching order
COPY --from=extractor --chown=travellgo:travellgo /build/dependencies/ ./
COPY --from=extractor --chown=travellgo:travellgo /build/spring-boot-loader/ ./
COPY --from=extractor --chown=travellgo:travellgo /build/snapshot-dependencies/ ./
COPY --from=extractor --chown=travellgo:travellgo /build/application/ ./

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:8080/actuator/health || exit 1

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-Duser.timezone=Asia/Kolkata", \
  "org.springframework.boot.loader.launch.JarLauncher"]
```

### 9.2 Frontend Standalone Dockerfile (`/frontend/Dockerfile`)

```dockerfile
# ==========================================
# Stage 1: Install Dependencies
# ==========================================
FROM node:20-alpine AS deps
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci

# ==========================================
# Stage 2: Build Next.js Application
# ==========================================
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY frontend/ .

# Bake build arguments for production client assets
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_RAZORPAY_KEY_ID
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_RAZORPAY_KEY_ID=${NEXT_PUBLIC_RAZORPAY_KEY_ID}
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

# ==========================================
# Stage 3: Minimal Production Runner
# ==========================================
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

CMD ["node", "server.js"]
```

### 9.3 Local Development Orchestration (`/docker-compose.yml`)

```yaml
version: '3.8'

services:
  postgres:
    image: postgis/postgis:16-3.4-alpine
    container_name: travellgo-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: travellgo_db
      POSTGRES_USER: travellgo_user
      POSTGRES_PASSWORD: travellgo_secret_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U travellgo_user -d travellgo_db"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: travellgo-redis
    restart: unless-stopped
    command: redis-server --appendonly yes
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  minio:
    image: minio/minio:RELEASE.2024-05-10T01-41-38Z
    container_name: travellgo-minio
    restart: unless-stopped
    environment:
      MINIO_ROOT_USER: minio_admin
      MINIO_ROOT_PASSWORD: minio_secret_password
    command: server /data --console-address ":9001"
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio_data:/data

  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: travellgo-backend
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    ports:
      - "8080:8080"
    environment:
      SPRING_PROFILES_ACTIVE: local
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/travellgo_db
      SPRING_DATASOURCE_USERNAME: travellgo_user
      SPRING_DATASOURCE_PASSWORD: travellgo_secret_password
      SPRING_DATA_REDIS_HOST: redis
      SPRING_DATA_REDIS_PORT: 6379
      AWS_S3_ENDPOINT: http://minio:9000
      AWS_S3_ACCESS_KEY: minio_admin
      AWS_S3_SECRET_KEY: minio_secret_password
      AWS_S3_BUCKET: travellgo-media
      JWT_SECRET: c2VjdXJlX3RyYXZlbGxnby1wbGF0Zm9ybS1qd3Qtc2VjcmV0LWtleS0yNTZiaXQ=

  frontend:
    build:
      context: .
      dockerfile: frontend/Dockerfile
      args:
        NEXT_PUBLIC_API_BASE_URL: http://localhost:8080/api/v1
        NEXT_PUBLIC_RAZORPAY_KEY_ID: rzp_test_TravellGoDemo123
    container_name: travellgo-frontend
    restart: unless-stopped
    depends_on:
      - backend
    ports:
      - "3000:3000"

volumes:
  postgres_data:
  redis_data:
  minio_data:
```

### 9.4 Continuous Integration Workflow (`.github/workflows/ci.yml`)

```yaml
name: TravellGo CI Pipeline

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  backend-test:
    name: Backend Unit & Integration Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up JDK 21
        uses: actions/setup-java@v4
        with:
          java-version: '21'
          distribution: 'temurin'
          cache: 'maven'

      - name: Build and Test with Testcontainers
        run: mvn -B -f backend/pom.xml clean verify

  frontend-check:
    name: Frontend Lint & Build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
          cache-dependency-path: frontend/package.json

      - name: Install Dependencies
        working-directory: frontend
        run: npm ci

      - name: Run Typecheck and Linter
        working-directory: frontend
        run: npm run lint

      - name: Next.js Build
        working-directory: frontend
        run: npm run build
        env:
          NEXT_PUBLIC_API_BASE_URL: http://localhost:8080/api/v1
          NEXT_PUBLIC_RAZORPAY_KEY_ID: rzp_test_mockKey
```

---

## 10. Security & Infrastructure Hardening

- **Non-Root Execution**: Both backend (`travellgo` UID 10001) and frontend (`nextjs` UID 1001) run in hardened Alpine containers without root privileges.
- **Secrets Management**: Secrets (`JWT_SECRET`, `RAZORPAY_KEY_SECRET`, `FAST2SMS_API_KEY`, `GEMINI_API_KEY`) are injected at runtime via platform environment variables and never baked into Docker image layers.
- **Restricted Database Ports**: In production cloud environments, PostgreSQL (port 5432) and Redis (port 6379) are closed to the public internet, accessible only via private VPC peering or local docker network.
- **SSL Termination**: Full end-to-end TLS 1.3 enforced at Cloudflare edge with HSTS (HTTP Strict Transport Security) enabled.

---

## 11. Cloud Hosting Options & Monthly Cost Analysis

| Provider & Architecture | Components Included | Estimated Monthly Cost (INR) | Recommended Scenario |
|:---|:---|:---|:---|
| **Railway.app** (Container PaaS) | Backend Docker + Managed PostgreSQL (PostGIS) + Managed Redis + Static frontend | **₹1,200 – ₹2,400** / mo | **Recommended for MVP / Beta Launch** — Zero DevOps overhead. |
| **Render.com** (Managed Web Services) | Web Service (Backend) + Render PG + Redis + Static Site | **₹1,500 – ₹3,000** / mo | Good MVP alternative with free tier for staging. |
| **DigitalOcean** (Virtual Private Cloud) | 1x Basic Droplet (4GB RAM) + Managed PG (10GB) + Managed Redis | **₹3,200 – ₹5,500** / mo | Steady growth phase (10K+ monthly active users). |
| **AWS India (`ap-south-1`)** | 1x t4g.medium EC2 + RDS PostgreSQL 16 + ElastiCache Redis + S3 | **₹5,000 – ₹9,500** / mo | High-scale commercial production with enterprise SLA. |

---

## 12. Acceptance Criteria

- [x] Multi-stage Dockerfile builds a layered Spring Boot JAR running on `eclipse-temurin:21-jre-alpine` (<250MB image).
- [x] Frontend Dockerfile produces a Next.js standalone container (<150MB image).
- [x] `docker-compose up` spins up full stack locally (Postgres, PostGIS, Redis, MinIO, Backend, Frontend) with successful health checks.
- [x] GitHub Actions CI workflow triggers on PRs and passes all Maven Testcontainer tests and Next.js builds.
- [x] `/actuator/health` accurately checks DB connectivity, Redis ping, and disk space.
- [x] Production deployment configuration enforces zero hardcoded secrets and requires all keys via environment variables.

---

## 13. Completion Checklist

- [ ] Root `/Dockerfile` created and tested with `docker build`.
- [ ] `/frontend/Dockerfile` created and tested.
- [ ] Root `/docker-compose.yml` created and validated with local end-to-end tests.
- [ ] `.env.example` created documenting all mandatory environment variables.
- [ ] `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` implemented.
- [ ] Actuator health check and Prometheus metrics verified.
- [ ] Cloud deployment target selected and environment variables configured.
