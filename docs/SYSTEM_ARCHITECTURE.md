# StudySync — System Architecture

## 1. High-Level Architecture

StudySync follows a **three-tier MERN architecture** packaged as a single repository. In local development, Vite runs on port `5173` and proxies `/api/*` requests to Express on port `5000`. In production, Express serves the pre-built React SPA (`client/dist`) alongside `/api/*` routes on a **single origin**, eliminating cross-site cookie issues and simplifying deployment.

```mermaid
flowchart LR
  subgraph Client["Frontend (React 18 + Vite)"]
    UI["Pages & Components\n(Tailwind CSS + Recharts)"]
    CTX["Context API\n(Auth, Theme, Toast, Timer)"]
    AX["Axios Client\n(Credentials + X-CSRF-Token)"]
  end

  subgraph Server["Backend (Node.js + Express 4)"]
    MW["Middleware Stack\n(Helmet, CORS, Rate Limit,\nSanitize, Auth, CSRF, Zod)"]
    CTRL["Controllers & Services\n(MVC Separation)"]
    ALG["Smart Scheduler\n(Binary Max-Heap + Greedy)"]
  end

  subgraph DB["Database (MongoDB)"]
    COL["10 Mongoose Collections\n+ Aggregation Pipelines"]
  end

  UI --> CTX --> AX
  AX -- "HTTPS / REST JSON\nHTTP-only JWT Cookie" --> MW
  MW --> CTRL
  CTRL --> ALG
  CTRL -- "Mongoose ODM" --> COL
```

## 2. Backend Request Lifecycle

1. **Security headers & parsing:** `helmet`, `cors` allowlist, `express.json({ limit: '1mb' })`, `cookie-parser`.
2. **NoSQL operator sanitization:** `sanitizeRequest` recursively strips `$`-prefixed and `.`-containing keys from `body`, `query`, and `params`.
3. **Rate limiting:** Global limiter (`400 req / 15 min` on `/api`) and stricter auth limiter (`30 req / 15 min` on login/register).
4. **Authentication (`requireAuth`):** Reads JWT from the HTTP-only `studysync_token` cookie (or optional Bearer token), verifies signature, loads `User`.
5. **Origin & CSRF protection (`verifyOrigin`, `verifyCsrf`):** Validates `Origin` against allowed hosts and compares `studysync_csrf` cookie with `X-CSRF-Token` header using `crypto.timingSafeEqual`.
6. **Input validation (`validateBody` / `validateParams`):** Parses request payloads via strict Zod schemas so unexpected fields are stripped.
7. **Controller & Service execution:** Scopes every MongoDB query by `userId: req.user._id` and verifies ownership of referenced IDs (`subjectId`, `topicId`, `taskId`).
8. **Centralized error handler:** Converts Mongoose duplicate key (`11000`), `CastError`, `ValidationError`, and JWT errors into safe, consistent JSON responses without leaking production stack traces.

## 3. Frontend Architecture

- **Routing (`App.jsx`):** Uses React Router v6 with `GuestRoute` (redirects authenticated users away from `/login` and `/register`) and `ProtectedRoute` (redirects guests to `/login` preserving return location).
- **State management:** Context API (`ThemeContext`, `ToastContext`, `AuthContext`, `TimerContext`) keeps global state lightweight and readable without unnecessary Redux boilerplate.
- **Persistence:** Theme and active Pomodoro timer state (`endTimestamp`, `startedAt`, `clientSessionId`) persist in `localStorage` for instant refresh recovery; all academic data lives in MongoDB.
- **Error resilience:** Root `ErrorBoundary` catches unexpected rendering exceptions, and `*` fallback renders a custom `NotFoundPage`.

## 4. Folder Structure & Separation of Concerns

```text
StudySync/
├── client/src/
│   ├── components/ui/      # Reusable primitives (Modal, ConfirmDialog, Badge, Skeleton, EmptyState)
│   ├── context/            # Global React contexts
│   ├── layouts/            # AppLayout (sidebar + header + reminders) & AuthLayout
│   ├── pages/              # Route-level feature views (12 pages)
│   ├── routes/             # ProtectedRoute & GuestRoute guards
│   ├── services/           # Axios instance + typed domain API wrappers
│   ├── utils/              # Date, duration, error, and color helpers
│   └── test/               # Vitest + React Testing Library specs
└── server/
    ├── algorithms/         # Pure JS DSA (PriorityQueue Max-Heap + scheduler)
    ├── config/             # Environment validation & MongoDB connector
    ├── controllers/        # Thin HTTP request handlers
    ├── middleware/         # Auth, CSRF, Zod validation, sanitization, rate limit, errors
    ├── models/             # 10 Mongoose schemas & indexes
    ├── routes/             # RESTful Express routers
    ├── scripts/            # Standalone demo seed script
    ├── services/           # Aggregation pipelines (dashboard & analytics)
    ├── utils/              # ApiError, asyncHandler, jwt, ownership, dates, csv
    ├── validators/         # Zod schemas per resource
    └── tests/              # Vitest + Supertest integration & unit tests
```
