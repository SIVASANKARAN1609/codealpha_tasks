# Mini SocialHub

A full-stack social media platform for college students to share posts, follow friends, like and comment on content.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/mini-socialhub run dev` — run the frontend (port 19514)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TailwindCSS, shadcn/ui, TanStack Query, Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (bcryptjs for password hashing, jsonwebtoken for tokens)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/db/src/schema/users.ts` — Users + Follows tables
- `lib/db/src/schema/posts.ts` — Posts + Likes + Comments tables
- `artifacts/api-server/src/routes/` — Express route handlers (auth, users, posts, feed)
- `artifacts/api-server/src/middlewares/auth.ts` — JWT middleware
- `artifacts/mini-socialhub/src/` — React frontend
- `artifacts/mini-socialhub/src/lib/auth.ts` — Auth token helpers (localStorage)

## Architecture decisions

- JWT stored in localStorage; injected into all API calls via `setAuthTokenGetter` from `@workspace/api-client-react`
- OpenAPI-first: all routes derive from `lib/api-spec/openapi.yaml` via Orval codegen
- Single API server handles all routes under `/api`; frontend served separately at `/`
- Drizzle ORM for type-safe DB access; schema changes pushed with `pnpm --filter @workspace/db run push`
- PostgreSQL instead of MongoDB (same features, better Replit integration)

## Product

- User registration and login (JWT auth, bcrypt password hashing)
- Home feed showing all posts with like/comment/delete
- Create posts with optional image URLs
- User profiles with follow/unfollow, followers/following modals
- Trending posts (most liked)
- User search by username
- Feed stats (total posts, users, likes, comments)

## Sample accounts (all password: password123)

- alex@college.edu / password123
- sam@college.edu / password123
- maya@college.edu / password123

## Gotchas

- After schema changes, run `pnpm run typecheck:libs` before typechecking the api-server
- `SESSION_SECRET` env var is used as JWT secret
- The `getSearchUsersQueryKey` hook name doesn't follow the `getGet*` pattern like others
