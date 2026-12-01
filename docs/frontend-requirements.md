# Frontend Functional Requirements

## Objective

Implement a complete Auto Insurance Quote Builder frontend using React, TypeScript, Vite, React Router, and shared Context.

Follow the architecture defined in `frontend-foundation.md`, the business rules in `project-spec.md`, and the integration contracts in `api-contract.md`.

Independently design an intuitive and visually cohesive user experience. Visual design decisions are flexible, but functional requirements and acceptance criteria are mandatory.

## Feature 1 — Risk Details (T-01 / US-01)

### Requirements

Collect the following information:

| Field           | Minimum | Maximum | Unit  |
|-----------------|--------:|--------:|-------|
| Driver age      | 18      | 80      | Years |
| Vehicle age     | 0       | 20      | Years |
| Annual mileage  | 0       | 50,000  | Miles |
| Prior claims    | 0       | 3       | Claims in the past three years |

### Functional Behavior

- Use controlled form inputs.
- Provide clear labels, units, and appropriate input guidance.
- Require every field.
- Accept whole numbers only.
- Enforce inclusive minimum and maximum values.
- Reject missing, fractional, nonnumeric, negative, and out-of-range values.
- Display clear field-specific validation errors.
- Prevent continuation while inputs are invalid.
- Convert validated inputs into numeric values before storing or submitting them.
- Store validated risk details in shared quote draft Context.
- Preserve entered values when navigating between quote-building pages.
- Map backend validation errors to their corresponding inputs.
- Navigate to Coverage Builder after successful validation.
- Support session and active configuration lookup through the shared API layer.

### Acceptance Criteria

- Empty fields cannot be submitted.
- Decimal values and letters are rejected.
- Exact minimum and maximum values are accepted.
- Values outside the documented ranges are rejected.
- Returning to Risk Details preserves the current draft.
- Validated inputs match the agreed API contract.

## Feature 2 — Coverage Builder (T-02 / US-02)

### Requirements

Allow customers to explore and select insurance coverage.

Available packages:

| Package  | Liability | Collision    | Comprehensive   |
|----------|-----------|--------------|-----------------|
| Basic    | Included  | Not included | Not included    |
| Standard | Included  | Included     | Not included    |
| Enhanced | Included  | Included     | Included        |

Available comparison deductibles:

- $500
- $1,000
- $2,000

### Functional Behavior

- Clearly communicate the coverage included in each package.
- Allow customers to select Basic, Standard, or Enhanced.
- Allow customers to select a shared comparison deductible.
- Display Not applicable for Basic's deductible.
- Explain that deductibles apply only to collision and comprehensive coverage.
- Preserve selected package and deductible in shared Context.
- Use the pricing comparison API to retrieve estimates.
- Display available pricing information using backend-provided amounts.
- Provide navigation back to Risk Details.
- Provide navigation to the Comparison page.
- Handle loading, validation, and calculation failures.
- Prevent access to calculations when valid risk details are unavailable.

### Acceptance Criteria

- Customers can distinguish the coverage offered by each package.
- Package and deductible selections persist across navigation.
- Basic remains unaffected by deductible changes.
- Pricing values match the backend response.
- No insurance premium calculations are duplicated in React.

## Feature 3 — Coverage Comparison (T-02 / US-03)

### Requirements

Display simultaneous annual training estimates for Basic, Standard, and Enhanced.

### Functional Behavior

Present the following information where provided by the backend:

- Package name and included coverage.
- Base liability premium.
- Driver, mileage, claims, and vehicle risk factors.
- Adjusted liability premium.
- Collision add-on cost.
- Comprehensive add-on cost.
- Applicable deductible.
- Total annual premium.
- Currency and annual period.
- Active rate version.

The interface must:

- Use one comparison response for all three packages.
- Clearly differentiate included and non-applicable coverage.
- Highlight the currently selected package.
- Allow customers to change their selected package.
- Maintain identical risk inputs and rate version across all estimates.
- Clearly identify prices as fictional training estimates.
- Provide loading and calculation error states.
- Prevent obsolete responses from replacing newer pricing results.
- Invalidate pricing results when risk inputs or deductible change.
- Prevent saving obsolete or incomplete pricing results.
- Carry the selected package into the Save Quote interaction.

### Acceptance Criteria

- All three packages are displayed using identical inputs.
- All displayed amounts match the Java response.
- Basic remains unchanged when the deductible changes.
- Rapid input changes do not cause outdated prices to appear.
- A quote cannot be saved using stale calculation results.
- The selected package is preserved when saving.

## Feature 4 — Save Quote (T-03 / US-04)

### Functional Behavior

- Allow customers to name the currently selected quote.
- Require a nonblank quote name.
- Trim unnecessary surrounding whitespace.
- Use the current risk details, selected package, and comparison deductible.
- Generate an idempotent save request key.
- Reuse the request key when retrying the same payload.
- Generate a new key when the payload changes.
- Disable repeated submissions while saving.
- Display appropriate success and failure feedback.
- Allow customers to access the newly saved quote.
- Treat the backend response as the authoritative saved snapshot.

