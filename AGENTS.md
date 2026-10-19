# AGENTS.md

Guidance for AI coding agents working in this repository.

## Commands

```bash
# Install dependencies (Yarn 4 / Berry)
yarn install

# Run all apps in parallel (Turborepo)
yarn dev

# Run only the admin host (port 5173, full shell with sidebar)
yarn workspace @repo/admin-host dev

# Run only the property management module standalone (port 5174)
yarn workspace @repo/property-management dev

# Type-check entire monorepo
yarn typecheck

# Type-check a single package
yarn workspace @repo/property-management typecheck

# Build all packages/apps
yarn build
```

There is no test runner configured yet.

## Environment Setup

Copy `.env.example` to `.env` at the **repo root** (both apps share this one `envDir`):

```
VITE_BASE_URL=http://<backend-host>:<port>
```

The property management API client appends `/api/prty/v1` to this origin automatically. `VITE_PRTY_API_BASE_URL` and `VITE_APP_API_BASE_URL` are legacy fallbacks.

## Architecture Overview

This is a **Turborepo monorepo** (Yarn 4 workspaces) structured as a **micro-frontend** using path aliases instead of Module Federation. There is one host app, one feature module app, and shared packages.

### Package layout

```
apps/
  admin-host/          # Shell: sidebar, topbar, layout, routing — port 5173
  property-management/ # Feature module: property hierarchy — port 5174 standalone
packages/
  ui/                  # Shadcn-style components, Sonner toast, showToast
  hooks/               # useDebounce, usePagination, useUrlQueryParam, useToggle
  config/              # Vite envDir helper, shared public-env (prtyApiOrigin)
  types/               # Global TS types
  utils/               # Shared utilities
```

### How the module wires into the host

`apps/property-management/src/index.ts` is the **only public surface** — it exports `propertyManagementRoutes` (a React Router v6 `RouteObject`) and re-exports ERD types. The admin host splices this route object directly into its `createBrowserRouter` tree under `AdminLayout`.

`apps/admin-host/vite.config.ts` adds an alias `@property-management → ../property-management/src` so bundler resolution works for deep imports during development. The alias `@property-management/*` also exists inside the property-management app itself pointing to `./src/*`.

### Property management module internals (`apps/property-management/src/`)

**Data hierarchy:** Projects → Buildings → Floors → Units, plus Facilities (per project) and Geography (Countries / Cities).

**Layers (feature slice pattern):**

- `shared/services/prty-*.service.ts` — Axios calls against `/api/prty/v1`
- `shared/queries/prty-*.query.ts` — TanStack Query hooks wrapping the services
- `shared/types/prty-api.types.ts` — All DTO and request/response types mirroring the OpenAPI spec
- `features/{entity}/` — Forms (React Hook Form + Zod schemas), dialogs, feature-specific hooks
- `pages/` — Top-level route components (`ProjectListPage`, `ProjectDetailPage`, `BuildingDetailPage`, `FloorDetailPage`)
- `components/` — Module-wide UI (`DataTable`, `ServerPagedTable`, `FilterBar`, `StatCard`, `StatusBadge`, `AppDialog`, `AppDrawer`, etc.)

**QueryClient scope:** `PropertyModuleLayout` wraps all property routes in `PrtyQueryProvider` (QueryClient + Sonner Toaster), scoped only to `/properties`. No property queries leak into the broader admin shell.

**API client:** `shared/api/prty-client.ts` — an Axios instance at `${prtyApiOrigin}/api/prty/v1`. Intercepts `success: false` envelopes and rejects them as `AxiosError`. Call `setPrtyAuthToken(token)` to attach a Bearer header once auth is wired.

**Pagination:** Services that page use `PrtyPageRequest` (pageNumber, pageSize, sortBy, sortOrder, filter). The `toPrtyPageResult` helper in `shared/lib/prty-page.utils.ts` normalises the backend `meta` shape into `PrtyPageResult<T>`.

**Route IDs:** URL params like `:projectId` are strings; `parseRouteId` in `lib/parse-route-id.ts` converts them to numbers before passing to services.

### Admin host internals (`apps/admin-host/src/`)

- `app/router/index.tsx` — Single `createBrowserRouter`; all routes live here including the imported `propertyManagementRoutes`
- `components/shell/` — `AdminLayout`, `Sidebar`, `TopBar`, `PageHeader`, `UserMenu`
- `pages/` — `DashboardPage` and `PlaceholderPage` for unbuilt modules

### Shared packages

- **`@repo/ui`** — Provides Shadcn-based components. New UI primitives should be added here if they will be reused across modules.
- **`@repo/hooks`** — `usePagination` and `useUrlQueryParam` are used throughout property management for server-side paging state synced to the URL.
- **`@repo/config`** — Import `prtyApiOrigin` / `baseURL` from `@repo/config/public-env` (not directly from `import.meta.env`) so env reading is consistent.

### Adding a new module

1. Create `apps/<module-name>/` with its own `vite.config.ts` (port, alias, `envDir: monorepoRootEnvDir`).
2. Export a `RouteObject` from its `src/index.ts`.
3. Add `"@repo/<module-name>": "workspace:*"` to admin-host's `package.json`.
4. Splice the route object into `apps/admin-host/src/app/router/index.tsx`.
5. Add a sidebar link in `apps/admin-host/src/components/shell/Sidebar.tsx`.
6. Add a Vite alias in `apps/admin-host/vite.config.ts` for the module's deep imports.

## Billing & Invoice / Tax Invoice Domain Mapping Rules

### CRITICAL Terminology & Architecture Mapping
Always follow this exact mapping across the codebase, UI, and backend:

1. **Frontend "Invoice"**:
   - **Database Table**: `invc_tax_invoice`
   - **Backend Entity / Service**: `TaxInvoice` / `lily-tax-invoice-api`
   - **Document Preview Header**: Displays **`INVOICE NO:`**
   - **Form Files**: `InvoiceFormPage.tsx` and `invoice-form.*` (e.g. `invoice-form.schema.ts`, `invoice-form.defaults.ts`, `invoice-form.steps.ts`, `invoice-form.validation-feedback.ts`) dedicated to creating and editing Invoices.
   - **UI Labels**: Field label is `"Invoice number"`.

2. **Frontend "Tax Invoice" (or Receipt)**:
   - **Database Table**: `invc_receipt` (and `invc_receipt_detail`)
   - **Backend Entity / Service**: `Receipt` / `lily-receipt-api`
   - **Document Preview Header**: Displays **`TAX INVOICE NO:`**
   - **Form Files**: `TaxInvoiceFormPage.tsx` and `tax-invoice-form.*` dedicated to creating and editing Tax Invoices / frozen receipt snapshots.
   - **UI Labels**: Field label is `"Tax invoice number"`.

### Key Guidelines
- Do NOT conflate Invoice and Tax Invoice forms or validation rules.
- On an Invoice document preview, the number must always be labeled `INVOICE NO:`.
- On a Tax Invoice document preview (generated receipt), the number must always be labeled `TAX INVOICE NO:`.
- Maintain separate form pages and validation schemas so each can have distinct mandatory and optional fields.

