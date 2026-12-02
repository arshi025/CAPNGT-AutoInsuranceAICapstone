# Morrow Auto Quote Builder

The React, TypeScript, and Vite frontend includes shared navigation and quote
draft state, contract types, and an API client. Risk Details provides
client-side validation for the documented driver and vehicle ranges.
Coverage Builder and Comparison share package selections and request pricing
from the backend; choosing packages and deductibles does not require the
pricing service to be available. Comparison can save a named quote only after
the current pricing response is available. Saved quotes are retrieved as
immutable backend snapshots and can be duplicated into a new editable draft.

Authentication remains out of scope. Premiums and saved quotes are never
calculated, fabricated, or replaced with mock values in the frontend.

## Run locally

```sh
npm install
npm run dev
```

The API client defaults to `http://localhost:8080`. Set
`VITE_API_BASE_URL` to use another backend base URL.

## Application routes

| Route | Current functionality |
| --- | --- |
| `/login` | Sign-in placeholder and preview entry |
| `/risk-details` | Validated driver and vehicle details |
| `/coverage` | Select a package and comparison deductible |
| `/comparison` | Compare backend-provided annual estimates and save a quote |
| `/saved-quotes` | List saved quote snapshots |
| `/saved-quotes/:quoteId` | View or duplicate a saved snapshot |

`/` and unknown paths redirect to `/login`. Quote routes share the draft
Context; it is intentionally in-memory and resets when the preview is exited.

## Frontend checks

```sh
npm run build
npm run lint
```

API contracts and service methods are under `src/types/` and `src/services/`.
State belongs in the `QuoteDraftProvider`; feature pages should keep API
communication in services rather than presentation components.

Saved-quote routes require the documented `/api/quotes` endpoints. If the
backend is unavailable, the UI presents retryable error states instead of an
empty list or fabricated records.
