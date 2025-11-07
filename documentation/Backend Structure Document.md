# Backend Structure Document

## Backend Architecture

Our backend is built on a modern, serverless-friendly architecture using Next.js with the App Router, TypeScript, Better Auth, and Drizzle ORM. Here’s how the pieces fit together:

- **Next.js App Router & API Routes**  
  The App Router handles page-rendering (both server and client components) and provides API routes under `/app/api/`. Each route scales automatically in a serverless environment, allowing endpoints to spin up in response to demand.

- **Layered Design (Controllers, Services, Repositories)**  
  • Controllers (API route handlers) parse requests and return responses.  
  • Services encapsulate business logic (e.g., processing AI messages).  
  • Repositories interact directly with the database via Drizzle ORM.  
  This clear separation makes code easy to maintain and test.

- **Better Auth for Authentication**  
  Provides sign-up, sign-in, password hashing, session tokens, and protected routing. Offloads complex auth concerns so developers can focus on financial features.

- **Drizzle ORM & PostgreSQL**  
  Type-safe database access ensures that queries and models stay in sync with TypeScript definitions, reducing runtime errors and simplifying migrations.

- **TypeScript Throughout**  
  Ensures consistent typing from database schemas to API responses and frontend props, improving reliability and developer productivity.

**Scalability:** Serverless API routes on Vercel allow automatic horizontal scaling.  
**Maintainability:** Layered code and strong typing make it easy to onboard new developers and safely extend functionality.  
**Performance:** Server Components reduce client bundle size, and Vercel’s global edge network serves pages and assets quickly worldwide.

---

## Database Management

- **Database Type:** Relational (SQL)
- **System Used:** PostgreSQL (hosted as a managed service for automatic backups and high availability)
- **ORM:** Drizzle ORM for type-safe queries and migrations

**Data Structure & Practices:**
- Tables represent core entities: users, sessions, transactions, assets, categories.
- Migrations are kept alongside code, enabling version-controlled schema changes.
- Connection pooling and query caching (via PostgreSQL’s built-in mechanisms) ensure efficient query performance under load.
- Regular backups and retention policies are configured by the managed provider.

---

## Database Schema

### Human-Readable Overview

1. **users**  
   • id: unique identifier  
   • email, password_hash  
   • created_at, updated_at

2. **sessions** (managed by Better Auth)  
   • id, user_id (FK to users)  
   • session_token, expires_at

3. **categories**  
   • id, user_id (FK)  
   • name, type ("expense" or "income")  
   • created_at

4. **assets**  
   • id, user_id (FK)  
   • name, value  
   • acquired_date

5. **transactions**  
   • id, user_id (FK)  
   • amount, date  
   • category_id (FK to categories)  
   • asset_id (optional FK to assets)  
   • description

### PostgreSQL Schema (SQL)

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE sessions (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('expense', 'income')) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE assets (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  value NUMERIC(12, 2) NOT NULL,
  acquired_date DATE
);

CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL,
  date DATE NOT NULL,
  category_id INT REFERENCES categories(id),
  asset_id INT REFERENCES assets(id),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## API Design and Endpoints

We follow a RESTful pattern using Next.js API routes. Key endpoints include:

- **Auth** (`/app/api/auth/`)
  - `POST /signup`: Register new user
  - `POST /signin`: Create session
  - `POST /signout`: Invalidate session

- **Chat** (`/app/api/chat/route.ts`)
  - `POST /chat`: Accepts user message, calls AI service, executes business logic (e.g., addExpense), returns AI response.

- **Transactions** (`/app/api/transactions/route.ts`)
  - `GET /transactions`: List user’s transactions (with filters: date range, category)
  - `POST /transactions`: Add a new transaction
  - `PUT /transactions/:id`: Update an existing transaction
  - `DELETE /transactions/:id`: Remove a transaction

