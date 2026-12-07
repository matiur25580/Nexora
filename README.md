# Nexora

**Enterprise Customer Success & Revenue Intelligence Platform**

Nexora is a TypeScript SaaS foundation for bringing customer lifecycle management, customer health, product adoption, retention workflows, and revenue operations into one connected workspace. The product direction is designed around explainability, tenant isolation, auditability, and measurable customer outcomes.

> **Implementation status (main):** Milestones 1–3 are merged. The current main branch includes the enterprise monorepo foundation, authentication and rotating sessions, organization workspaces, membership management, tenant authorization, organization-scoped RBAC, audit events, and the responsive organization access workspace. PR #3 was merged into `main` on November 30, 2026. **Milestone 4 (Customer 360 and account lifecycle) is under review in PR #6** and is not part of `main` until merged. It adds tenant-scoped account profiles, lifecycle transitions, contacts, an append-only relationship timeline, and responsive account workflows. Customer health scoring, product analytics, renewals, automation, and AI-assisted workflows remain future roadmap items.

## At a glance

| Area | Current state |
| --- | --- |
| Repository architecture | npm workspaces, TypeScript modular monolith |
| Web | React 19, Vite 6, TypeScript |
| API | Node.js 22+, Express 5, TypeScript |
| Persistence | MongoDB 7 / Mongoose 8 |
| Identity | Registration, login, access JWT, rotating refresh sessions |
| Local services | Docker Compose with MongoDB, API, and web containers |
| Quality automation | GitHub Actions CI and CodeQL workflows |

## Product vision

Customer Success teams often work across disconnected customer records, product signals, support conversations, subscription dates, and spreadsheets. Nexora's intended direction is to connect those signals into an operational customer workspace.

**Intended users**
- Customer Success Managers coordinating customer relationships and outcomes
- Customer Success leaders overseeing account portfolios and retention operations
- Revenue Operations teams aligning customer lifecycle and renewal processes
- Product and Support teams contributing adoption and service signals

These describe the target audience and product direction; they are not a claim that all corresponding modules are already implemented.

## Dashboard concept gallery

The following original SVGs are **illustrative product concepts**, not screenshots of a deployed application. All names, metrics, percentages, statuses, and queue entries shown are synthetic sample content. Several screens represent future roadmap capabilities and must not be interpreted as implemented features.

### 01. Customer Success Command Center

Portfolio-level concept for customer outcomes, review focus, and team priorities.

<img src="docs/readme-dashboard/01-customer-success-command-center.svg" alt="Illustrative Nexora customer success command center dashboard" width="100%" />

### 02. Customer 360 Account Workspace

Proposed unified account profile for stakeholders, relationship history, and commercial context.

<img src="docs/readme-dashboard/02-customer-360-account-workspace.svg" alt="Illustrative Nexora Customer 360 account workspace" width="100%" />

### 03. Onboarding & Lifecycle Journeys

Future view of customer onboarding stages, milestones, and lifecycle progression.

<img src="docs/readme-dashboard/03-onboarding-lifecycle-journeys.svg" alt="Illustrative Nexora onboarding and lifecycle journey dashboard" width="100%" />

### 04. Explainable Customer Health

Proposed health workspace showing contributing signals rather than an unexplained score.

<img src="docs/readme-dashboard/04-explainable-customer-health.svg" alt="Illustrative Nexora explainable customer health dashboard" width="100%" />

### 05. Product Adoption Analytics

Concept for activation cohorts, feature engagement, and product usage trends.

<img src="docs/readme-dashboard/05-product-adoption-analytics.svg" alt="Illustrative Nexora product adoption analytics dashboard" width="100%" />

### 06. Renewal & Revenue Pipeline

Proposed renewal workspace for upcoming dates, commercial reviews, and ownership.

<img src="docs/readme-dashboard/06-renewal-and-revenue-pipeline.svg" alt="Illustrative Nexora renewal and revenue pipeline dashboard" width="100%" />

### 07. Retention & Churn Signals

Future retention workbench for reviewing engagement changes and recovery actions.

<img src="docs/readme-dashboard/07-retention-risk-signals.svg" alt="Illustrative Nexora retention risk signals dashboard" width="100%" />

### 08. Support & SLA Intelligence

Proposed service experience view connecting support queues, SLA attention, and customer impact.

