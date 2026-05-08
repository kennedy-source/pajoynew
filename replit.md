# PAJOY Smart Business System

Full-stack business management app for PAJOY Apparel & Branding (Nairobi, Kenya). Covers POS, inventory, embroidery/printing jobs, quotations, invoices, reports, audit logs, AI document reader, and JWT-based authentication with RBAC.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at /api)
- `pnpm --filter @workspace/pajoy run dev` — run the frontend (port from $PORT env var)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, wouter, React Query, Recharts
- API: Express 5, JWT auth (stored in localStorage as `pajoy_token`)
- DB: PostgreSQL + Drizzle ORM (17 tables)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/pajoy/src/pages/` — all 30 frontend pages
- `artifacts/pajoy/src/components/layout.tsx` — sidebar navigation layout
- `artifacts/pajoy/src/App.tsx` — wouter routes for all pages
- `artifacts/api-server/src/routes/` — 21 route files (all registered in `routes/index.ts`)
- `artifacts/api-server/src/app.ts` — Express app with helmet + rate-limiting
- `lib/db/src/schema.ts` — Drizzle ORM schema (source of truth)
- `lib/api-spec/` — OpenAPI spec (source of truth for API contracts)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → React Query hooks + Zod schemas
- JWT stored in localStorage; injected by `custom-fetch.ts` via `setAuthTokenGetter`
- All money formatted as `KSh ${n.toLocaleString()}`
- Rate limiting (express-rate-limit) and security headers (helmet) on all API routes
- Wouter used instead of React Router for lightweight client-side routing

## Product

- **POS** — quick sales terminal with cart and payment recording
- **Inventory** — products with categories, stock levels, low-stock alerts
- **Embroidery & Printing jobs** — job tracking with status workflow
- **Production orders** — unified production management
- **Quotations & Invoices** — full document workflow
- **Customers & Suppliers** — contact management
- **Expenses** — expense tracking by category
- **Reports** — sales, inventory, expenses with charts
- **Audit logs** — system-wide activity trail
- **AI Reader** — OCR document scanner (mocked)
- **Settings** — company profile, user management

## User preferences

- Company: PAJOY Apparel & Branding, Phone: 0724941099, Nairobi Kenya
- Sky-blue (#2196F3) brand color throughout

## Gotchas

- Orval generates hooks that take params **directly** (not wrapped in `{ params }`): e.g. `useListProducts(params)` not `useListProducts({ params })`
- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `lib/api-spec/openapi.yaml`
- Always run `pnpm --filter @workspace/db run push` after changing `lib/db/src/schema.ts`

## Seeded credentials (dev)

- **Admin:** admin@pajoy.co.ke / pajoy2024!

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
