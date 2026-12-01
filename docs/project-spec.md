# Auto Insurance Quote Builder — Project Specification

## Overview

Auto Insurance Quote Builder project - The application allows fictional customers to enter driver and vehicle information, configure insurance coverage, compare annual training estimates, and save or duplicate quotes.

## Technology Stack

- Frontend: React, TypeScript, Vite, React Router, CSS
- Backend: Java, Spring Boot
- Database: PostgreSQL through Supabase
- Version control: GitHub
- AI-assisted development: GitHub Copilot

## Application Workflow

1. Sign in using a seeded fictional customer account.
2. Enter driver and vehicle risk details.
3. Select a coverage package and comparison deductible.
4. Compare annual estimates for Basic, Standard, and Enhanced packages.
5. Name and save a selected quote.
6. View previously saved quotes.
7. Duplicate a saved quote into an editable draft and recalculate using current rates.
8. Sign out.

## Business Rules

- Driver age: 18–80 years.
- Vehicle age: 0–20 years.
- Annual mileage: 0–50,000 miles.
- Prior claims: 0–3 within the past three years.
- All risk inputs are required whole numbers with inclusive boundaries.
- Basic includes liability coverage.
- Standard includes liability and collision coverage.
- Enhanced includes liability, collision, and comprehensive coverage.
- Available comparison deductibles are $500, $1,000, and $2,000.
- Deductibles apply only to collision and comprehensive coverage.
- Basic coverage is unaffected by deductible changes.
- All three estimates must use identical risk inputs and the same rate version.
- All premiums are annual USD training estimates.
- Saved quotes are immutable snapshots.
- Reopening a saved quote displays its stored prices.
- Duplicating a quote creates a separate editable draft using current rates.
- Customers may access only their own saved quotes.

## Development Approach

- Frontend and backend development will proceed in parallel using agreed API contracts, with end-to-end integration testing performed once backend services are available.
- The original application serves as a reference for developers when establishing business requirements, functional specifications, and API contracts. The original source code will not be provided to GitHub Copilot.
- The application will be recreated using specification-driven AI-assisted development.
- While business logic and functional requirements must remain consistent with the original application, Copilot is encouraged to independently design a modern, intuitive, and visually cohesive user interface.
- Generated implementations will be reviewed and tested by developers against the documented acceptance criteria.

## AI Capstone Objectives

- Evaluate how AI accelerates software development.
- Apply specification-driven development and progressive disclosure.
- Optimize limited Copilot usage through reusable context and targeted prompts.
- Document successful interactions, challenges, human corrections, and measurable outcomes.