# Frontend Guideline Document

This document outlines the frontend setup for the AI Personal Accountant dashboard. It explains the architecture, design principles, styling choices, component structure, state management, routing, performance optimizations, testing strategies, and the overall summary of our frontend approach. You don’t need a deep technical background—this guide uses everyday language to explain each part.

## 1. Frontend Architecture

### 1.1 Overall Structure
- Framework: **Next.js (App Router)** provides file-based routing, server-side rendering (SSR), static site generation (SSG), and incremental static regeneration (ISR). It keeps our app fast and SEO-friendly.
- View Layer: **React** builds the UI in pieces called components.
- Components Library: **shadcn/ui** offers ready-made, modern React components we can customize.
- Styling: **Tailwind CSS** gives us a utility-first approach—small, reusable classes for consistent styling.
- Language: **TypeScript** adds type safety, catching errors early.

### 1.2 Supporting Scalability, Maintainability & Performance
- Modular file layout (pages, components, lib, db) keeps features isolated and easy to grow.
- Server and Client Components (Next.js pattern) let us fetch data on the server for dashboards and run dynamic interactions on the client for chat.
- Type-safe Drizzle ORM schemas live alongside code, so database changes stay in sync with frontend expectations.
- Dockerized dev environment ensures everyone runs the same local setup, reducing "it works on my machine" issues.

## 2. Design Principles

### 2.1 Key Principles
- **Usability:** Simple, clear interfaces. Labels and buttons are descriptive so users know exactly what will happen.
- **Accessibility:** We follow WCAG basics—enough color contrast, keyboard navigation, and proper ARIA labels.
- **Responsiveness:** The layout adapts smoothly from phone to tablet to desktop.
- **Consistency:** Reuse the same buttons, inputs, colors, and spacing throughout.
- **Performance-First:** Minimize load times and provide user feedback (loading skeletons, spinners).

### 2.2 Applying Principles in UI
- All form fields have clear focus states and error messages.
- Navigation and content reorder gracefully on narrower viewports.
- Standardized spacing (e.g., 8px increments) and font sizes ensure a uniform look.

## 3. Styling and Theming

### 3.1 Styling Approach
- **Utility-First with Tailwind CSS:** We write classes like `px-4 py-2 bg-primary` instead of custom CSS files. This speeds up development and keeps styles consistent.
- No BEM or SMACSS needed—Tailwind’s approach handles specificity and naming.

### 3.2 Theming
- **Light & Dark Mode** out of the box using Tailwind’s `dark:` variants and the `next-themes` package.
- Theme toggle lives in the site header; switching happens instantly without reloading.

### 3.3 Visual Style
- Overall look: **Modern flat design** with subtle glassmorphism touches (frosted glass effect) on dashboard cards to highlight summaries.
- Fonts: **Inter** for a clean, professional feel (imported via Google Fonts or Next.js font optimization).

### 3.4 Color Palette
- Primary: #4F46E5 (indigo 600)
- Primary Light: #EEF2FF (indigo 50)
- Secondary: #10B981 (emerald 500)
- Accent: #F59E0B (amber 500)
- Neutral Light: #F3F4F6 (gray 100)
- Neutral Dark: #1F2937 (gray 800)
- Error: #EF4444 (red 500)
- Success: #22C55E (green 500)

## 4. Component Structure

- **Atomic Components (components/ui):** Buttons, inputs, tables, cards from shadcn/ui. These are styled once and reused everywhere.
- **Feature Components (components):** ChartAreaInteractive, DataTable, SectionCards, ChatInput—built on top of atomic pieces and customized for finance and chat.
- **Layout Components:** SiteHeader, AppSidebar, DashboardLayout manage the overall page shells.

Why this matters:
- **Reusability:** Write a component once, use it in many places.
- **Maintainability:** If you update a button’s style, every button updates automatically.
- **Clarity:** Developers know where to find UI pieces vs. business-logic pieces.

## 5. State Management

- **Local State (React Hooks):** Each component manages its own state (e.g., open/closed modals, form inputs).
- **Global / Shared State:** We recommend **Zustand** if chat history or user settings need to be accessed across many components.
- **Context API:** Lightweight option for theming or session data.

This layered approach keeps state close to where it’s used, reducing unnecessary re-renders.

## 6. Routing and Navigation

- **File-Based Routes (Next.js App Router):** Pages live under `app/` (e.g., `app/page.tsx`, `app/dashboard/page.tsx`). Nested folders create nested layouts.
- **Dynamic Routes:** For detail views (`app/transactions/[id]/page.tsx`).
- **Protected Routes:** We wrap dashboard routes in an authentication check (Better Auth) to redirect unauthenticated users to sign-in.
- **Linking:** Use Next.js `<Link>` component for client-side navigation and fast page loads.

## 7. Performance Optimization

- **Code Splitting & Lazy Loading**: Use `next/dynamic` to load heavy components (e.g., chart library) only when needed.
- **Image Optimization:** Next.js `<Image>` automatically serves the best size/format.
- **Tailwind JIT:** Compiles only the classes we use, keeping CSS bundle small.
- **Caching & ISR:** Dashboard data can be cached at the edge for faster repeat visits.
- **Minify & Compress:** Production builds automatically minify JS/CSS and compress assets.

## 8. Testing and Quality Assurance

### 8.1 Unit Testing
- **Vitest** + **React Testing Library** for component logic (e.g., parsing AI commands, validating form inputs).

### 8.2 Integration Testing
- Test the chat flow: sending a message, receiving AI response, and writing to the database.
- Use **Vitest** or **Jest** in combination with a SQLite or test Postgres database.

### 8.3 End-to-End Testing
- **Cypress** or **Playwright** for user journeys: sign-in, switch themes, send chat messages, view updated dashboard charts.

### 8.4 Linting & Formatting
- **ESLint** with TypeScript plugin enforces code style and catches common errors.
- **Prettier** for consistent formatting across the codebase.
- **Husky** + **lint-staged** to run checks before each commit.

## 9. Conclusion and Overall Frontend Summary

We’ve chosen a modern Next.js foundation with React, Tailwind CSS, and shadcn/ui to build a fast, maintainable, and visually consistent AI personal accountant dashboard. Our approach:

- Scales easily with file-based routing and modular components.
- Prioritizes usability and accessibility with clear design principles.
- Stays performative via lazy loading, image optimization, and server components.
- Ensures quality through a layered testing strategy and automated linting.

This setup lets you focus on the core AI and financial features—secure authentication, intuitive dashboards, and a responsive chat interface—while relying on a rock-solid frontend framework that anyone can understand and extend.