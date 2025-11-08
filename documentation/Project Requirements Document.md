# Project Requirements Document (PRD)

## 1. Project Overview

This AI Personal Accountant application is a full-stack web solution built on Next.js. It provides users with a conversational interface to log, categorize, and visualize their personal expenses, income, and assets. The core problem it solves is the tedious and error-prone manual tracking of finances by automating data entry through natural language chat and offering an interactive dashboard for quick insights.

We’re building this application to give everyday users a simple, secure, and AI-powered way to manage their money without spreadsheets or separate budgeting apps. Success will be measured by a smooth sign-up flow, accurate AI parsing of transactions, reliable data storage in PostgreSQL, and a responsive dashboard that updates in real time.

---

## 2. In-Scope vs. Out-of-Scope

### In-Scope (Version 1.0)
- User authentication: sign-up, sign-in, session management via Better Auth.
- Conversational chat interface for recording expenses/income.
- Basic financial data models: transactions, categories, assets in PostgreSQL via Drizzle ORM.
- Interactive dashboard showing charts, tables, and summary cards (`shadcn/ui`).
- Light and dark theme toggle.
- Next.js API routes to handle chat requests and database operations.
- Dockerized local development (PostgreSQL + app).

### Out-of-Scope (Future Phases)
- Direct bank account integration or automatic transaction import.
- Multi-currency support and exchange rate conversion.
- Mobile-only app or native Android/iOS clients.
- Advanced analytics like forecasting or machine learning beyond basic summaries.
- Exporting reports (PDF, CSV).
- User roles or team collaboration features.

---

## 3. User Flow

A new user lands on the marketing home page and clicks “Sign Up.” They enter an email and password, confirm via email if required, and then are redirected to the protected dashboard. The left sidebar shows navigation links (e.g., Dashboard, Chat, Settings), and the main area displays a welcome message and a few key stats (e.g., total spending this month).

From the dashboard, the user clicks on the Chat tab or chat input at the bottom of the screen. They type something like “Log lunch for $25.50 under Dining.” The frontend sends this message to `/api/chat`, which calls the AI model (e.g., OpenAI) to parse the text, determine it’s an `addTransaction` call, and then executes that function—writing a new row in the `transactions` table. The chat window immediately shows a confirmation message (“Got it! I logged your lunch as $25.50 under Dining.”), and the charts and tables on the dashboard refresh to include the new entry.

---

## 4. Core Features

- **Authentication Module**: Sign-up, sign-in, protected pages, session cookies handled by Better Auth.
- **Chat Interface**: Client component for sending user messages; shows conversation history.
- **AI Function Calling**: Next.js API route that sends user text to an AI service and receives structured function calls (e.g., `addTransaction`).
- **Transaction Management**: CRUD operations for financial records (transactions, categories, assets) via Drizzle ORM.
- **Interactive Dashboard**: Charts (area, pie), data tables, and summary cards to visualize spending, income, and net worth.
- **Theming**: Light/dark mode toggle applied across all UI components.
- **Database Schema**: Tables for `users`, `transactions`, `categories`, `assets` in PostgreSQL.
- **Error Handling & Loading States**: User feedback during AI processing, database errors, and page loads.

---

## 5. Tech Stack & Tools

- Frontend: Next.js (App Router), React, TypeScript
- UI Library: `shadcn/ui` (Re-usable components), Tailwind CSS
- Backend: Next.js API routes, TypeScript
- Authentication: Better Auth library
- Database: PostgreSQL (hosted locally via Docker or on production)
- ORM: Drizzle ORM for type-safe queries
- AI: OpenAI (GPT-4 function calling) or equivalent, managed via API routes
- Deployment: Vercel (for Next.js serverless functions)
- Dev Tools: Docker & Docker Compose, VS Code, ESLint, Prettier
- Testing: Vitest (unit tests), React Testing Library (components)

---

## 6. Non-Functional Requirements

- **Performance**: Dashboard initial load under 2 seconds; AI chat response within 1 second (excluding AI service latency).
- **Security**: All API traffic over HTTPS; sensitive data encrypted at rest; OWASP top 10 mitigations.
- **Scalability**: Stateless serverless functions; database connection pooling.
- **Accessibility**: WCAG 2.1 AA compliance for all UI elements.
- **Reliability**: 99.9% uptime for core features; retries on transient AI or DB failures.

---

## 7. Constraints & Assumptions

- The AI provider (OpenAI or similar) is available and supports function calling.
- Users have stable internet access and modern browsers (Chrome, Firefox, Safari).
- Vercel’s serverless execution time limits (60 seconds) are sufficient for AI + DB operations.
- Drizzle ORM supports all necessary PostgreSQL features (JSON, relations).
- Environment variables (`.env`) securely store API keys and database URLs.

---

## 8. Known Issues & Potential Pitfalls

- **API Rate Limits**: AI provider limits may affect chat responsiveness. Mitigation: implement exponential backoff and inform users of delays.
- **Natural Language Parsing Errors**: The AI might miscategorize transactions. Mitigation: require user confirmation before writing critical entries; build fallback prompts.
- **Concurrent Writes**: Multiple chat messages in quick succession could clash. Mitigation: queue requests or use optimistic locking in the database.
- **Schema Mismatches**: Adding new fields without migrations could break existing queries. Mitigation: version your DB schema and use migration tools.
- **State Management Complexity**: As chat history grows, performance may degrade. Mitigation: paginate older messages or archive them.


*End of PRD*