<img src="docs/readme-dashboard/08-support-and-sla-intelligence.svg" alt="Illustrative Nexora support and SLA intelligence dashboard" width="100%" />

### 09. Voice of Customer & Feedback

Future feedback workspace for customer themes, experience reviews, and follow-up ownership.

<img src="docs/readme-dashboard/09-voice-of-customer-feedback.svg" alt="Illustrative Nexora voice of customer feedback dashboard" width="100%" />

### 10. Customer Success Workflow Automation

Concept for governed playbooks, event triggers, exception handling, and human approvals.

<img src="docs/readme-dashboard/10-customer-success-automation.svg" alt="Illustrative Nexora customer success workflow automation dashboard" width="100%" />

### 11. Integrations & Product Events

Future integration control plane for CRM, product usage, support, and billing signals.

<img src="docs/readme-dashboard/11-integrations-and-event-streams.svg" alt="Illustrative Nexora integrations and product events dashboard" width="100%" />

### 12. Governance & Audit Workspace

Proposed governance view for role assignments, policy changes, reviews, and audit evidence.

<img src="docs/readme-dashboard/12-governance-and-audit-workspace.svg" alt="Illustrative Nexora governance and audit workspace dashboard" width="100%" />

## Implemented capabilities on main

### Platform foundation — Milestone 1
- npm workspace monorepo with separate `apps/api` and `apps/web` packages
- Express API with versioned `/api/v1` routes
- React/Vite web application shell and authentication entry experience
- Zod-based environment validation, centralized error handling, request logging, Helmet security headers, and configurable CORS
- MongoDB/Mongoose connection and health endpoint exposing MongoDB connection state
- Dockerfiles and Docker Compose development services
- GitHub Actions CI for typecheck, tests, and builds; CodeQL workflow for TypeScript analysis

### Authentication & session lifecycle — Milestone 2
- Registration and login with normalized email and validated password input
- Salted scrypt password hashing; plaintext passwords are not stored
- Short-lived HS256 access JWTs with issuer, audience, subject, and token-type validation
- High-entropy opaque refresh tokens delivered in an HttpOnly cookie
- SHA-256 refresh-token digests stored in MongoDB rather than raw refresh-token values
- Atomic refresh-session revocation before issuing a replacement
- Logout revocation, session expiry, and MongoDB TTL cleanup index
- Rate limits on authentication and session endpoints
- Protected current-user endpoint

### Delivered milestone — organization workspaces

