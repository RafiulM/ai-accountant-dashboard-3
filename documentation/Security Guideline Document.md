# Security Guidelines for AI Personal Accountant Dashboard

This document outlines essential security practices tailored to the AI Personal Accountant project. It covers authentication, data protection, API security, web hygiene, infrastructure hardening, and dependency management. Follow these guidelines to build a robust, secure application by design.

## 1. Secure Authentication & Access Control

- **Strong Password Policies**  
  • Enforce minimum length (≥ 12 characters), complexity (upper/lowercase, numbers, symbols), and rotation if necessary.  
  • Use Argon2 or bcrypt with per-user salts for hashing.  
- **Better Auth Configuration**  
  • Verify that `Better Auth` enforces account lockout after multiple failed attempts.  
  • Store session identifiers in secure, HttpOnly, SameSite=Strict cookies.  
  • Set idle and absolute session timeouts and provide a logout endpoint to destroy server-side sessions.  
  • Protect against session fixation by regenerating session IDs on login.  
- **Role-Based Access Control (RBAC)**  
  • Define roles (e.g., `user`, `admin`) in JWT claims or session data.  
  • Perform server-side authorization checks in every protected Next.js API route (`app/api/`).  
  • Deny unauthorized requests explicitly; do not rely on obscurity.  
- **Multi-Factor Authentication (MFA)**  
  • Offer a second factor (TOTP via authenticator apps or SMS/email OTP) for sensitive actions (e.g., adding new payment details).  
  • Store MFA seeds securely and allow users to manage their MFA devices.  

## 2. Input Handling & Validation

- **Server-Side Validation**  
  • Validate all inputs in API routes using a schema validator (e.g., Zod, Joi).  
  • Reject invalid payloads with generic error messages; avoid verbose stack traces.  
- **Prevent Injection Attacks**  
  • Use Drizzle ORM’s parameterized queries for all database operations.  
  • Never build SQL strings via string concatenation.  
- **Cross-Site Scripting (XSS) Mitigation**  
  • Encode dynamic values in the React UI using built-in React escaping.  
  • Restrict allowed HTML in any rich-text inputs.  
  • Implement a strong Content Security Policy (CSP) to limit script sources.  
- **CSRF Protection**  
  • Use anti-CSRF tokens (synchronizer token pattern) for all state-changing requests (POST/PUT/DELETE).  
  • Ensure token verification on the server for each request.  
- **File Upload Safety** (if needed)  
  • Validate file type, size, and content on the server.  
  • Store uploads outside the webroot with restricted permissions.  

## 3. Data Protection & Privacy

- **Encryption in Transit**  
  • Enforce HTTPS (TLS 1.2+) for all frontend and API traffic.  
  • Redirect HTTP to HTTPS and set `Strict-Transport-Security` header.  
- **Encryption at Rest**  
  • Enable database encryption features (e.g., AWS RDS encryption or PostgreSQL TDE).  
  • Encrypt sensitive PII fields at the application level if required by regulation.  
- **Secrets Management**  
  • Store API keys, JWT secrets, and database credentials in a secrets manager (e.g., AWS Secrets Manager, Vault) or Vercel environment variables.  
  • Rotate secrets periodically and on suspicion of compromise.  
- **Data Minimization & Masking**  
  • Only persist and expose fields necessary for functionality (e.g., do not store full credit card numbers).  
  • Mask PII (e.g., show only last four digits of account numbers in the UI).  

## 4. API & Service Security

- **HTTPS & CORS**  
  • Enforce TLS on all API routes.  
  • Restrict CORS to trusted origins (e.g., your dashboard domain).  
- **Rate Limiting & Throttling**  
  • Implement per-API-key or per-user rate limits to guard against brute-force and DoS.  
  • Return `429 Too Many Requests` when thresholds are exceeded.  
- **Authentication & Authorization**  
  • Validate JWTs on each request: verify signature, `exp` claim, and issuer/audience.  
  • Use the appropriate HTTP methods (GET for reads, POST for creation, etc.) and return correct status codes.  
- **API Versioning**  
  • Namespace your API (`/api/v1/chat`, `/api/v2/transactions`) to allow safe evolutionary changes.  

## 5. Web Application Security Hygiene

- **Security Headers**  
  • `Content-Security-Policy`: restrict sources for scripts, styles, images.  
  • `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'` to prevent clickjacking.  
  • `X-Content-Type-Options: nosniff` to stop MIME sniffing.  
  • `Referrer-Policy: strict-origin-when-cross-origin`.  
- **Secure Cookies**  
  • Set `Secure`, `HttpOnly`, and `SameSite=Strict` on session/auth cookies.  
- **Client-Side Storage**  
  • Avoid storing tokens or PII in `localStorage` or `sessionStorage`.  
- **Subresource Integrity (SRI)**  
  • Add SRI hashes for any third-party scripts or stylesheets loaded via CDNs.  

## 6. Infrastructure & Configuration Management

- **Server Hardening**  
  • Disable unused ports and services on the host OS and containers.  
  • Run database and application servers under least-privileged accounts.  
- **Secure Defaults**  
  • Disable debug/logging endpoints in production.  
  • Use production-ready build flags (`next build`) and environment variables.  
- **TLS Configuration**  
  • Disable TLS 1.0/1.1; prefer TLS 1.2+ with strong cipher suites.  
  • Regularly renew certificates and enable OCSP stapling.  

## 7. Dependency Management

- **Vet Dependencies**  
  • Review npm packages (`Better Auth`, `shadcn/ui`, `Drizzle`) for security advisories and maintenance status.  
- **Lockfiles & SCA**  
  • Commit `package-lock.json` or `yarn.lock` to ensure deterministic installs.  
  • Integrate automated SCA tools (e.g., Dependabot, Snyk) to detect vulnerabilities in transitive deps.  
- **Minimal Footprint**  
  • Only include libraries essential to your application logic.  

## Conclusion
Implementing these security measures from the outset will ensure your AI Personal Accountant application remains resilient against common threats. Regularly review and update your practices in line with evolving security standards and project requirements.