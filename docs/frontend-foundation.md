# Frontend Foundation

## Objective

Establish a consistent, reusable frontend architecture before implementing individual features.

## Application Routes

| Route          | Page               | Authentication |
|----------------|--------------------|----------------|
| /              | Redirect to login  | Public         |
| /login         | Login              | Public         |
| /risk-details  | Risk Details       | Required       |
| /coverage      | Coverage Builder   | Required       |
| /comparison    | Compare Packages   | Required       |
| /saved-quotes  | Saved Quotes       | Required       |

Unknown routes redirect to login.

Coverage and comparison require valid risk details. If no valid draft exists, provide navigation back to Risk Details.

## Shared Navigation

All authenticated pages use a shared navigation layout containing:

- Risk details
- Coverage builder
- Compare packages
- Saved quotes
- Easily accessible logout button

Use React Router NavLink to highlight the active page.

Navigation must preserve the current quote draft. Starting a new quote explicitly resets the draft. Duplicating a saved quote populates a new editable draft.

## Shared State

Create a QuoteDraftContext provider accessible throughout the application.

Shared state includes:

- Risk details, initially null
- Selected package, initially STANDARD
- Comparison deductible, initially 1000
- Backend field validation errors
- Duplicate quote source reference, when applicable

Risk details contain:

- driverAge: number
- vehicleAge: number
- annualMileage: number
- priorClaims: number

Package codes:

- BASIC
- STANDARD
- ENHANCED

Comparison deductibles:

- 500
- 1000
- 2000

Expose a reusable hook for accessing and updating draft state.

Provide a reset operation for new quotes and logout. State must persist across client-side navigation but does not need to survive a browser refresh.

## Shared Components

Create reusable components where appropriate for:

- Authenticated page layout
- Navigation
- Page headings
- Buttons
- Form inputs and validation messages
- Loading indicators
- Error messages
- Empty states

Avoid unnecessary abstractions.

## UI/UX and Visual Design

Design a modern, polished, and intuitive user interface for the Auto Insurance Quote Builder.

Creative freedom is encouraged in:

- Color palette and typography
- Page layouts and visual hierarchy
- Navigation design
- Form layouts and input components
- Coverage cards and pricing comparisons
- Icons and visual indicators
- Spacing, borders, and component styling
- Responsive layouts and subtle interactions

Design objectives:

- Create a cohesive visual identity across all application pages.
- Make the insurance quote process approachable and easy to understand.
- Clearly communicate the user's current step and available actions.
- Present insurance coverage and pricing information in an easily digestible format.
- Minimize unnecessary cognitive load.
- Provide clear validation, loading, empty, success, and error states.
- Maintain accessibility, readable contrast, and keyboard navigation.
- Support desktop and mobile screen sizes.
- Avoid unnecessary visual clutter or decorative elements.

Establish reusable design tokens using CSS variables and shared component styles so future features maintain a consistent visual identity.

Visual and interaction improvements are encouraged, provided all documented functional requirements and business rules remain satisfied.

Use shared CSS variables and reusable styles rather than duplicating styling across pages.

## API Architecture

Create a centralized API client and feature-specific services.

Keep API communication separate from presentation components.

Use TypeScript interfaces for request and response contracts.

Support explicitly enabled development mocks so frontend features can be implemented before the backend is available. Real API mode must not silently fall back to mock data.

The backend remains the source of truth for all pricing calculations.

## Initial Implementation Scope

- Establish folder structure.
- Configure routing.
- Create shared navigation and layout.
- Create global styles.
- Establish shared quote draft Context.
- Define core TypeScript types.
- Create placeholder pages.
- Establish the API service structure.

Do not implement complete feature pages, authentication logic, or pricing calculations during this phase.

## Acceptance Criteria

- All placeholder routes render successfully.
- Shared navigation is consistent across quote pages.
- Active navigation is highlighted correctly.
- Shared draft state is available across pages.
- Styling is consistent and responsive.
- TypeScript compilation and lint checks pass.