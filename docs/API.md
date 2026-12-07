# API reference

Base URL: `/api/v1`. All endpoints require a valid access token unless stated otherwise. Organization-scoped endpoints require active membership; the organization ID in the URL is a selector, not an authorization claim.

## Customer accounts — Milestone 4

All customer routes are under `/organizations/:organizationId/customers`.

| Method | Endpoint | Permission | Purpose |
|---|---|---|---|
| GET | `/organizations/:organizationId/customers` | `customers:read` | Search and paginate customer accounts |
| POST | `/organizations/:organizationId/customers` | `customers:write` | Create an account and initial timeline event |
| GET | `/organizations/:organizationId/customers/:customerId` | `customers:read` | Read one tenant-scoped account |
| PATCH | `/organizations/:organizationId/customers/:customerId` | `customers:write` | Update profile, segment, contacts or owner |
| POST | `/organizations/:organizationId/customers/:customerId/stage` | `customers:write` | Perform an allowed lifecycle transition |
| GET | `/organizations/:organizationId/customers/:customerId/timeline` | `customers:read` | Read paginated relationship events |
| POST | `/organizations/:organizationId/customers/:customerId/timeline` | `customers:write` | Append a note, meeting, email or milestone event |

### Customer list query parameters

- `q`: case-insensitive account-name or domain search (maximum 120 characters; regex metacharacters are escaped).
- `stage`: `prospect`, `onboarding`, `customer`, or `former`.
- `segment`: `smb`, `mid_market`, `enterprise`, or `strategic`.
- `ownerUserId`: active organization member identifier.
- `page`: 1–10,000; defaults to 1.
- `limit`: 1–100; defaults to 20.

### Lifecycle transitions

| Current stage | Allowed next stage |
|---|---|
| Prospect | Onboarding |
| Onboarding | Customer, Prospect |
| Customer | Former |
| Former | Onboarding |

Every transition requires a reason and uses a conditional update against the observed current stage. A concurrent transition returns HTTP 409 rather than silently overwriting another change.

### Security and data handling

- Every customer read, update, timeline query and event write includes the verified organization ID in its database filter.
- The owner must be an active member of the same organization. The API never accepts a client-provided organization ID in the body.
- Role permissions are enforced by the existing server-side organization RBAC middleware.
- Customer mutations append organization audit records. Timeline events are append-only at the application boundary and store actor attribution.
- Read and mutation routes have separate rate limits; pagination and field lengths are bounded.
- No billing, external CRM sync, email delivery, support ticket ingestion, or automatic health score is implied by this milestone.

## Standard response envelopes

Success: `{ "data": ... }`

Error: `{ "error": { "code": "...", "message": "..." } }`

Tenant resources that are missing or outside the caller's organization return the same not-found response to avoid disclosing cross-tenant record existence.
