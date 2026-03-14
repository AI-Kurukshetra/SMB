# SKILL.md — SMB Banking & Financial Operations Hub
# Stack: Next.js 14 (App Router) | Supabase | PostgreSQL | Vercel
# This file is auto-read by Codex CLI — defines all conventions
# Last Updated: March 2026

---

## 1. PROJECT OVERVIEW
A modern SMB banking platform inspired by Relay Financial.
Provides multi-account management, ACH/wire transfers, team
collaboration, and financial operations for small businesses.
No OAuth. Email/password registration with email verification
and TOTP 2FA only. All DB access strictly through API routes.

---

## 2. TECH STACK
- Frontend    : Next.js 14 (App Router), TypeScript, Tailwind CSS
- Backend     : Next.js API Routes, Server Actions, Supabase Edge Functions
- Database    : Supabase (PostgreSQL)
- Auth        : Supabase Auth (email/password ONLY — no OAuth)
- 2FA         : TOTP (Google Authenticator / Authy)
- Email       : SMTP via Resend
- Deploy      : Vercel (frontend), Supabase (database + edge functions)
- Validation  : Zod
- State       : Zustand (client), Server Components (server)

---

## 3. COMPLETE FOLDER STRUCTURE

/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── signup/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── verify-email/
│   │   │   └── page.tsx
│   │   ├── confirm/
│   │   │   └── route.ts
│   │   ├── 2fa/
│   │   │   ├── setup/page.tsx
│   │   │   └── verify/page.tsx
│   │   └── reset-password/
│   │       ├── page.tsx
│   │       └── confirm/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── accounts/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── transactions/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── transfers/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── cards/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── team/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── bills/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── recipients/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── statements/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── documents/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── goals/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── merchants/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   ├── compliance/
│   │   │   ├── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── error.tsx
│   │   └── settings/
│   │       ├── page.tsx
│   │       ├── loading.tsx
│   │       └── error.tsx
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register/route.ts
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   ├── verify-email/route.ts
│   │   │   ├── reset-password/route.ts
│   │   │   └── 2fa/
│   │   │       ├── setup/route.ts
│   │   │       └── verify/route.ts
│   │   ├── accounts/route.ts
│   │   ├── transactions/route.ts
│   │   ├── transfers/route.ts
│   │   ├── cards/route.ts
│   │   ├── team/route.ts
│   │   ├── bills/route.ts
│   │   ├── recipients/route.ts
│   │   ├── statements/route.ts
│   │   ├── documents/route.ts
│   │   ├── notifications/route.ts
│   │   ├── goals/route.ts
│   │   ├── merchants/route.ts
│   │   ├── subscriptions/route.ts
│   │   ├── rules/route.ts
│   │   ├── categories/route.ts
│   │   ├── webhooks/[provider]/route.ts
│   │   ├── analytics/route.ts
│   │   ├── integrations/route.ts
│   │   ├── compliance/route.ts
│   │   └── support/route.ts
│   ├── layout.tsx
│   └── globals.css
│
├── components/
│   ├── ui/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Badge.tsx
│   │   ├── Card.tsx
│   │   ├── Alert.tsx
│   │   └── Skeleton.tsx
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   ├── TwoFactorForm.tsx
│   │   └── ResetPasswordForm.tsx
│   ├── dashboard/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── AccountCard.tsx
│   │   ├── BalanceSummary.tsx
│   │   └── QuickActions.tsx
│   ├── forms/
│   │   ├── TransferForm.tsx
│   │   ├── AccountForm.tsx
│   │   ├── BillPayForm.tsx
│   │   └── RecipientForm.tsx
│   ├── tables/
│   │   ├── TransactionTable.tsx
│   │   ├── TransferTable.tsx
│   │   └── TeamTable.tsx
│   └── charts/
│       ├── CashFlowChart.tsx
│       ├── SpendingChart.tsx
│       └── BalanceChart.tsx
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── validations/
│   │   ├── auth.ts
│   │   ├── accounts.ts
│   │   ├── transfers.ts
│   │   ├── bills.ts
│   │   └── recipients.ts
│   ├── email/
│   │   ├── templates/
│   │   │   ├── verify-email.tsx
│   │   │   ├── reset-password.tsx
│   │   │   └── transfer-alert.tsx
│   │   └── send.ts
│   └── utils.ts
│
├── types/
│   ├── database.ts
│   └── index.ts
│
├── hooks/
│   ├── useAccounts.ts
│   ├── useTransactions.ts
│   └── useAuth.ts
│
├── supabase/
│   ├── migrations/
│   │   ├── 20240001_create_users.sql
│   │   ├── 20240002_create_businesses.sql
│   │   ├── 20240003_create_accounts.sql
│   │   ├── 20240004_create_transactions.sql
│   │   ├── 20240005_create_transfers.sql
│   │   ├── 20240006_create_teams.sql
│   │   ├── 20240007_create_permissions.sql
│   │   ├── 20240008_create_cards.sql
│   │   ├── 20240009_create_recipients.sql
│   │   ├── 20240010_create_bills.sql
│   │   ├── 20240011_create_categories.sql
│   │   ├── 20240012_create_rules.sql
│   │   ├── 20240013_create_notifications.sql
│   │   ├── 20240014_create_statements.sql
│   │   ├── 20240015_create_documents.sql
│   │   ├── 20240016_create_integrations.sql
│   │   ├── 20240017_create_audit_logs.sql
│   │   ├── 20240018_create_compliance_records.sql
│   │   ├── 20240019_create_kyc_documents.sql
│   │   ├── 20240020_create_merchants.sql
│   │   ├── 20240021_create_subscriptions.sql
│   │   ├── 20240022_create_goals.sql
│   │   └── 20240023_create_rls_policies.sql
│   ├── seed.sql
│   └── config.toml
│
├── middleware.ts
├── AGENTS.md
├── SKILL.md
├── vercel.json
├── .env.example
└── .gitignore

