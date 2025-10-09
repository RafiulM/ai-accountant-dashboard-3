# Tech Stack Document

This document explains, in everyday language, the technology choices behind the AI Personal Accountant dashboard. It shows how each piece fits together and why it was selected, so anyone—technical or not—can understand the full picture.

## 1. Frontend Technologies

These tools shape everything a user sees and interacts with in their browser:

- **Next.js (App Router)**
  - A modern React framework that handles page routing, server-side rendering, and code splitting out of the box.
  - Makes the app fast by pre-rendering pages on the server and only loading the necessary JavaScript.

- **React**
  - A popular library for building user interfaces with reusable components.
  - Lets us break complex UIs into small, testable pieces.

- **shadcn/ui**
  - A set of high-quality, ready-made UI components (buttons, tables, cards, charts).
  - Speeds up development by providing consistent styling and behavior across the app.

- **Tailwind CSS**
  - A utility-first styling framework that makes it easy to customize design without writing custom CSS files.
  - Enables quick theming and responsive layouts using simple class names.

- **TypeScript**
  - Adds type safety to JavaScript, catching errors at build time.
  - Ensures consistent data shapes and fewer runtime crashes.

- **Zustand (optional)**
  - A lightweight state-management library for React.
  - Can manage chat history or share state between components without complexity.

## 2. Backend Technologies

These components power the application’s logic, data storage, and security:

- **Next.js API Routes**
  - Serverless endpoints built into Next.js (e.g., `/app/api/chat/route.ts`).
  - Handle AI requests, parse natural language, run database queries, and return results.

- **Better Auth**
  - A user-authentication library that manages sign-up, sign-in, password hashing, and session handling.
  - Protects private financial data behind secure routes.

- **PostgreSQL**
  - A reliable, full-featured relational database.
  - Stores all user data: transactions, assets, budgets, categories, etc.

- **Drizzle ORM**
  - A type-safe layer on top of PostgreSQL.
  - Lets us define database schemas in code and run queries without risking mismatched data types.

- **TypeScript (Backend)**
  - Extends type safety into API routes, database models, and configuration files.

## 3. Infrastructure and Deployment

These choices ensure the project is easy to deploy, maintain, and scale:

- **Vercel**
  - Hosting platform specifically optimized for Next.js apps and serverless functions.
  - Provides automatic builds, instant rollbacks, and global edge networks for fast performance.

- **Docker & Docker Compose**
  - Containerize the PostgreSQL database and local environment.
  - Guarantees that every developer sees the same setup when running the app locally.

- **Git & GitHub**
  - Version control system to track changes, collaborate with teammates, and manage code reviews.

- **CI/CD Pipelines (GitHub Actions or Vercel)**
  - Automatically run tests and deploy the app when new code is merged.
  - Ensures only tested, working code reaches production.

- **ESLint & Prettier**
  - Code-style and formatting tools that enforce consistent syntax and catch common mistakes early.

## 4. Third-Party Integrations

These external services add valuable features without building everything from scratch:

- **OpenAI (or other AI provider)**
  - Provides the natural-language processing and function-calling capabilities.
  - Parses user messages (e.g., “Add an expense of $25 for lunch”) and returns structured data.

- **Environment Variables**
  - Securely store API keys and credentials in a `.env` file.
  - Prevents sensitive information from being exposed in the source code.

## 5. Security and Performance Considerations

Steps taken to protect user data and deliver a smooth experience:

- **Authentication & Authorization**
  - Better Auth handles password hashing, session tokens, and secure cookie settings.
  - Protects every dashboard and API route behind user login.

- **Data Validation & Type Safety**
  - Drizzle ORM and TypeScript ensure financial data always matches the expected format before reaching the database.

- **Server-Side Rendering & Caching**
  - Next.js pre-renders pages and caches responses at the edge.
  - Speeds up load times and reduces server load.

- **Error Handling & Feedback**
  - Clear error messages in the chat interface (e.g., “Sorry, I couldn’t parse that amount.”).
  - Fallback UI components (skeleton loaders, spinners) during data fetches to keep the interface responsive.

- **Performance Testing**
  - Recommended to write unit tests with Vitest and React Testing Library.
  - Integration tests for full chat flows, ensuring the app handles real-world usage without slowdowns.

## 6. Conclusion and Overall Tech Stack Summary

This AI Personal Accountant application uses a modern, full-stack approach that balances developer productivity with a polished user experience. Key highlights:

- **Next.js + React** provide the foundation for a fast, SEO-friendly frontend and flexible serverless backend.
- **shadcn/ui + Tailwind CSS** deliver a consistent, easily customizable design system.
- **PostgreSQL + Drizzle ORM** ensure reliable, type-safe data storage for financial records.
- **Better Auth** guarantees that user data stays private behind a secure authentication layer.
- **Vercel, Docker, GitHub, and CI/CD** create a smooth path from development to production, with rollback and testing safeguards.
- **OpenAI integration** powers the core AI chat feature, turning user messages into actionable financial records.

Together, these technologies form a cohesive stack tailored to your project’s goals: a secure, responsive, and intelligent personal accounting dashboard that you can expand with confidence.