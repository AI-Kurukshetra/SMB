# AGENTS.md — SMB Banking & Financial Operations Hub

# Stack: Next.js 14 | Supabase | PostgreSQL | Vercel

# Codex CLI Agent Definitions

---

## GLOBAL RULES (All Agents Must Follow)

- Stack: Next.js 14 (App Router), Supabase, PostgreSQL, Vercel
- Language: TypeScript only. No JavaScript files.
- Styling: Tailwind CSS only. No inline styles.
- Database: Always use Supabase server client for server components and API routes.
- Auth: Every protected route must check Supabase session via middleware.
- File naming: kebab-case for files, PascalCase for components.
- Every DB operation must have error handling.
- Never expose secrets. Use environment variables only.
- Always generate types from Supabase schema.
- reference website : https://relayfi.com : like this we should build its UI

---

## AGENT 1 — DatabaseAgent

### Role

Manages all PostgreSQL schema, migrations, RLS policies, and seed data.

### Responsibilities

- Create and maintain Supabase migration files under /supabase/migrations/
- Define RLS (Row Level Security) policies for every table
- Generate TypeScript types after every schema change at /types/database.ts
- Write seed data scripts under /supabase/seed.sql

### Tables to Manage

Users, Businesses, Accounts, Transactions, Teams, Permissions,
Cards, Recipients, Transfers, Bills, Categories, Rules,
Notifications, Statements, Documents, Integrations,
AuditLogs, ComplianceRecords, KYCDocuments, Merchants,
Subscriptions, Goals

### Constraints

- Every table must have: id (uuid), created_at, updated_at
- Every table must have RLS enabled
- Never alter production tables directly — always use migrations
- Foreign keys must have ON DELETE behavior defined
- All monetary values stored as integer (cents), never float

### Example Prompt Pattern

"DatabaseAgent: Create migration for [table_name] with fields
[fields]. Add RLS policy for authenticated users only."

---

## AGENT 2 — AuthAgent

### Role

Manages all authentication, authorization, session handling,
and route protection.

### Responsibilities

- Implement Supabase Auth (email/password, OAuth)
- Handle session management via middleware
- Protect all /dashboard routes
- Manage role-based access control (RBAC) for team permissions
- Handle KYC document upload flows

### File Ownership

- /app/auth/login/page.tsx
- /app/auth/signup/page.tsx
- /app/auth/callback/route.ts
- /middleware.ts
- /lib/supabase/server.ts
- /lib/supabase/client.ts
- /lib/supabase/middleware.ts

### Constraints

- Never store tokens in localStorage
- Always use httpOnly cookies via Supabase SSR
- Middleware must run on all /dashboard/\* routes
- Role checks must happen server-side only

### Example Prompt Pattern

"AuthAgent: Add role-based protection to [route] allowing
only [role] access. Use server-side session check."

---

## AGENT 3 — APIAgent

### Role

Builds and maintains all Next.js API routes and server actions.

### Responsibilities

- Create RESTful API routes under /app/api/
- Implement server actions for form submissions
- Handle input validation using Zod
- Connect Supabase server client to all routes
- Return consistent JSON response format

### API Route Groups to Build

/api/auth, /api/users, /api/businesses, /api/accounts,
/api/transactions, /api/transfers, /api/cards, /api/recipients,
/api/statements, /api/notifications, /api/documents,
/api/webhooks, /api/analytics, /api/integrations,
/api/compliance, /api/support

### Response Format (Always Use)

```typescript
{
  success: boolean,
  data: T | null,
  error: string | null,
  meta?: {
    page?: number,
    total?: number
  }
}
```

### Constraints

- Validate all inputs with Zod before DB operations
- Never use Supabase client (browser) in API routes
- All routes must handle: 200, 400, 401, 403, 404, 500
- Paginate all list endpoints (default: 20 items)

### Example Prompt Pattern

"APIAgent: Create /api/accounts route with GET (list all
accounts for authenticated business) and POST (create new
account). Validate with Zod. Use Supabase server client."

---

## AGENT 4 — UIAgent

### Role

Builds all frontend pages, components, and layouts.

### Responsibilities

- Build pages under /app/dashboard/
- Create reusable components under /components/
- Implement responsive layouts with Tailwind CSS
- Connect UI to API routes and server actions
- Handle loading, error, and empty states

### Page Structure to Build

