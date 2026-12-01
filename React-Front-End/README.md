# Morrow Auto Quote Builder

The React, TypeScript, and Vite frontend foundation includes shared navigation,
quote draft state, contract types, and an API client. The Risk Details route
provides a controlled form with client-side validation for the documented
driver and vehicle ranges. Validated values are stored in the shared draft and
continue to Coverage Builder without requiring a backend.

Authentication, coverage selection, pricing, and saved-quote workflows are not
yet implemented.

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
| `/coverage` | Coverage package preview |
| `/comparison` | Annual estimate comparison preview |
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