[PR #3](https://github.com/matiur25580/Nexora/pull/3) delivered organization and membership models, organization-scoped roles and permissions, membership verification, organization audit events, and workspace/member UI. It is merged into `main`; the implementation is included in the current default branch.

## Roadmap

The broader product direction includes:

1. Organization workspaces, membership, role policies, and tenant isolation
2. Customer 360 profiles and account lifecycle timelines
3. Explainable customer health and retention signals
4. Onboarding journeys and customer success playbooks
5. Product usage ingestion and adoption analytics
6. Support and SLA intelligence
7. Subscription, contract, and renewal management
8. Customer feedback and satisfaction workflows
9. Workflow automation and human-reviewed AI assistance
10. Churn intelligence, integrations, real-time collaboration, and executive governance

See [docs/ROADMAP.md](docs/ROADMAP.md) for the milestone plan. Roadmap items are planned, not represented as delivered functionality.

## Architecture

Nexora currently uses a **modular monolith** rather than premature microservices.

```text
Nexora
├── apps/
│   ├── api/                 # Express + TypeScript API
│   │   └── src/
│   │       ├── config/      # Validated runtime configuration
│   │       ├── middleware/  # Errors and request handling
│   │       ├── modules/
│   │       │   └── auth/    # Users, sessions, tokens, auth routes
│   │       └── routes/      # Health and API routes
│   └── web/                 # React + Vite application
│       └── src/
│           └── auth/        # Login, registration, session restoration
├── docs/                    # Architecture and roadmap
├── docker-compose.yml
└── package.json             # npm workspaces and shared scripts
```

**Request path:** React web client → versioned Express API → validated domain routes/services → MongoDB via Mongoose.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for implementation principles and security design.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Language | TypeScript |
| Frontend | React 19, Vite 6, Lucide React |
| Backend | Node.js 22+, Express 5 |
| Validation | Zod |
| Database | MongoDB 7, Mongoose 8 |
| Authentication | JOSE/JWT, scrypt password hashing, opaque refresh sessions |
| Security & observability | Helmet, CORS, express-rate-limit, Pino |
| Testing | Vitest, Supertest |
| Tooling | npm workspaces, ESLint, Prettier |
| Local infrastructure | Docker, Docker Compose |
| CI/security analysis | GitHub Actions, CodeQL |

## Getting started

### Prerequisites

- Node.js 22 or newer
- npm 10 or newer
- MongoDB 7 (local installation or Docker)

### 1. Clone and install

```bash
git clone https://github.com/matiur25580/Nexora.git
cd Nexora
npm install
```

### 2. Configure the API

```bash
cp .env.example .env
```

Generate a unique secret of at least 32 characters and set it as `ACCESS_TOKEN_SECRET`. For example:

```bash
openssl rand -base64 48
```

Review the remaining values in `.env`. The API validates configuration at startup and refuses to start without a valid access-token secret.

### 3. Start MongoDB

Use a local MongoDB instance, or start the Compose database service:

```bash
docker compose up mongodb -d
```

### 4. Start the applications

```bash
npm run dev
```

- Web application: http://localhost:5173
- API base: http://localhost:4000/api/v1
- Health endpoint: http://localhost:4000/api/v1/health

The web client defaults to the local API URL. If using a different API host, configure the Vite variable `VITE_API_URL` for the web build.

### Docker Compose

The repository includes MongoDB, API, and web services in `docker-compose.yml`. Compose requires `ACCESS_TOKEN_SECRET` in the project `.env` file. Review the Vite API URL configuration before relying on the bundled web container in a non-local environment.

## Environment variables

The checked-in `.env.example` defines:

| Variable | Purpose | Example/default |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment | `development` |
| `API_PORT` | API listening port | `4000` |
| `API_HOST` | API bind host | `0.0.0.0` |
| `WEB_ORIGIN` | Allowed web origin(s), comma-separated | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/nexora` |
| `ACCESS_TOKEN_SECRET` | Signing secret; at least 32 characters | Generate a unique secret |
| `ACCESS_TOKEN_TTL` | Access-token lifetime | `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh-session lifetime | `30` |
| `COOKIE_SECURE` | Secure-cookie flag | `false` locally; `true` in production |
| `LOG_LEVEL` | Pino log level | `info` |

Do not commit `.env` or real credentials. Production must use a unique high-entropy secret and secure cookies over HTTPS.

## API surface

Current API base path: `/api/v1`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | API and MongoDB dependency health |
| POST | `/auth/register` | Create an account and start a session |
| POST | `/auth/login` | Authenticate and start a session |
| POST | `/auth/refresh` | Rotate the refresh session |
| POST | `/auth/logout` | Revoke the presented refresh session |
| GET | `/auth/me` | Return the authenticated user |

Authentication routes use validated request schemas and rate limits. The current API root notes that formal OpenAPI documentation is planned; no published OpenAPI specification is claimed here.

## Security notes

- Passwords are salted scrypt hashes; plaintext passwords are not persisted.
- Refresh tokens are random opaque values; only SHA-256 digests are stored in MongoDB.
- Refresh cookies are HttpOnly. Production configuration requires `COOKIE_SECURE=true`.
- Access tokens are short-lived and validated for issuer, audience, subject, and token type.
- Authentication endpoints are rate-limited; request payloads are schema-validated.
- Helmet security headers, explicit CORS origins, centralized errors, and bounded JSON body parsing are configured.
- Tenant authorization must be implemented and enforced server-side before tenant-owned customer data is introduced. Client-supplied organization IDs must never be treated as authorization evidence.

This is an evolving application foundation, not a claim of a completed production security review or compliance certification.

## Tests and CI

Run the repository checks locally:

```bash
npm run typecheck
npm test
npm run build
npm run lint
npm run format:check
```

The current test suite includes API health behavior, authentication cryptography/refresh-token helpers, and a small web foundation smoke test. The CI workflow runs typecheck, tests, and production builds. A separate CodeQL workflow analyzes JavaScript/TypeScript. Passing CI is not a substitute for feature completeness, security review, or production deployment validation.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md). Contributions should include boundary validation, authorization and tenant-isolation tests where applicable, and documentation for API or configuration changes.

## License

No license has been selected yet. Until a license is added, do not assume the repository is available for unrestricted reuse or redistribution.
