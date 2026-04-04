# Property Management (`@repo/property-management`)

This package is the **property portfolio module** for the Laconic admin platform. It manages the hierarchy **projects → buildings → floors → units**, plus **facilities** on a project and **geography** (countries / cities) used when creating or filtering projects.

It is built as a **publishable workspace library** that the **admin host** mounts under its router, and it can also run **standalone** for focused local development.

---

## What it does

- **Projects**: List with server-side pagination, filters (name, status, city), create / edit / delete, detail view with KPIs, buildings table, and facilities.
- **Buildings**: CRUD per project; detail with stats and paged floors.
- **Floors**: CRUD per building; detail with units.
- **Units**: CRUD and status updates on a floor.
- **Facilities**: Attached to a project (e.g. gym), with create / delete from project detail.
- **Cities & countries**: City create and delete (and list for filters) via shared geo services; country mutations exist in the query layer for API parity.

Data flows through **TanStack Query** hooks in `shared/queries/*`, which call **Axios** services in `shared/services/*` against the backend under `/api/prty/v1`. Forms use **React Hook Form** + **Zod** and shared UI from **`@repo/ui`**. Success and failure feedback uses **`showToast`** / **`Toaster`** from `@repo/ui`, scoped inside `PrtyQueryProvider`.

---

## How the repo is structured

```
apps/property-management/
├── index.html              # Standalone dev entry (loads dev-main.tsx)
├── package.json            # @repo/property-management
├── vite.config.ts          # Alias @property-management → ./src, port 5174
└── src/
    ├── index.ts            # Public API: propertyManagementRoutes + ERD types
    ├── dev-main.tsx        # Standalone router: redirect / → /properties + module routes
    ├── routes.tsx          # Route tree exported as propertyManagementRoutes
    ├── layouts/
    │   ├── PropertyModuleLayout.tsx   # PrtyQueryProvider + Outlet
    │   └── PassthroughLayout.tsx      # Outlet only (nested path segments)
    ├── pages/              # Top-level screens (list + detail pages)
    ├── components/         # Shared UI: tables, dialogs shell, filters, etc.
    ├── features/           # Domain slices: forms, dialogs, schemas, hooks
    │   ├── buildings/
    │   ├── cities/
    │   ├── floors/
    │   ├── projects/
    │   └── units/
    ├── shared/
    │   ├── api/            # prty axios client, error helpers
    │   ├── providers/      # PrtyQueryProvider (QueryClient + toasts)
    │   ├── queries/        # React Query hooks + query keys
    │   ├── services/       # HTTP calls per resource
    │   ├── types/          # API DTO / request types
    │   └── lib/            # Shared helpers (e.g. pagination utils)
    ├── lib/                # App-level helpers (cn, route id parsing, API error text)
    ├── types/erd.ts        # Re-exported from package entry for consumers
    └── mock/               # Dev fixtures (if used locally)
```

Path alias **`@property-management/*`** resolves to `src/*` (configured in this app’s Vite config and mirrored in the admin host for consistency).

---

## URL map (when mounted on the host)

The module’s root path is **`/properties`** (see `routes.tsx`).

| URL | Screen |
|-----|--------|
| `/properties` | Project list |
| `/properties/:projectId` | Project detail |
| `/properties/:projectId/buildings/:buildingId` | Building detail |
| `/properties/:projectId/buildings/:buildingId/floors/:floorId` | Floor detail |

---

## How it wires to the admin host

### 1. Workspace dependency

`apps/admin-host/package.json` depends on:

```json
"@repo/property-management": "workspace:*"
```

The host does **not** duplicate the module’s pages; it imports the **route object** the package exports.

### 2. Public exports (`src/index.ts`)

The package entry re-exports:

- **`propertyManagementRoutes`** — a `RouteObject` from React Router v6, ready to splice into the host’s `createBrowserRouter` tree.
- **Types** from `types/erd` for any host-side typing needs.

Keep this surface small so the host stays a thin shell.

### 3. Router integration

In `apps/admin-host/src/app/router/index.tsx`, the host builds one router and includes the module alongside other top-level sections:

```tsx
import { propertyManagementRoutes } from "@repo/property-management";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AdminLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      // …other sections…
      propertyManagementRoutes,
    ],
  },
  // …
]);
```

So **`AdminLayout`** (sidebar, top bar) wraps **`/properties`** and everything under it.

### 4. Navigation

`apps/admin-host/src/components/shell/Sidebar.tsx` links to **`/properties`** as “Property Management”. No extra wiring is required beyond the shared router.

### 5. Vite alias in the host

`apps/admin-host/vite.config.ts` maps:

```ts
"@property-management": path.resolve(__dirname, "../property-management/src")
```

That lets the bundler resolve **deep imports** inside the package (and keeps HMR reasonable during development). The **supported** consumption pattern for the host app code remains: import **`propertyManagementRoutes`** (and types) from **`@repo/property-management`**.

### 6. Runtime concerns (single React tree)

The host and the package share **one** React and **one** Router context. `PropertyModuleLayout` mounts **`PrtyQueryProvider`** only under `/properties`, so TanStack Query and Sonner toasts for property API calls are **scoped to that subtree**, not the entire admin shell.

---

## API and environment

- **Client**: `shared/api/prty-client.ts` — Axios instance with base URL  
  **`${prtyApiOrigin}/api/prty/v1`**, where `prtyApiOrigin` comes from **`@repo/config/public-env`**.
- **Origins** are read from Vite env (repo root `envDir`):  
  **`VITE_BASE_URL`**, or **`VITE_PRTY_API_BASE_URL`**, or **`VITE_APP_API_BASE_URL`** — **origin only** (no trailing slash, no `/api/...` suffix).
- **`setPrtyAuthToken`** is available on the client for when the host wires global auth (Bearer header).

---

## Scripts

| Command | Purpose |
|---------|---------|
| `yarn workspace @repo/property-management dev` | Standalone Vite app on **port 5174** (`dev-main.tsx`, `/` → `/properties`). |
| `yarn workspace @repo/property-management typecheck` | `tsc --noEmit`. |
| `yarn workspace @repo/admin-host dev` | Full admin shell on **port 5173** with property routes under `/properties`. |

Use the **admin host** when you need the real shell, auth layout, and cross-module navigation; use **property-management dev** when you only need the property UI and API.

---

## Related packages

| Package | Role |
|---------|------|
| `@repo/ui` | Shadcn-style components, forms, Sonner wrapper, `showToast`. |
| `@repo/hooks` | `usePagination`, `useUrlQueryParam`, `useDebounce`, etc. |
| `@repo/config` | Monorepo Vite `envDir` helper and `public-env` for API origin. |

---

## Summary

**`@repo/property-management`** implements the property admin experience and exposes **`propertyManagementRoutes`** for the host. The **admin host** adds that route object as a child of `AdminLayout`, points the sidebar to `/properties`, and aliases `@property-management` in Vite for development. The module brings its own **QueryClient** and **toasts** only inside **`PropertyModuleLayout`**, keeping the rest of the shell independent.