---

## 4. NAMING CONVENTIONS

### Files & Folders
- Pages       : kebab-case  → /app/dashboard/my-accounts/page.tsx
- Components  : PascalCase  → AccountCard.tsx
- Hooks       : camelCase   → useAccounts.ts
- Utils       : camelCase   → formatCurrency.ts
- Types       : PascalCase  → AccountType.ts
- API routes  : kebab-case  → /api/account-details/route.ts

### Variables & Functions
- Constants        : UPPER_SNAKE_CASE → MAX_TRANSFER_LIMIT
- Functions        : camelCase        → getAccountBalance()
- Components       : PascalCase       → AccountSummaryCard
- Types/Interfaces : PascalCase       → BusinessAccount

---

## 5. AUTHENTICATION FLOW (No OAuth)

### Registration Flow (Relay UI Pattern)
Step 1  — User fills registration form:
          Legal first name, Legal last name,
          Work email, Password,
          Date of birth, Phone number,
          Agree to Terms & Privacy Policy
Step 2  — Submit → /api/auth/register
Step 3  — Zod validates all fields server side
Step 4  — Supabase creates user account
Step 5  — Verification email sent via SMTP (Resend)
Step 6  — User redirected to /auth/verify-email page
Step 7  — User clicks email link → /auth/confirm
Step 8  — Email verified → redirect to /auth/2fa/setup
Step 9  — User scans QR code (Google Authenticator/Authy)
Step 10 — User enters OTP to confirm 2FA setup
Step 11 — Backup codes generated and shown ONCE
Step 12 — Redirect to /dashboard ✅

### Login Flow
Step 1  — User enters email + password
Step 2  — POST to /api/auth/login
Step 3  — Supabase validates credentials
Step 4  — Check if 2FA is enabled
Step 5  — Redirect to /auth/2fa/verify
Step 6  — User enters 6-digit TOTP code
Step 7  — Session created via SSR cookies
Step 8  — Redirect to /dashboard ✅

### Password Reset Flow
Step 1  — User clicks forgot password
Step 2  — Enter email → POST /api/auth/reset-password
Step 3  — Reset link sent via SMTP (expires 1 hour)
Step 4  — User clicks link → /auth/reset-password/confirm
Step 5  — Enter new password → validated with Zod
Step 6  — Redirect to /login ✅

### Password Rules
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number
- At least 1 special character
- No OAuth providers allowed

