# eFACT Backend

REST API for the eFACT administration platform. Built with Express 5, TypeScript, MongoDB/Mongoose, Zod, JWT, Argon2, Vitest and Supertest.

All endpoints are prefixed with `/api/v1`.

## Requirements

- Node.js 20+
- npm
- MongoDB Community Server (or any reachable MongoDB deployment)

## Setup

There is no `.env.example` in this repository, so create `.env` yourself:

```bash
npm install
```

```dotenv
NODE_ENV=development
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/efact_db
JWT_ACCESS_SECRET=replace_with_at_least_32_random_characters
JWT_ACCESS_TTL=15m
JWT_EXPRIRE_IN=1h
FRONTEND_ORIGIN=http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_password_of_at_least_12_characters
CODE_SECRET_HASH=replace_with_a_separate_random_secret
```

| Variable | Required | Used for |
| --- | --- | --- |
| `NODE_ENV` | no (default `development`) | Error logging; `production` suppresses console errors |
| `PORT` | no (default `4000`) | HTTP listen port |
| `MONGODB_URI` | no (default local `efact_db`) | Database connection |
| `JWT_ACCESS_SECRET` | **yes**, min 32 chars | Signing and verifying admin JWTs |
| `JWT_ACCESS_TTL` | no (default `15m`) | Helper TTL in `src/utils/jwt.ts` |
| `JWT_EXPRIRE_IN` | no (default `1h`) | Actual TTL used by `POST /api/v1/admin/login` |
| `FRONTEND_ORIGIN` | no (default `http://localhost:5173`) | Allowed CORS origin |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | only for seeding | Initial platform admin credentials |
| `CODE_SECRET_HASH` | only when activation code code is wired up | HMAC key in `src/modules/auth/auth.controller.ts` |

Never commit `.env` (it is ignored by Git).

Start MongoDB, seed, then run the API:

```bash
npm run seed:admin
npm run dev
```

