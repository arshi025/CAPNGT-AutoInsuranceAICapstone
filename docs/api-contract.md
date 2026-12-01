# API Contract

## Overview

The React frontend communicates with a Java Spring Boot REST API.

The backend is responsible for authentication, risk validation, pricing calculations, rate configuration, quote persistence, and customer ownership enforcement.

The following contracts are based on the established application requirements and must be agreed upon by frontend and backend developers before integration.

## General Configuration

- Development base URL: `http://localhost:8080`
- Request and response format: JSON
- Include `credentials: "include"` in API requests.
- Use session-based authentication.
- Retrieve a CSRF token before state-changing requests.
- Send the CSRF token through the `X-XSRF-TOKEN` header.
- Centralize API requests and error handling in a reusable service layer.
- Allow the API base URL to be configured through environment variables.

## Shared Data Types

```typescript
type PackageCode = "BASIC" | "STANDARD" | "ENHANCED";

type ComparisonDeductible = 500 | 1000 | 2000;

interface RiskInputs {
  driverAge: number;
  vehicleAge: number;
  annualMileage: number;
  priorClaims: number;
}

interface PricingInputs extends RiskInputs {
  comparisonDeductible: ComparisonDeductible;
}

interface RiskFactors {
  driverFactor: number;
  mileageFactor: number;
  claimsFactor: number;
  vehicleFactor: number;
}
```

## Authentication

### GET /api/csrf

Retrieve a CSRF token.

Response:

```typescript
{
  token: string;
}
```

Use the returned token for applicable POST, PUT, PATCH, and DELETE requests.

### POST /api/session

Authenticate a seeded fictional customer.

Request:

```typescript
{
  username: string;
  password: string;
}
```

Response:

```typescript
{
  username: string;
  message: string;
}
```

Authentication is maintained through backend session cookies.

### GET /api/session

Retrieve the current authenticated session.

Response:

```typescript
{
  display_name: string;
}
```

Use this endpoint to verify authentication before displaying protected pages.

### DELETE /api/session

Terminate the current session.

Response:

```typescript
{
  message: string;
}
```

After successful logout, clear frontend draft state and redirect to Login.

## Rate Configuration

### GET /api/quote-config

Retrieve the active insurance rate configuration.

Response:

```typescript
interface QuoteConfigResponse {
  versionCode: string;
  description: string;
  currency: string;
  config: Record<string, unknown>;
}
```

Do not invent undocumented configuration properties. Confirm the detailed configuration schema with the backend team before consuming individual configuration values.

## Pricing Comparison

### POST /api/pricing/compare

Calculate annual training estimates for all three coverage packages using identical risk inputs and comparison deductible.

Request:

```typescript
interface PricingRequest {
  driverAge: number;
  vehicleAge: number;
  annualMileage: number;
  priorClaims: number;
  comparisonDeductible: ComparisonDeductible;
}
```

Response:

```typescript
interface PackagePrice {
  packageType: PackageCode;
  liability: number;
  collision: number;
  comprehensive: number;
  deductibleApplicable: boolean;
  deductible: number | null;
  annualTotal: number;
}

interface PricingResponse {
  rateVersion: string;
  currency: string;
  period: string;
  riskFactors: RiskFactors;
  comparisonDeductible: ComparisonDeductible;
  deductibleFactor: number;
  basic: PackagePrice;
  standard: PackagePrice;
  enhanced: PackagePrice;
}
```

### Pricing Integration Rules

- Use one comparison response to display all three packages.
- Display backend-provided amounts without recalculating premiums.
- Format monetary values as annual USD estimates.
- Display applicable risk factors and rate version.
- Basic must display its deductible as Not applicable.
- Cancel obsolete requests using AbortController or an equivalent mechanism.
- Prevent stale responses from replacing newer results.
- Invalidate previous pricing results when risk inputs or deductible change.
- Prevent saving until the current inputs have a valid pricing response.

## Saved Quotes

### Shared Saved Quote Response

```typescript
interface StoredTotals {
  rateVersion: string;
  basicTotal: number;
  standardTotal: number;
  enhancedTotal: number;
}

interface SavedQuoteResponse {
  id: number;
  quoteReference: string;
  quoteName: string;
  selectedPackage: PackageCode;
  createdAt: string;
  snapshot: {
    inputs: PricingInputs;
    comparison: PricingResponse | null;
    storedTotals?: StoredTotals | null;
    warning?: string | null;
  };
}
```

Historical snapshots may contain snake_case input properties:

- driver_age
- vehicle_age
- annual_mileage
- prior_claims
- comparison_deductible

Normalize these properties into the shared frontend types at the API service boundary.

If a historical snapshot contains stored totals but no detailed comparison, display the stored totals and indicate that detailed breakdowns are unavailable. Never recalculate historical prices.

### GET /api/quotes

Retrieve saved quotes belonging to the authenticated customer.

Response:

```typescript
SavedQuoteResponse[]
```

### GET /api/quotes/{id}

Retrieve an individual saved quote.

Response:

```typescript
SavedQuoteResponse
```

Display stored inputs, rate version, selected package, and stored pricing information.

Do not call the pricing endpoint when simply viewing a saved quote.

### POST /api/quotes

Save a new immutable quote.

Request:

```typescript
interface SaveQuoteRequest {
  quoteName: string;
  saveRequestKey: string;
  selectedPackage: PackageCode;
  pricingInputs: PricingInputs;
}
```

Response:

```typescript
SavedQuoteResponse
```

Save requirements:

- Trim the quote name and reject blank names.
- Generate a unique save request key.
- Reuse the same key when retrying an identical payload.
- Generate a new key when the payload changes.
- Prevent duplicate submissions while saving.
- Do not send frontend-calculated premiums.
- Display the authoritative saved quote returned by the backend.

### POST /api/quotes/{id}/duplicate

Create an editable draft from an existing saved quote using current rates.

Response:

```typescript
interface DuplicateQuoteResponse {
  quoteName: string;
  selectedPackage: PackageCode;
  pricingInputs: PricingInputs;
  comparison: PricingResponse;
}
```

The frontend must populate a new editable draft without modifying the original saved quote.

Saving the duplicate creates a separate saved record.

## Error Handling

Support the following error response structure:

```typescript
interface ApiErrorBody {
  message?: string;
  detail?: string;
  fieldErrors?: Record<string, string>;
}
```

Handle:

- 400: Invalid request or validation failure.
- 401: Missing or expired authentication.
- 403: Request denied, authorization or CSRF failure.
- 404: Resource unavailable or not found.
- 409: Conflicting save request.
- 5xx: Backend failure.
- Network failure: Backend unavailable.

Map backend field errors to the relevant form inputs.

Do not expose internal server details to users.

Distinguish authentication failures from other authorization failures. Confirm ownership-related status codes with the backend team.

## Development Mocks

Provide explicitly enabled mock API services for frontend development before backend integration.

- Match the documented request and response structures.
- Use fictional customers and sample pricing responses.
- Keep mock data separate from production API services.
- Support representative success, loading, empty, and error scenarios.
- Never silently fall back to mocks when a real API request fails.
- Do not implement a duplicate insurance pricing engine in React.