### Acceptance Criteria

- Blank names are rejected.
- Retrying an identical save does not create duplicate records.
- The correct selected package is saved.
- Saved values match the backend response.
- Save failures preserve the customer's current draft.

## Feature 5 — Saved Quotes List (T-03 / US-04)

### Functional Behavior

Retrieve saved quotes belonging to the authenticated customer.

Display:

- Quote reference.
- Quote name.
- Selected package.
- Annual premium.
- Rate version.
- Creation date.

Provide:

- Navigation to individual saved quote details.
- An action to start a new quote.
- Loading state.
- Empty state.
- Error and retry states.

Starting a new quote explicitly resets the shared draft.

### Acceptance Criteria

- Only the authenticated customer's quotes are displayed.
- Saved estimates are displayed without recalculation.
- Customers can open individual quote details.
- Empty and failed requests are handled appropriately.

## Feature 6 — Saved Quote Details (T-03 / US-04)

### Functional Behavior

Display the immutable saved snapshot, including:

- Quote reference and name.
- Creation date.
- Saved driver and vehicle details.
- Selected package.
- Saved deductible.
- Stored rate version.
- All three stored package breakdowns and totals.
- Stored risk factors when available.

Provide navigation back to Saved Quotes and a Duplicate & edit action.

If historical breakdown details are unavailable, display the stored totals and an appropriate explanation.

### Acceptance Criteria

- Opening a saved quote does not trigger repricing.
- Historical prices remain unchanged when current rates change.
- Saved quote inputs cannot be edited directly.
- Unavailable or unauthorized quotes display appropriate feedback.

## Feature 7 — Duplicate & Edit (T-03 / US-04)

### Functional Behavior

- Request an editable duplicate through the duplicate API endpoint.
- Populate a new draft with copied risk details, package, and deductible.
- Retain the source quote reference for informational purposes.
- Allow customers to modify the copied inputs and coverage.
- Clearly indicate that the duplicate uses current rates.
- Recalculate through the pricing API when inputs change.
- Allow the customer to save the duplicate under a quote name.
- Create a separate saved record.
- Never modify the original snapshot.

### Acceptance Criteria

- Duplicated inputs are correctly populated.
- Customers can edit the duplicated draft.
- Current rates are used for new calculations.
- Saving creates a new quote.
- The original saved quote remains unchanged.

## Feature 8 — Authentication and Session Management

### Login

- Provide username and password inputs.
- Validate required credentials.
- Authenticate using the session API.
- Use seeded fictional customer accounts.
- Display invalid credential and connection errors.
- Provide a loading state during authentication.
- Redirect successfully authenticated customers to Risk Details.

### Protected Routes

Require authentication for:

- Risk Details.
- Coverage Builder.
- Comparison.
- Saved Quotes.

Verify the backend session before rendering protected content.

Handle:

- Session verification loading.
- Missing or expired sessions.
- Unexpected backend failures.
- Direct navigation to protected URLs.
- Browser refresh after session cookies are removed.

### Logout

- Provide an accessible logout action throughout authenticated pages.
- Call the backend logout endpoint.
- Clear shared draft and customer-specific frontend state.
- Redirect to Login.
- Prevent access to protected content after logout.
- Display feedback if logout fails.

### Acceptance Criteria

- Unauthenticated customers cannot access protected pages.
- Clearing session cookies and refreshing redirects to Login.
- Expired sessions are handled appropriately.
- Logout terminates the session and clears customer-specific state.
- One customer's draft or saved quote information is not exposed to another customer.

## Cross-Feature Requirements

### User Experience

- Maintain a consistent visual identity across all pages.
- Make navigation and the quote-building workflow intuitive.
- Provide clear primary and secondary actions.
- Present complex insurance information in an approachable way.
- Support desktop and mobile layouts.
- Provide meaningful feedback for loading, success, error, and empty states.

### Accessibility

- Use semantic HTML.
- Associate labels with form inputs.
- Support keyboard navigation.
- Provide visible focus states.
- Maintain readable color contrast.
- Communicate errors through text rather than color alone.

### Code Quality

- Reuse shared components and TypeScript types.
- Centralize API communication.
- Avoid duplicated business logic.
- Keep presentation and service responsibilities separate.
- Avoid unnecessary dependencies.
- Follow repository Copilot instructions.

### Testing

Verify:

- Risk input validation and boundary values.
- Draft persistence across navigation.
- Coverage and deductible selection.
- Pricing response rendering.
- Obsolete pricing response handling.
- Save request idempotency behavior.
- Immutable saved quote display.
- Duplicate and edit workflow.
- Authentication and logout.
- Responsive and accessible interface behavior.

Run relevant build, lint, and test checks before completing each feature.