Deployed API base URL: [https://e-fact-api.onrender.com/](https://e-fact-api.onrender.com/)

For local development, the API base URL is `http://localhost:4000`.

`npm run seed:admin` upserts eight `Permission` records, a global `super-admin` `Role`, and a `User` from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. It does **not** create a document in the `Admin` collection, which is the collection used by `POST /api/v1/admin/login`; create an admin with `POST /api/v1/admin/create` (or insert one directly) before logging in.

## How the project works

1. `src/server.ts` connects to MongoDB (5 attempts, 3 seconds apart) and starts the HTTP server on `PORT`. `SIGINT`/`SIGTERM` close the server and disconnect from MongoDB.
2. `src/app.ts` applies global middleware: `helmet()`, CORS restricted to `FRONTEND_ORIGIN` with credentials, `express.json()` with a 1 MB limit, and `x-powered-by` disabled.
3. Requests then reach the health route or one of five routers: `/admin`, `/companies`, `/permissions`, `/roles`, `/users`.
4. Route-level `validate(schema)` middleware (or `schema.parse(req.body)` inside a controller) validates JSON with Zod. Invalid input returns HTTP 400.
5. Protected routers run `protectAdmin` (`src/middleware/authenticate.ts`): it reads `Authorization: Bearer <token>`, verifies the JWT with `JWT_ACCESS_SECRET`, loads the admin from MongoDB, and attaches the admin to `req.userAdmin`.
6. Controllers use Mongoose models from `src/models/`. Several mutations also write an `AuditLog` entry.
7. Unmatched routes return `{ "error": { "code": "NOT_FOUND", "message": "Route not found" } }` with status 404. All errors go through `src/middleware/error-handler.ts`.

Error responses:

| Situation | Status | Body shape |
| --- | --- | --- |
| Zod validation failure via `validate()` | 400 | `{ "status": "fail", "errors": [{ "field", "message" }] }` |
| Zod error caught globally | 400 | `{ "error": { "code": "VALIDATION_ERROR", ... } }` |
| Expired JWT | 400 | `{ "status": "fail", "message": "JWT token is expired try to login again " }` |
| Bad MongoDB ObjectId (`CastError`) | 400 | `{ "status": "fail", "message": "There is no ID with that format" }` |
| Mongoose validation error | 400 | `{ "error": { "code": "MODEL_VALIDATION_ERROR", ... } }` |
| `AppError` | its `statusCode` | `{ "status": <code>, "message": <message> }` |
| Duplicate unique key (`11000`) | 409 | `{ "error": { "code": "DUPLICATE_RESOURCE", ... } }` |
| Unexpected error | 500 | `{ "error": { "code": "INTERNAL_ERROR", ... } }` |

## Authentication

`POST /api/v1/admin/login` signs a JWT containing the admin's `id`, expiring after `JWT_EXPRIRE_IN` (default `1h`). It also sets an HTTP-only `jwt` cookie for 90 days, but the API's protected middleware currently reads **only** the `Authorization` header, so send the token on every request:

```http
Authorization: Bearer <token>
```

Login response:

```json
{
  "token": "<jwt>",
  "data": { "user": { "_id": "...", "fullname": "...", "username": "..." } }
}
```

The user-facing auth code (`generateCode`, `verifyCode`) exists in `src/modules/auth/`, but `authRouter` is commented out in `src/modules/auth/auth.routes.ts` and the `/api/v1/auth` mount (including rate limiting) is commented out in `src/app.ts`. There are **no live `/api/v1/auth` endpoints** at the moment.

## API reference

**Deployed API base URL:** [https://e-fact-api.onrender.com/](https://e-fact-api.onrender.com/). All endpoint paths below are relative to this URL and use the `/api/v1` prefix. For example, the health check is `https://e-fact-api.onrender.com/api/v1/health`.

All live routes accept JSON request bodies. The table below reflects the routers mounted in `src/app.ts`; code that exists in an unmounted router is not an available endpoint.

### Route summary

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Health check |
| POST | `/admin/login` | Public | Authenticate an admin and issue a JWT |
| POST | `/admin/create` | Public | Create an admin and issue a JWT |
| GET | `/companies` | Public | List companies |
| POST | `/companies` | Admin Bearer token | Create a company |
| GET | `/companies/:id` | Public | Read a company |
| PATCH | `/companies/:id` | Public | Update a company |
| DELETE | `/companies/:id` | Public | Delete a company |
| POST | `/permissions` | Admin Bearer token | Create a permission |
| GET | `/permissions` | Admin Bearer token | List permissions |
| GET | `/permissions/:permitId` | Admin Bearer token | Read a permission |
| PATCH | `/permissions/:permitId` | Admin Bearer token | Update a permission |
| DELETE | `/permissions/:permitId` | Admin Bearer token | Delete a permission |
| POST | `/roles/:companyId/create` | Admin Bearer token | Create a company role |
| GET | `/roles` | Admin Bearer token | List roles |
| GET | `/roles/:roleId` | Admin Bearer token | Read a role |
| PATCH | `/roles/:roleId` | Admin Bearer token | Update a role |
| DELETE | `/roles/:roleId` | Admin Bearer token | Delete a role |
| POST | `/users/:companyId/employee` | Admin Bearer token | Create an employee in a company |
| POST | `/users` | Admin Bearer token | Create an employee without a company path parameter |
| GET | `/users` | Admin Bearer token | List users |
| GET | `/users/:userId` | Admin Bearer token | Read a user |
| PATCH | `/users/:userId` | Admin Bearer token | Assign role IDs to a user |
| DELETE | `/users/:userId` | Admin Bearer token | Delete a user (handler currently does not finish the response) |

For protected routes, send `Authorization: Bearer <token>`. Admin login sets an HTTP-only `jwt` cookie too, but `protectAdmin` only reads the Authorization header.

### Health

#### `GET /api/v1/health`

No parameters or body. Returns `200`:

```json
{ "data": { "status": "ok" } }
```

### Admin authentication

#### `POST /api/v1/admin/login`

Body (both fields required):

```json
{ "username": "admin", "password": "secret123" }
```

`username` is lowercased and trimmed. `password` must be 6–128 characters. On success returns `200`, sets an HTTP-only `jwt` cookie, and returns `{ "token": "<jwt>", "data": { "user": { ... } } }`. The token expiry is controlled by `JWT_EXPRIRE_IN` (default `1h`). Invalid credentials are intended to return `401`; see implementation note below.

#### `POST /api/v1/admin/create`

Public route; the route-level validation middleware is commented out, but the controller parses the same Zod schema. Body:

```json
{ "fullname": "Platform Admin", "phone": "123456789", "username": "admin", "password": "secret123" }
```

`fullname` has a 3-character minimum; `phone` is a string; `username` is lowercased and trimmed; `password` must be 6–128 characters and is stored as an Argon2 hash. Returns `201` using the same token/cookie envelope as login.

### Companies

#### `GET /api/v1/companies`

Public; no filters or pagination are implemented. Returns `200`:

```json
{ "status": "success", "result": 1, "data": [{ "_id": "...", "legalName": "Example SARL", "nif": "123456789", "status": "pending" }] }
```

#### `POST /api/v1/companies`

Requires an admin Bearer token. Body:

```json
{ "legalName": "Example SARL", "nif": "123456789", "obrUsername": "obr-user", "phone": "123456789" }
```

`legalName` is trimmed and must be 2–180 characters. `nif` is trimmed, 3–40 characters, and uppercased. `obrUsername` and `phone` are optional strings (max 120 and 40 characters). Returns `201` `{ "data": <company> }` and writes an audit entry.

#### `GET /api/v1/companies/:id`

Public. `id` is a MongoDB ObjectId. Returns `200` `{ "status": "success", "data": <company> }` when found. Missing-record handling currently constructs but does not forward the intended 404 error; malformed IDs are handled as 400 by the global handler.

#### `PATCH /api/v1/companies/:id`

Public. Accepts a JSON object of company fields; there is no request schema, and Mongoose model validation runs. Returns `201` `{ "status": "Updated successfull", "data": <company-or-null> }`. A missing company currently returns `null` with 201.

#### `DELETE /api/v1/companies/:id`

Public. Deletes by ObjectId and attempts to return `204`. The controller sends a 404 if no company exists but does not stop afterward, so it then also attempts to send a 204 response. Treat the successful 204 body as empty.

### Permissions

All permission routes require an admin Bearer token. `permissionSchema` requires string fields `key`, `name`, and `description`; create and update are validated by route middleware.

| Method and path | Behavior |
| --- | --- |
| `POST /api/v1/permissions` | Create from `{ "key": "employees:read", "name": "View employees", "description": "View employees" }`; returns `201` `{ "status": "success", "data": <permission> }`. |
| `GET /api/v1/permissions` | Returns `200` `{ "status": "success", "results": <count>, "data": [...] }`. |
| `GET /api/v1/permissions/:permitId` | `permitId` is an ObjectId; returns `200` `{ "status": "success", "data": <permission> }`, or 404 if absent. |
| `PATCH /api/v1/permissions/:permitId` | Same three-string body as create; returns `201` `{ "status": "success", "data": <permission-or-null> }`. |
| `DELETE /api/v1/permissions/:permitId` | Deletes by ObjectId; returns `204` if found, or 404 if absent. |

### Roles

All role routes require an admin Bearer token. Role create/update do not currently use the defined `roleSchema`; create checks that `name`, `description`, and `permissions` are truthy.

| Method and path | Behavior |
| --- | --- |
| `POST /api/v1/roles/:companyId/create` | Body `{ "name": "Manager", "description": "Manages the company", "permissions": ["<permissionObjectId>"] }`. Associates role to path `companyId`; returns `201` `{ "status": "success", "data": <role> }`. |
| `GET /api/v1/roles` | Returns `200` `{ "status": "success", "results": <count>, "data": [...] }`; permission references are populated. |
| `GET /api/v1/roles/:roleId` | Returns `200` `{ "status": "success", "data": <role> }`; permissions are populated; missing role is 404. |
| `PATCH /api/v1/roles/:roleId` | Accepts a model update object with no route schema; returns `201` `{ "status": "success", "data": <role> }`; missing role is 404. |
| `DELETE /api/v1/roles/:roleId` | Deletes the role; returns `204` if found, 404 if absent. |

### Users / employees

All user routes require an admin Bearer token. The live employee create handler checks `fullName`, `phone`, and `roleId` are truthy, but the registered routes do not run the declared `createUserSchema`.

| Method and path | Behavior |
| --- | --- |
| `POST /api/v1/users/:companyId/employee` | Body `{ "fullName": "Jane Doe", "phone": "123456789", "roleId": "<roleObjectId>" }`. Saves the path company ID and role, populates role and permissions, logs an audit entry, and returns `201` with the employee document directly. |
| `POST /api/v1/users` | Same handler/body, but no `companyId` path parameter, so the created user has no company ID. |
| `GET /api/v1/users` | Returns `200` `{ "status": "Success", "result": <count>, "data": [...] }`. |
| `GET /api/v1/users/:userId` | Returns `200` `{ "status": "Success", "data": <user> }`. If absent, returns `200` with a message string in `data`. |
| `PATCH /api/v1/users/:userId` | Body `{ "roleIds": ["<roleObjectId>"] }`. Validates referenced role count, attempts to update a `roles` field and populate it, then returns the user document directly with `200`; missing user or invalid roles returns `404`/`400`. Note the model currently defines `role` (singular), not `roles`. |
| `DELETE /api/v1/users/:userId` | Deletes by ID. Missing user attempts a `404` JSON response; on success the handler sends no response, leaving the request pending. |

The PATCH route is registered twice with the same path and handler; this does not create a second distinct endpoint.

### Common errors and observed implementation caveats

Validation and error envelopes vary by how an error is raised:

| Case | Status and body |
| --- | --- |
| `validate()` Zod rejection | `400` `{ "status": "fail", "errors": [{ "field": "...", "message": "..." }] }` |
| Zod exception reaching global handler | `400` `{ "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": [...] } }` |
| `AppError` | Its status, `{ "status": <status>, "message": "..." }` |
| Invalid ObjectId cast | `400` `{ "status": "fail", "message": "There is no ID with that format" }` |
| Mongoose validation | `400`, `MODEL_VALIDATION_ERROR` envelope |
| Duplicate unique key | `409`, `DUPLICATE_RESOURCE` envelope |
| Unexpected error | `500`, `INTERNAL_ERROR` envelope |

Known handler mismatches that clients should account for: login's password verification is synchronous in the controller, and the current condition does not reject the case where the username is absent but password verification returns false; protected endpoints may then fail unexpectedly. Company detail/delete missing-record paths have incomplete response/error flow. User deletion never sends a successful response. Permission/role checks are not attached to these routes; authentication only establishes that the caller is an admin.

There is no mounted `/api/v1/auth` router: the auth routes and mount are commented out. Activation-code and employee-auth flows are not available as HTTP endpoints.

### Example workflow

```bash
# 1. Create an admin (public)
curl -X POST http://localhost:4000/api/v1/admin/create \
  -H 'Content-Type: application/json' \
  -d '{"fullname":"Platform Admin","phone":"123456789","username":"admin","password":"secret123"}'

# 2. Log in and copy "token" from the response
curl -X POST http://localhost:4000/api/v1/admin/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"secret123"}'

# 3. Use the token on protected endpoints
curl -X POST http://localhost:4000/api/v1/companies \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"legalName":"Example SARL","nif":"123456789"}'

# 4. Create a permission, then a role, then employees
curl -X POST http://localhost:4000/api/v1/permissions \
  -H 'Content-Type: application/json' -H 'Authorization: Bearer <token>' \
  -d '{"key":"employees:read","name":"View employees","description":"View employees"}'

curl -X POST http://localhost:4000/api/v1/roles/<companyId>/create \
  -H 'Content-Type: application/json' -H 'Authorization: Bearer <token>' \
  -d '{"name":"Manager","description":"Manages the company","permissions":["<permissionId>"]}'

curl -X POST http://localhost:4000/api/v1/users/<companyId>/employee \
  -H 'Content-Type: application/json' -H 'Authorization: Bearer <token>' \
  -d '{"fullName":"Jane Doe","phone":"123456789","roleId":"<roleId>"}'
```

## Data model overview

| Collection | Purpose |
| --- | --- |
| `Admin` | Username/password credentials for `/admin/login`; Argon2 hashed password |
| `Company` | Legal name, unique NIF, optional OBR username, status (`pending`/`active`/`inactive`/`suspended`) |
| `User` | Company employee: phone, status, single `role`, activation code fields, last login |
| `Roles` | Role name, description, permission references, `global`/`company` scope |
| `Permission` | Unique `key`, unique `name`, description |
| `AuditLog` | Actor, action, resource, company and IP address for key events |
| `Employee` | Legacy employee collection (not used by current controllers) |
| `ActivationCode` | Legacy hashed activation code lifecycle (not wired into routes) |
| `RefreshSession` | Legacy refresh token session model (not wired into routes) |

Source layout: `src/config/` (environment and database), `src/middleware/` (admin auth, permission helpers, error handling), `src/models/` (Mongoose schemas), `src/modules/` (feature routes, controllers, schemas), `src/scripts/` (admin seed), `src/utils/` (async wrapper, errors, JWT, Argon2, validation).

## Tests and build

```bash
npm test          # Vitest + Supertest; currently covers health and 404 handling
npm run test:watch
npm run build     # TypeScript -> dist/
npm start         # Run the compiled dist/server.js
```

## Known limitations / before production

- User login and activation-code endpoints are not mounted; admin login is the only live authentication route.
- Company list, detail, update and delete are public; only `POST /companies` checks `protectAdmin`. Pagination/`search`/`status` filtering from the older implementation is currently disabled.
- The `jwt` cookie set at login is not read by `protectAdmin`; only the Bearer header works.
- `POST /users` does not receive a `companyId`, and `DELETE /users/:userId` deletes a user without sending an HTTP response. The `PATCH /users/:userId` route is also registered twice.
- Permission checking middleware (`requirePermission`, `checkPermission`) is not attached to any route.
- Add company-scoped authorization on every company-scoped query, plus integration tests with an isolated database.
- Configure trusted proxy handling, TLS, CORS, secret management, monitoring and backups.
- Confirm the OBR integration protocol and regulatory requirements before implementing invoice submission.
- MongoDB TTL indexes expire documents asynchronously; activation verification must explicitly check `expiresAt` and atomically consume the code rather than relying on TTL alone.
