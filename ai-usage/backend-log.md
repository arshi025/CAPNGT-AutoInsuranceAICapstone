### Backend & Integration — Built with Claude Code

We used Claude Code (Claude Opus 5.5) to build the Java Spring Boot backend and connect it to the React frontend.

### 1. Backend from One Prompt

We wrote one detailed prompt describing the API the frontend expects, the database, the pricing rules and the tests. From that prompt, Claude built the complete backend:

- Database setup with seeded training accounts and pricing rules
- Secure sign-in with session cookies and CSRF protection
- Accurate pricing that matched every benchmark value
- Saved quotes that can't be changed after saving
- 97 automated tests, all passing

The backend worked with the existing frontend contract on the first pass.

### 2. Authentication

Claude connected the frontend to the backend with a real login page, protected pages, and sign-out. Customers who aren't signed in, or whose session has expired, are sent back to the login page.

### 3. Quote Builder Pages

Claude replaced the placeholder pages with the full quote flow: enter risk details, compare all three packages, save a quote, view saved quotes, and duplicate a quote to edit it. All prices come from the backend.

### Benefits

- **Speed:** a full backend and a working frontend flow were delivered in a single session.
- **Accuracy:** pricing matched the expected benchmarks exactly, confirmed by automated tests.
- **Quality:** the code follows the agreed specification, includes tests, and was checked in a real browser.
- **Security:** sign-in, protected pages and customer data separation were built in from the start.