### Auth Rules
- Email must be verified before first login
- 2FA is mandatory for all users
- Sessions via Supabase SSR cookies only
- Password reset tokens expire in 1 hour
- Backup codes shown only once at 2FA setup

---

## 6. DATABASE — ALL 22 ENTITIES

### Every Table Must Have
```sql
id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
created_at  TIMESTAMPTZ DEFAULT NOW(),
updated_at  TIMESTAMPTZ DEFAULT NOW()
```

### Complete Entity List
```
1.  users
2.  businesses
3.  accounts
4.  transactions
5.  transfers
6.  teams
7.  permissions
8.  cards
9.  recipients
10. bills
11. categories
12. rules
13. notifications
14. statements
15. documents
16. integrations
17. audit_logs
18. compliance_records
19. kyc_documents
20. merchants
21. subscriptions
22. goals
```

### Monetary Values — Critical Rule
- ALWAYS store as INTEGER (cents)
- NEVER use FLOAT or DECIMAL for money
- Display → divide by 100
```typescript
export const formatCurrency = (cents: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(cents / 100)
}
```

### RLS Policy Pattern (Every Table)
```sql
-- Enable RLS on every table — no exceptions
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;

-- Users see only their business data
CREATE POLICY "Users view own business data"
ON table_name FOR SELECT
USING (business_id = (
  SELECT business_id FROM users
  WHERE id = auth.uid()
));

-- Users insert only to their business
CREATE POLICY "Users insert own business data"
ON table_name FOR INSERT
WITH CHECK (business_id = (
  SELECT business_id FROM users
  WHERE id = auth.uid()
));

-- Users update only their business data
CREATE POLICY "Users update own business data"
ON table_name FOR UPDATE
USING (business_id = (
  SELECT business_id FROM users
  WHERE id = auth.uid()
));
```

### Audit Log Pattern (Every Financial Operation)
```typescript
await supabase.from('audit_logs').insert({
  user_id     : session.user.id,
  business_id : business.id,
  action      : 'TRANSFER_INITIATED',
  entity_type : 'transfers',
  entity_id   : transfer.id,
  metadata    : { amount, from_account, to_account },
  ip_address  : request.headers.get('x-forwarded-for')
})
```

### Migration File Naming
```
20240001_create_users.sql
20240002_create_businesses.sql
... and so on up to ...
20240023_create_rls_policies.sql
```

---

## 7. SUPABASE CLIENT PATTERNS

### Server Component / API Route (Use Always)
```typescript
// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { Database } from '@/types/database'

export const createClient = () => {
  const cookieStore = cookies()
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name) {
          return cookieStore.get(name)?.value
        },
        set(name, value, options) {
          cookieStore.set(name, value, options)
        },
        remove(name, options) {
          cookieStore.set(name, '', options)
        }
      }
    }
  )
}
```

### Browser Client (Only for Auth State Listening)
```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/types/database'

export const createClient = () =>
  createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
```

---

## 8. API ROUTE PATTERNS

### Standard Response Format (Always Use)
```typescript
type APIResponse<T> = {
  success : boolean
  data    : T | null
  error   : string | null
  meta?   : {
    page?  : number
    total? : number
    limit? : number
  }
}
```

