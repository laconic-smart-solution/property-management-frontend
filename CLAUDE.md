# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies (Yarn 4 / Berry — always run at repo root)
yarn install

# Run every app in parallel (Turborepo)
yarn dev

# Run a single app/package (see apps/*/vite.config.ts for ports)
yarn workspace @repo/admin-host dev        # port 7006 — admin shell
yarn workspace @repo/customer-app dev      # port 7007 — tenant/customer portal
yarn workspace @repo/property-management dev  # port 5174 — standalone module dev

# Type-check (no separate lint script or test runner is configured)
yarn typecheck                              # whole monorepo
yarn workspace @repo/<name> typecheck       # single package/app

# Build (each feature module's "build" is just `tsc --noEmit`; only
# admin-host and customer-app run a real `vite build` since they are the
# only two apps actually deployed)
yarn build
```

There is no test runner or linter configured in this repo — verification is via `typecheck` (and `build` for the two host apps).

## Environment setup

Copy `.env.example` to `.env` at the **repo root** — every app's `envDir` points here via `@repo/config/monorepo-root.mjs`, so there is one shared `.env` for the whole monorepo, not one per app. Restart the dev server after changes.

Key vars (see `.env.example` for the full annotated list):
- `VITE_BASE_URL` — shared origin, no trailing slash, no path suffix. Per-domain API clients append their own path (e.g. property management appends `/api/prty/v1`).
- `VITE_FILE_API_ORIGIN`, `VITE_DOCU_API_ORIGIN`, `VITE_LILY_API_ORIGIN`, `VITE_AUTH_API_URL`, `VITE_BOOKINGS_API_ORIGIN` — optional per-service origin overrides; all fall back to `VITE_BASE_URL` when unset.
- `VITE_ADMIN_APP_URL` / `VITE_CUSTOMER_APP_URL` / `VITE_TRUSTED_RETURN_ORIGINS` — used by the shared Auth UI for post-login redirects and cross-app (`?returnUrl=`) handoffs between admin-host and customer-app.
- `VITE_AUTH_MODE=demo|api` — demo mode needs no backend for auth.

All Vite env reads should go through `@repo/config/public-env` (e.g. `import { baseURL } from "@repo/config/public-env"`) rather than `import.meta.env` directly, so origin resolution/fallback stays consistent.

## Architecture overview

**Turborepo monorepo (Yarn 4 workspaces)** built as a micro-frontend using plain path aliases instead of Module Federation — every "module" is a TypeScript workspace package that a host app imports directly and bundles into itself.

```
apps/
  admin-host/       # Host 1: internal/staff shell — sidebar, topbar, module routing — port 7006
  customer-app/      # Host 2: tenant-facing portal — its own shell/routes — port 7007
  property-management/, booking-reservation/, tenant-management/, contract-agreement/,
  rental-service/, maintenance-service/, communication-notification/, analytics-reporting/,
  role-and-permission/, service-offer/    # Feature modules — no standalone deploy, mounted into hosts
packages/
  ui/                 # Shadcn-style components, Sonner toast
  hooks/               # useDebounce, usePagination, useUrlQueryParam, useToggle
  config/              # Vite envDir helper + @repo/config/public-env (per-service API origins)
  types/, utils/       # Shared types / utilities
  auth-shared/         # Cookie/session helpers, org-header plumbing (framework-agnostic)
  auth-ui/             # Shared login/signup/OTP screens + routes, mounted into both hosts
  admin-access/        # PermissionAuthorizationProvider, usePermissionAuthorization, RequirePermission
  contract/, rental-contract/, document-manager/, lease-pdf/, note-manager/  # Domain-specific shared logic used by 2+ modules
