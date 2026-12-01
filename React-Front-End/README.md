# Morrow Auto Quote Builder

Phase 1 establishes the React, TypeScript, and Vite frontend foundation for the
Auto Insurance Quote Builder. The application currently contains route
previews, shared navigation and draft state, contract types, and an API client.
Authentication, quote entry, saved-quote workflows, and pricing are not yet
implemented.

## Run locally

```sh
npm install
npm run dev
```

The API client defaults to `http://localhost:8080`. Set
`VITE_API_BASE_URL` to use another backend base URL.

## Application routes

| Route | Preview |
| --- | --- |
| `/login` | Sign-in placeholder and preview entry |
| `/risk-details` | Driver and vehicle details |
| `/coverage` | Coverage package options |
| `/comparison` | Annual estimate comparison |
| `/saved-quotes` | Saved quote empty state |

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