### Standard GET Route
```typescript
import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json(
        { success: false, data: null, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { data, error } = await supabase
      .from('table_name')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json({
      success: true,
      data,
      error: null
    })

  } catch (error) {
    return NextResponse.json(
      { success: false, data: null, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

### Standard POST Route
```typescript
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json(
        { success: false, data: null, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validated = Schema.parse(body)

    const { data, error } = await supabase
      .from('table_name')
      .insert(validated)
      .select()
      .single()

    if (error) throw error

    // Write audit log for financial operations
    await supabase.from('audit_logs').insert({
      user_id     : session.user.id,
      action      : 'ACTION_NAME',
      entity_type : 'table_name',
      entity_id   : data.id,
      metadata    : validated
    })

    return NextResponse.json(
      { success: true, data, error: null },
      { status: 201 }
    )

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, data: null, error: error.errors },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { success: false, data: null, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

### HTTP Status Codes (Always Follow)
```
200 — OK (GET success)
201 — Created (POST success)
400 — Bad request (validation error)
401 — Unauthorized (no session)
403 — Forbidden (wrong role/permission)
404 — Not found
500 — Internal server error
```

### Zod Validation Schemas
```typescript
// lib/validations/auth.ts
import { z } from 'zod'

export const RegisterSchema = z.object({
  first_name : z.string().min(1).max(50),
  last_name  : z.string().min(1).max(50),
  email      : z.string().email(),
  password   : z.string()
               .min(8)
               .regex(/[A-Z]/, 'Must have uppercase')
               .regex(/[0-9]/, 'Must have number')
               .regex(/[^a-zA-Z0-9]/, 'Must have special char'),
  dob        : z.string(),
  phone      : z.string().min(10),
  agreed_terms: z.boolean().refine(val => val === true, {
    message: 'Must agree to terms'
  })
})

export const LoginSchema = z.object({
  email    : z.string().email(),
  password : z.string().min(1)
})

export const AccountSchema = z.object({
  name        : z.string().min(1).max(100),
  type        : z.enum(['checking', 'savings']),
  business_id : z.string().uuid(),
  currency    : z.string().default('USD')
})

export const TransferSchema = z.object({
  from_account_id : z.string().uuid(),
  to_account_id   : z.string().uuid(),
  amount          : z.number()
                   .int()
                   .min(1)
                   .max(5000000), // max $50,000 in cents
  note            : z.string().max(255).optional()
})
```

---

## 9. COMPONENT PATTERNS

### Server Component (Default — Always Start Here)
```typescript
import { createClient } from '@/lib/supabase/server'

export default async function Page() {
  const supabase = createClient()
  const { data } = await supabase
    .from('table_name')
    .select('*')

  return (
    <div className="p-6">
      {/* render data */}
    </div>
  )
}
```

### Client Component (Only for Interactivity)
```typescript
'use client'
import { useState } from 'react'

export default function InteractiveComponent() {
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setLoading(true)
    // Always call API route — never Supabase directly
    const res = await fetch('/api/route', {
      method: 'POST',
      body: JSON.stringify(data)
    })
    const result = await res.json()
    setLoading(false)
  }
}
```

### Every Page Must Have These 3 Files
```
page.tsx      — main page server component
loading.tsx   — skeleton loading state
error.tsx     — error boundary
```

### Loading Skeleton Pattern
```typescript
// loading.tsx
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4 p-6">
      <div className="h-8 bg-gray-200 rounded w-1/4" />
      <div className="h-32 bg-gray-200 rounded" />
      <div className="h-32 bg-gray-200 rounded" />
    </div>
  )
}
```

### Error Boundary Pattern
```typescript
// error.tsx
'use client'
export default function Error({
  error,
  reset
}: {
  error: Error
  reset: () => void
}) {
  return (
    <div className="p-6 text-center">
      <p className="text-red-600 mb-4">{error.message}</p>
      <button
        onClick={reset}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        Try again
      </button>
    </div>
  )
}
```

---

## 10. MIDDLEWARE PATTERN
```typescript
// middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers }
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name) {
          return request.cookies.get(name)?.value
        },
        set(name, value, options) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({
            request: { headers: request.headers }
          })
          response.cookies.set({ name, value, ...options })
        },
        remove(name, options) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({
            request: { headers: request.headers }
          })
          response.cookies.set({ name, value: '', ...options })
        }
      }
    }
  )

  const { data: { session } } = await supabase.auth.getSession()

  // Protect all dashboard routes
  if (!session &&
    request.nextUrl.pathname.startsWith('/dashboard')) {
    return NextResponse.redirect(
      new URL('/login', request.url)
    )
  }

  // Redirect logged in users away from auth pages
  if (session &&
    (request.nextUrl.pathname.startsWith('/login') ||
     request.nextUrl.pathname.startsWith('/signup'))) {
    return NextResponse.redirect(
      new URL('/dashboard', request.url)
    )
  }

  return response
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/login',
    '/signup',
    '/auth/:path*'
  ]
}
```

---

## 11. ENVIRONMENT VARIABLES
```bash
# .env.example — copy to .env.local, never commit .env.local

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# SMTP via Resend
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
SMTP_PASSWORD=
SMTP_FROM=noreply@yourdomain.com
```

---

## 12. FINANCIAL BUSINESS RULES
```
Max single transfer   : $50,000   (5,000,000 cents)
Daily transfer limit  : $100,000  (10,000,000 cents)
Min account balance   : $0        (no overdraft allowed)
Supported currencies  : USD only  (MVP)
ACH processing time   : 1-3 business days
Wire processing time  : Same day if submitted before 4PM EST
FDIC insured limit    : $250,000 per depositor
Transfer fee (ACH)    : $0 (free)
Transfer fee (Wire)   : $10 flat (1000 cents)
```

---

## 13. SECURITY RULES
```
- No OAuth — email/password + TOTP 2FA only
- Email must be verified before login is allowed
- 2FA is mandatory — cannot skip after registration
- Never log PII (email, SSN, DOB) in plain text
- Mask account numbers → show last 4 digits only
- All transfers require session check + audit log entry
- Webhook endpoints must verify provider signature
- API keys stored in Supabase Vault only
- Password reset tokens expire in 1 hour
- Backup codes shown only once at 2FA setup
- Re-authenticate user for sensitive operations
- Rate limit auth endpoints (5 attempts per 15 minutes)
```

---

## 14. DATABASE ACCESS RULES — STRICTLY ENFORCED

### The 3-Layer Architecture
```
┌──────────────────────────────────┐
│  LAYER 1 — Client Components     │
│  → ONLY call fetch('/api/...')   │
│  → NEVER touch Supabase directly │
└──────────────┬───────────────────┘
               ↓
┌──────────────────────────────────┐
│  LAYER 2 — API Routes            │
│  → Supabase SERVER client only   │
│  → Validate session              │
│  → Validate input with Zod       │
│  → Business logic here           │
│  → Write audit logs              │
│  → Handle all errors             │
└──────────────┬───────────────────┘
               ↓
┌──────────────────────────────────┐
│  LAYER 3 — Supabase Database     │
│  → RLS on every table            │
│  → Server client access only     │
│  → Never from browser            │
└──────────────────────────────────┘
```

### ✅ CORRECT — Client Component
```typescript
'use client'
// Always fetch from API route
const res = await fetch('/api/accounts')
const { data } = await res.json()
```

### ✅ CORRECT — Server Component
```typescript
// Server components can use Supabase directly
const supabase = createClient() // server client
const { data } = await supabase
  .from('accounts')
  .select('*')
```

### ✅ CORRECT — API Route
```typescript
const supabase = createClient() // server client only
const { data: { session } } = await supabase.auth.getSession()
if (!session) return unauthorized()
const { data } = await supabase.from('accounts').select('*')
```

### ❌ NEVER DO THIS
```typescript
'use client'
// WRONG — never access Supabase from client component
const supabase = createBrowserClient()
const { data } = await supabase
  .from('accounts')
  .select('*')
```

### Financial Operations — Extra Security Layer
```
Transfer / Payment / Card operations:
Client → API Route → Validate → Audit Log → Database
```

---

## 15. VERCEL DEPLOYMENT
```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "env": {
    "NEXT_PUBLIC_SUPABASE_URL": "@supabase-url",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY": "@supabase-anon-key",
    "NEXT_PUBLIC_APP_URL": "@app-url"
  }
}
```

---

## 16. CODEX PROMPT PATTERNS (Token Efficient)

### General Pattern
```
[AgentName]: [Task]. Follow SKILL.md section [N].
Reference [existing file path].
```

### Auth Task
```
AuthAgent: Build [page]. Follow SKILL.md section 5.
No OAuth. Email + password + TOTP 2FA only.
```

### Database Task
```
DatabaseAgent: Create migration for [table].
Follow SKILL.md section 6.
Include RLS policies.
```

### API Task
```
APIAgent: Create /api/[route]/route.ts with [methods].
Follow SKILL.md section 8.
Add audit log on write operations.
```

### UI Task
```
UIAgent: Build [page] at [path].
Fetch from /api/[route] — never Supabase directly.
Follow SKILL.md section 9.
Add loading.tsx and error.tsx.
```

### Financial Operation Task
```
APIAgent: Add [transfer/payment] to /api/[route].
Validate against business rules in SKILL.md section 12.
Check balance before processing.
Write to audit_logs.
Follow 3-layer rule in SKILL.md section 14.
```