- **Categories** (`/app/api/categories/route.ts`)
  - CRUD endpoints for user-defined categories

- **Assets** (`/app/api/assets/route.ts`)
  - CRUD endpoints for tracking user assets

- **Dashboard Data** (`/app/api/dashboard/route.ts`)
  - `GET /dashboard/overview`: Returns summary metrics (total expenses, income, net worth)

Each route:  
• Validates session via middleware  
• Parses and validates input payloads  
• Calls service methods  
• Returns structured JSON responses with appropriate HTTP status codes

---

## Hosting Solutions

- **Frontend & API Hosting:** Vercel (optimized for Next.js)  
  • Global edge network and CDN for fast static asset delivery  
  • Serverless function scaling for API routes  
  • Built-in environment variable management and deployments from Git

- **Database Hosting:** Managed PostgreSQL (e.g., AWS RDS, Supabase, or Neon)  
  • Automatic backups, high-availability replicas, and encrypted data at rest  
  • Connection pooling to handle bursts of API traffic cost-effectively

**Benefits:**  
• High reliability with minimal DevOps overhead  
• Automatic scaling as user base grows  
• Predictable cost models for both compute and storage

---

## Infrastructure Components

- **Content Delivery Network (CDN):** Vercel’s global CDN caches all static assets (JS, CSS, images) at edge locations.

- **Load Balancing:** Handled automatically by Vercel’s serverless platform, distributing API requests across edge functions.

- **Caching Mechanisms:**  
  • CDN-level caching for static files  
  • Database-level caching (PostgreSQL internal caching)  
  • Option to add Redis or in-memory cache for expensive API calls in future

- **Docker & Docker Compose:** Used for local development of the PostgreSQL database, ensuring a consistent environment across machines.

---

## Security Measures

- **Authentication & Authorization:**  
  • Better Auth library handles sign-up, sign-in, session tokens, and protected API routes.  
  • Middleware checks ensure only authenticated users can access their data.

- **Data Encryption:**  
  • HTTPS/TLS enforced for all frontend and API traffic.  
  • Environment variables store secrets (API keys, database credentials) securely.  
  • Managed database encryption at rest and in transit by the provider.

- **Input Validation & Sanitization:**  
  • All incoming payloads validated with TypeScript types and runtime checks.  
  • Protection against SQL injection via parameterized queries in Drizzle.

- **Password Security:**  
  • Passwords hashed with a strong algorithm (e.g., bcrypt) by Better Auth.

---

## Monitoring and Maintenance

- **Performance Monitoring:**  
  • Vercel Analytics tracks request rates, latencies, and error rates.  
  • Database performance monitored via provider’s dashboard (CPU, connections, slow queries).

- **Error Tracking:**  
  • Integrate Sentry (or similar) for real-time error reporting in both API routes and frontend.

- **Logging:**  
  • API route logs visible in Vercel dashboard.  
  • Optionally forward logs to a central logging service (e.g., Logflare).

- **Maintenance Practices:**  
  • Automated dependency updates with Dependabot.  
  • Scheduled database backups and restore drills.  
  • Regular schema migrations versioned via Drizzle.  
  • Security audits of dependencies and periodic penetration testing.

---

## Conclusion and Overall Backend Summary

This backend architecture combines the scalability of Vercel’s serverless platform with the reliability and type safety of PostgreSQL and Drizzle ORM. Key strengths:

- **Rapid Development:** Next.js API routes and Better Auth drastically reduce boilerplate.  
- **Type Safety:** Drizzle and TypeScript ensure data integrity end-to-end.  
- **Clear Separation:** Controllers, services, and repositories keep business logic organized and testable.  
- **Scalable & Cost-Effective:** Serverless functions scale on demand; managed database handles growth without constant DevOps intervention.

Unique aspects such as AI function-calling via dedicated API endpoints, combined with a modular, component-driven design, position this project to deliver a robust, secure, and user-friendly personal accounting experience.