```

Only `admin-host` and `customer-app` are real deployments (see `ecosystem.config.cjs`, served via `serve -s dist` under pm2). Every other app under `apps/` is a library-shaped workspace (`main`/`types` → `./src/index.ts`, `build` script is just `tsc --noEmit`) whose only public surface is the `RouteObject`(s) it exports from `src/index.ts`.

### Two hosts, two different wiring strategies

**`admin-host`** uses a permission-gated module registry (`apps/admin-host/src/modules/`):
- `module-ids.ts` — the canonical `ModuleId` enum and `ALL_GATED_MODULE_IDS` list. Backend module-authorization responses are expected to return these same string IDs.
- `module-registry.tsx` — `MODULE_NAV_ITEMS` (sidebar entries) and `createAdminRouteObjects(allowed)`, which conditionally splices each feature module's exported route object into the tree based on which `ModuleId`s are allowed.
- `ModuleAuthorizationContext.tsx` / `fetch-allowed-modules.ts` — fetches/holds the allowed-module set; `apps/admin-host/src/app/router/index.tsx` rebuilds the router when it changes (falls back to `ALL_KNOWN_MODULES_FOR_ROUTING` while loading, so a deep link on reload doesn't get redirected to `/` before auth resolves).
- `sidebar-nav-structure.ts` — groups `MODULE_NAV_ITEMS` for the actual sidebar UI, filtered the same way.

**To add a new gated module to admin-host:**
1. Create `apps/<module-name>/` as a library workspace (own `vite.config.ts` for standalone dev, `envDir: monorepoRootEnvDir`, `main`/`types` → `./src/index.ts`).
2. Export a `RouteObject` (or array) from its `src/index.ts`.
3. Add `"@repo/<module-name>": "workspace:*"` to `admin-host`'s `package.json`.
4. Add the ID to `ModuleId` + `ALL_GATED_MODULE_IDS` in `module-ids.ts`.
5. Add a `MODULE_NAV_ITEMS` entry and splice the route in `createAdminRouteObjects` in `module-registry.tsx`.
6. Add a Vite alias in `admin-host/vite.config.ts` for deep imports during dev (`@<module-name> → ../<module-name>/src`).

**`customer-app`** is a simpler, single-shell host (`src/App.tsx` + `src/routes.tsx`) — it is not permission-gated by module the way admin-host is; it imports feature modules (e.g. `@repo/property-management`, `@repo/booking-reservation`) directly into its own route tree.

### Permission gating within modules

Route-level access to whole admin-host modules is controlled by `ModuleId` (above). Fine-grained *action* permissions (buttons, per-row actions) inside a module use `@repo/admin-access`:
- `usePermissionAuthorization()` → `{ hasPermission, hasSomePermission, isLoading }`
- `<RequirePermission code={...}>` — conditionally renders children
Permission codes are module-local constants (e.g. `PRTY_PERM.buildingUpdate` in property-management). `BUTTON_MODULE_PERMISSIONS.md` is an auto-generated inventory (`node scripts/scan-buttons.mjs`) of buttons per module mapped to a suggested permission label — regenerate it rather than hand-editing after adding new gated buttons.

### Vite alias pattern — avoid duplicate React context instances

Because feature modules are separate workspace packages bundled by each host, importing a shared context/provider package (`@repo/admin-access`, `@repo/auth-ui`, `@repo/auth-shared`) through two different resolution paths can create two separate module instances and break `useContext`. `admin-host/vite.config.ts` forces these to resolve to one path via `resolve.alias` + `resolve.dedupe` alongside `react`/`react-dom`. Follow this pattern (alias + dedupe together) if a new shared provider package shows the same symptom (context reads as `undefined`/default outside its provider despite being wrapped).

### Feature module internals (representative: `apps/property-management/src/`)

Feature-slice layering used across most modules:
- `shared/services/*.service.ts` — Axios calls against the module's API base
- `shared/queries/*.query.ts` — TanStack Query hooks wrapping the services
- `shared/types/*-api.types.ts` — DTO / request / response types mirroring the OpenAPI spec (see the root `*-api-docs.json` files)
- `features/{entity}/` — forms (React Hook Form + Zod), dialogs, feature-specific hooks
- `pages/` — top-level route components
- `components/` — module-wide UI (`DataTable`, `ServerPagedTable`, `FilterBar`, `StatCard`, `AppDialog`, `AppDrawer`, etc.)
- `lib/parse-route-id.ts`-style helpers — route params arrive as strings; convert to numbers before calling services.

Each module scopes its own `QueryClient`/toast provider to its route subtree (e.g. `PrtyQueryProvider`) so query caches don't leak across modules mounted in the same host.

**API clients:** each domain has its own Axios instance (e.g. `shared/api/prty-client.ts` at `${baseURL}/api/prty/v1`) that intercepts `success: false` response envelopes and rejects them as `AxiosError`, and exposes a `set*AuthToken(token)` function to attach the Bearer header once auth is wired. New modules calling a different backend service should follow this same per-domain-client pattern rather than sharing one global Axios instance.

**Pagination:** server-paged list services take a `{ pageNumber, pageSize, sortBy, sortOrder, filter }` request shape; a `toPage*Result`-style helper normalizes the backend `meta` envelope into a typed page result. `usePagination`/`useUrlQueryParam` from `@repo/hooks` sync this paging state to the URL.
