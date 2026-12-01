# GitHub Copilot Instructions

## Project

Build an Auto Insurance Quote Builder using specification-driven, AI-assisted development. Follow the documented business requirements, functional specifications, and API contracts while independently designing a modern, intuitive, and visually cohesive user experience.


## Technology Stack

- React with TypeScript and Vite
- React Router
- React Context and hooks
- Plain CSS
- Java Spring Boot REST API
- PostgreSQL (Supabase)

## Development Rules

- Follow the specifications in the `docs/` directory.
- Implement only the feature requested in the current prompt.
- Reuse existing components, types, hooks, and services.
- Avoid unnecessary dependencies, duplicated logic, and overengineering.
- Use descriptive names and maintainable, readable code.
- Do not modify unrelated files or backend implementation without approval.
- Do not invent API endpoints, business rules, or response structures. Identify missing requirements before proceeding.

## Frontend Rules

- Exercise creative freedom when designing the UI/UX while satisfying all documented functional requirements.
- Establish a cohesive visual identity appropriate for a modern insurance application.
- Prioritize usability, accessibility, visual hierarchy, and responsive design.
- Reuse established design tokens and shared components across subsequent features.
- Do not sacrifice functionality or introduce unnecessary complexity for visual improvements.
- Make reasonable visual design decisions independently, but do not make undocumented assumptions about business logic or API contracts.

## Security

- Use backend session-based authentication.
- Follow the agreed CSRF and cookie-handling requirements.
- Do not hardcode credentials, API secrets, or customer information.
- Develop against the agreed API contracts and handle backend unavailability gracefully.

## AI-Assisted Development

- Reference relevant specification sections rather than processing unrelated files.
- Prefer targeted changes over regenerating entire files.
- Identify assumptions and unresolved requirements.
- Run relevant build, lint, and test checks after implementation.
- Provide a concise summary of changes, verification results, and outstanding issues.