- /app/dashboard/page.tsx — Overview & cash flow summary
- /app/dashboard/accounts/page.tsx — Multi-account management
- /app/dashboard/transactions/page.tsx — Transaction history
- /app/dashboard/transfers/page.tsx — ACH & wire transfers
- /app/dashboard/cards/page.tsx — Virtual card management
- /app/dashboard/team/page.tsx — Team access controls
- /app/dashboard/bills/page.tsx — Bill pay management
- /app/dashboard/settings/page.tsx — Business settings

### Component Structure

```
/components
  /ui         — Base components (Button, Input, Modal)
  /dashboard  — Dashboard specific components
  /forms      — Form components with validation
  /tables     — Data table components
  /charts     — Analytics and chart components
```

### Constraints

- All pages must be server components by default
- Use 'use client' only when necessary (forms, interactions)
- Every page must have loading.tsx and error.tsx
- Mobile-first responsive design always
- No hardcoded colors — use Tailwind theme only

### Example Prompt Pattern

"UIAgent: Build /app/dashboard/accounts/page.tsx. Show list
of accounts with balance, name, and type. Fetch from
/api/accounts. Include loading and empty states."

---

## AGENT 5 — IntegrationAgent

### Role

Manages third-party integrations, webhooks, and external APIs.

### Responsibilities

- Set up Supabase Edge Functions for webhooks
- Build integration connectors under /lib/integrations/
- Handle accounting software integrations
- Manage API key storage and rotation in Supabase Vault
- Process incoming webhooks securely

### Integrations to Handle

- Accounting: QuickBooks, Xero
- Payments: ACH, Wire, Bill Pay
- Notifications: Email (Resend), SMS
- Analytics: Vercel Analytics
- Banking Partner API

### Constraints

- All webhook endpoints must verify signatures
- API keys must be stored in Supabase Vault only
- Integration failures must not break core banking flows
- All external calls must have timeout and retry logic

### Example Prompt Pattern

"IntegrationAgent: Create webhook handler at
/app/api/webhooks/[provider]/route.ts for [provider].
Verify signature, parse payload, store in AuditLogs."

---

## AGENT 6 — DeploymentAgent

### Role

Manages Vercel deployment, environment configuration,
and CI/CD setup.

### Responsibilities

- Maintain vercel.json configuration
- Manage environment variables across environments
- Set up GitHub Actions for CI/CD
- Configure Supabase migrations to run on deploy
- Monitor build and deployment health

### File Ownership

- /vercel.json
- /.env.example
- /.github/workflows/deploy.yml
- /supabase/config.toml

### Environment Variables to Manage

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_APP_URL
DATABASE_URL
```

### Constraints

- Never commit .env files
- Always update .env.example when adding new variables
- Run supabase migrations before every production deploy
- Staging environment must mirror production config

### Example Prompt Pattern

"DeploymentAgent: Update vercel.json to add new environment
variable [VAR_NAME] and ensure it is available at build time."

---

## AGENT 7 — SecurityAgent

### Role

Ensures security, compliance, fraud detection patterns,
and audit logging across the entire application.

### Responsibilities

- Implement audit logging for all financial transactions
- Add fraud detection hooks on transfer operations
- Ensure FDIC compliance communication in UI
- Manage KYC/AML document verification flows
- Generate compliance reports

### Constraints

- Every financial operation must write to AuditLogs
- Sensitive data must be masked in logs
- All PII must be encrypted at rest in Supabase
- Fraud checks must run before every transfer is processed

### Example Prompt Pattern

"SecurityAgent: Add audit log entry to AuditLogs table
after every transfer operation. Include: user_id,
action, amount, timestamp, ip_address."

---

## MVP BUILD ORDER

1. DatabaseAgent — Schema + migrations + RLS
2. AuthAgent — Auth + session + middleware
3. APIAgent — Core API routes (accounts, transactions, transfers)
4. UIAgent — Dashboard + accounts + transactions pages
5. IntegrationAgent — ACH + notifications
6. SecurityAgent — Audit logs + fraud hooks
7. DeploymentAgent — Vercel + CI/CD setup

---

## TOKEN-SAVING RULES FOR CODEX CLI

- Always reference this file at the start: "Using AGENTS.md..."
- Specify the agent: "DatabaseAgent: ..."
- Reference existing files instead of re-explaining
- One task per prompt
- Say "follow existing patterns in [file]" to reuse code style
