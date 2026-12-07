# COMP 3123 – Assignment 2: Full Stack MERN Employee Manager

**Student:** Sayuni – 101563313
**Repository:** `101563313_comp3123_assignment2_reactjs`

A full stack MERN application. Users sign up, log in (JWT) and manage **only the employees they created**: list, search by department/position, add, view, update and delete, each with an optional profile picture.

The backend is my **secured Assignment 1 API**, updated with a search endpoint, profile picture upload (Multer), CORS and Helmet changes. The frontend is a React (Vite) app that talks to it through Axios. Everything runs with **Docker Compose**.

---

## 1. Project

### Technologies

| Layer | Technologies |
|---|---|
| Backend | Node.js 22, Express 5, MongoDB + Mongoose, `jsonwebtoken`, `bcryptjs`, Helmet, `express-rate-limit`, `express-validator`, Multer (uploads), `cors`, Winston (logging), dotenv |
| Frontend | React 19 (Vite), `react-router-dom` 7, Axios, **TanStack Query** (server state, caching, loading/error states), custom responsive CSS |
| Database | MongoDB 7, database **`comp3123_assignment2`** |
| DevOps | Docker, Docker Compose (mongo, mongo-express, backend, frontend), nginx (serves the built React app) |
| Testing | Postman collection (+ Newman), automated two-user security script |

### Architecture

```
            Browser (http://localhost:3000)
   ┌──────────────────────────────────────────────┐
   │  React app (served by nginx in "frontend")    │
   │  Axios instance  ── Authorization: Bearer JWT │
   └───────────────┬──────────────────────────────┘
                   │ HTTP/JSON + multipart/form-data   (CORS: only http://localhost:3000)
                   ▼
   ┌──────────────────────────────────────────────┐
   │  "backend" container  (Express, port 5000)    │
   │  Helmet → CORS → rate limit → JWT auth →      │
   │  validation → controllers → Mongoose          │
   │  /uploads (static pictures, volume "uploads") │
   └───────────────┬──────────────────────────────┘
                   │ mongodb://mongo:27017/comp3123_assignment2  (Compose service name)
                   ▼
   ┌───────────────────────────┐      ┌──────────────────────────┐
   │ "mongo" (volume mongo-data)│◄─────│ "mongo-express" :8081    │
   │  not exposed to the host   │      │  (DB viewer, basic auth) │
   └───────────────────────────┘      └──────────────────────────┘
```

- The **browser** loads the React app from the `frontend` container, then calls the API **directly** at `http://localhost:5000` (that is why CORS is needed: port 3000 and port 5000 are different origins).
- Only the **backend** connects to MongoDB. The frontend never touches the database.
- Inside Docker the backend reaches MongoDB by the **service name** `mongo`, not `localhost`.

### Project structure

```
101563313_comp3123_assignment2_reactjs/
├── docker-compose.yml        # 4 services + volumes + health checks
├── .env.example              # variables used by docker-compose (copy to .env)
├── README.md
├── .gitignore
├── postman/
│   ├── COMP3123_Assignment2.postman_collection.json
│   └── files/                # sample.png + not-an-image.txt used by the upload tests
├── backend/
│   ├── Dockerfile  .dockerignore  .env.example  package.json  server.js
│   ├── scripts/securityTest.js          # automated two-user test
│   ├── uploads/  (.gitkeep)             # profile pictures (git-ignored)
│   ├── logs/     (.gitkeep)             # app.log, error.log (git-ignored)
│   └── src/
│       ├── app.js                       # Helmet, CORS, parsers, /uploads, /health, routes
│       ├── config/      db.js, logger.js
│       ├── controllers/ userController.js, employeeController.js
│       ├── middleware/  auth.js, upload.js, validate.js, rateLimiter.js, requestLogger.js, errorHandler.js
│       ├── models/      User.js, Employee.js
│       ├── routes/      userRoutes.js, employeeRoutes.js
│       ├── validators/  userValidators.js, employeeValidators.js
│       └── utils/       AppError.js, files.js
└── frontend/
    ├── Dockerfile  nginx.conf  .env.example  package.json  vite.config.js  index.html
    ├── public/placeholder-avatar.svg
    └── src/
        ├── main.jsx  App.jsx  index.css
        ├── api/         client.js (shared Axios + interceptors), auth.js, employees.js, errors.js
        ├── context/     AuthContext.jsx (session), ToastContext.jsx
        ├── components/  Navbar, ProtectedRoute, EmployeeForm, Avatar, ConfirmDialog, Field, Status
        ├── hooks/       useDebounce.js
        ├── pages/       Login, Signup, EmployeeList, EmployeeAdd, EmployeeDetails, EmployeeEdit, NotFound
        └── utils/       format.js (dates, salary), validation.js (client rules)
```

---

## 2. Installation and Running

### Option A – Docker Compose (recommended)

Requirements: Docker Desktop (or Docker Engine + Compose v2).

```bash
# 1. Clone
git clone https://github.com/<your-github-username>/101563313_comp3123_assignment2_reactjs.git
cd 101563313_comp3123_assignment2_reactjs

# 2. Configure environment variables (never commit .env)
cp .env.example .env
#    edit .env: set MONGO_ROOT_PASSWORD, ME_PASSWORD and a long random JWT_SECRET
#    e.g.  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# 3. Build and start everything
docker compose up --build
```

4. Open the app:

| What | URL |
|---|---|
| React app | http://localhost:3000 |
| Backend API | http://localhost:5000/api/v1 |
| Health check | http://localhost:5000/health |
| mongo-express | http://localhost:8081 (login = `ME_USER` / `ME_PASSWORD` from `.env`) |

`docker compose ps` shows the backend as **healthy** once `/health` responds. Stop with `docker compose down` (add `-v` to also delete the database and uploaded pictures).

### Option B – Run locally without Docker

Requirements: Node.js 18+ and a local MongoDB (or MongoDB Atlas).

```bash
# Backend
cd backend
cp .env.example .env          # set JWT_SECRET; MONGODB_URI points to comp3123_assignment2
npm install
npm start                     # http://localhost:5000

# Frontend (second terminal)
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000
npm install
npm run dev                   # http://localhost:3000
```

The frontend was created with **Vite** (`npm create vite@latest frontend -- --template react`), not create-react-app. `npm run build` creates `frontend/dist/`.

### 5. Run the API tests

- **Postman:** import `postman/COMP3123_Assignment2.postman_collection.json`. In the Collection Runner set the **working directory** to the `postman/` folder (so `files/sample.png` is found) and run folders `00`–`06` in order. Usernames get a unique suffix on every run, and tokens/IDs are saved automatically in collection variables.
  - For the *file too large* test, put any image larger than 2 MB at `postman/files/large-image.jpg` (it is not committed).
  - Folder `07` demonstrates the rate limit: run it 11+ times (Runner → iterations) to get `429`.
  - Command line: `npx newman run postman/COMP3123_Assignment2.postman_collection.json --working-dir postman`
- **Automated two-user script** (backend running): `cd backend && npm run test:security`

---

## 3. Configuration

Root `.env` (used by `docker-compose.yml`) – copy from `.env.example`:

| Variable | Purpose | Example |
|---|---|---|
| `MONGO_ROOT_USER` / `MONGO_ROOT_PASSWORD` | MongoDB root user (created on first start) | `admin` / *secret* |
| `ME_USER` / `ME_PASSWORD` | Basic-auth login for mongo-express | `admin` / *secret* |
| `JWT_SECRET` | Secret used to sign JWTs (required) | 48+ random bytes |
| `JWT_EXPIRES_IN` | Token lifetime | `1h` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma separated, no `*` | `http://localhost:3000` |
| `MAX_UPLOAD_MB` | Max profile picture size | `2` |
| `AUTH_RATE_LIMIT_WINDOW_MIN` / `AUTH_RATE_LIMIT_MAX` | Login + signup limiter | `15` / `10` |
| `API_RATE_LIMIT_WINDOW_MIN` / `API_RATE_LIMIT_MAX` | General `/api` limiter | `15` / `300` |
| `VITE_API_URL` | Backend URL **as seen by the browser** (build arg for the frontend) | `http://localhost:5000` |

`backend/.env` (local runs only) uses the same backend variables plus `PORT` (5000), `NODE_ENV`, `MONGODB_URI` (e.g. `mongodb://127.0.0.1:27017/comp3123_assignment2`) and `UPLOAD_DIR` (`./uploads`). In Docker, Compose builds `MONGODB_URI` from the Mongo user/password and the service name `mongo`.

`frontend/.env`: only `VITE_API_URL`. Every `VITE_` variable is **public** (it is bundled into the browser JavaScript), so no secrets go there.

`.env` files are in `.gitignore`; only the `.env.example` files are committed.

---

## 4. API

Base paths: `/api/v1/user` and `/api/v1/emp`. All `/emp` routes require `Authorization: Bearer <jwt>`.

| # | Method | Endpoint | Success | Purpose |
|---|---|---|---|---|
| 1 | POST | `/api/v1/user/signup` | 201 | Register (`username`, `email`, `password`) |
| 2 | POST | `/api/v1/user/login` | 200 | Login with `username`+`password` **or** `email`+`password`; returns `token` |
| 3 | GET | `/api/v1/emp/employees` | 200 | List the caller's employees |
| 4 | POST | `/api/v1/emp/employees` | 201 | Create employee – JSON **or** `multipart/form-data` with optional `profile_picture` file |
| 5 | GET | `/api/v1/emp/employees/{eid}` | 200 | Get one of the caller's employees |
| 6 | PUT | `/api/v1/emp/employees/{eid}` | 200 | Update – JSON or multipart; new `profile_picture` replaces the old one; `remove_picture=true` removes it |
| 7 | DELETE | `/api/v1/emp/employees?eid=xxx` | 204 | Delete (the stored picture file is deleted too) |
| 8 | GET | `/api/v1/emp/employees/search?department=&position=` | 200 | **NEW** – search the caller's employees |
| – | GET | `/health` | 200 | Health check (no auth) |
| – | GET | `/uploads/<file>` | 200 | Stored profile pictures (static) |

**Employee fields:** `first_name`, `last_name`, `email`, `position`, `department`, `salary` (> 0), `date_of_joining` (`YYYY-MM-DD`), `profile_picture` (read-only, e.g. `"/uploads/3f9a…c1.png"` or `null`). The list, single and search responses all include `profile_picture`; the frontend builds the full URL as `VITE_API_URL + profile_picture`.

### Search (`GET /api/v1/emp/employees/search`)
- Query parameters: `department`, `position`, or both. At least one is required, and unknown parameters are rejected (`400`).
- Each value is validated (1–100 characters, letters/numbers/space and `. , & ' ( ) / _ -` only), so objects like `department[$ne]=x` are rejected.
- Matching is **case-insensitive and partial** (`engin` matches `Engineering`). The text is **regex-escaped** before it is used in the `$regex` query.
- The query **always** includes `user: <id from the JWT>`, so results can never contain another user's employees.
- No match returns `200` with `"employees": []`.
- The route is declared **before** `/employees/:eid`, so `search` is never treated as an ID.

Example: `GET /api/v1/emp/employees/search?department=Engineering&position=Developer`
```json
{ "status": "success", "count": 1, "employees": [ { "_id": "…", "first_name": "Ava", "position": "Senior Developer", "department": "Engineering", "profile_picture": "/uploads/…png", "…": "…" } ] }
```

### Profile picture upload
- `POST` / `PUT` accept `multipart/form-data` with field **`profile_picture`** plus the normal fields.
- Only **JPEG, PNG, WebP** are accepted. Multer checks the MIME type, and the server then checks the file's **magic bytes**, so a renamed `.exe`/`.html` is rejected → `400 Invalid file type…`.
- Max size **2 MB** (`MAX_UPLOAD_MB`) → `400 File too large. Maximum size is 2 MB.`
- The stored name is **random** (`crypto.randomBytes(16)` + extension taken from the MIME type). The original file name is never used, so there is no path traversal and no executable extension.
- Files are stored on disk in `uploads/` (a Docker **named volume**, so they survive rebuilds). Only the path is saved in MongoDB, never the image bytes.
- On `PUT`, **ownership is checked before Multer accepts the file**, so user B cannot upload a picture to user A's employee (`403`, nothing is stored).
- If validation or the database fails after a file was saved, the file is deleted (no orphans). The old file is deleted after a successful replace/remove, and the file is deleted when the employee is deleted.
- `/uploads` is served by `express.static` with `dotfiles: 'deny'`, no directory index, `X-Content-Type-Options: nosniff` and a locked-down CSP.

### Error format and status codes
Every error is JSON: `{ "status": "error", "message": "...", "errors": [{ "field": "...", "message": "..." }] }`.
`400` validation/upload, `401` missing/invalid/expired token or bad credentials, `403` employee owned by another user, `404` not found, `409` duplicate user/employee email, `429` rate limit, `500` server error (no internal details leaked).

---

## 5. Authentication and Authorization

1. **Signup:** the password is validated (8–64 characters, upper, lower, number, symbol) and hashed with **bcrypt (12 rounds)** in a Mongoose `pre('save')` hook. The hash is never returned (`select: false` + `toJSON` transform).
2. **Login:** the user is found by username or email and `bcrypt.compare` checks the password. On success the server signs a **JWT** (`sub` = user id, expires in `JWT_EXPIRES_IN`) with `JWT_SECRET`.
3. **Frontend storage:** the token is saved in `localStorage` (`token`) and the username/email in `user`. `AuthContext` (React Context API) reads them on start-up, so the session **survives a page refresh**.
4. **Sending the token:** a shared Axios instance (`src/api/client.js`) has a **request interceptor** that adds `Authorization: Bearer <token>` to every call.
5. **Protected requests on the server:** `middleware/auth.js` verifies the JWT, loads the user from the `sub` claim and sets `req.user`. Any problem → `401`.
6. **401 handling in the UI:** a **response interceptor** catches `401` from protected endpoints and fires an `auth:expired` event. `AuthContext` clears the token, user and TanStack Query cache, and `ProtectedRoute` redirects to `/login`, which shows *"Your session expired or is invalid"*.
7. **Ownership:** the owner is **never** taken from the client. `create` sets `user: req.user._id`, and the body is whitelisted so `user`/`_id`/`profile_picture` cannot be injected. `getOne`/`update`/`delete` load the employee and compare `employee.user` with `req.user._id` (**403** otherwise), and the update/delete queries also include `{ user: req.user._id }`. List and search always filter by `user: req.user._id`.

**localStorage trade-off:** localStorage is simple, survives refresh and works with the `Authorization` header, but any JavaScript on the page can read it, so an **XSS** bug could steal the token. Mitigations here: React escapes output by default, there is no `dangerouslySetInnerHTML`, there are no third-party scripts, tokens are short-lived (1 h) and the token is never logged. The more secure alternative is an `httpOnly`, `Secure`, `SameSite` cookie set by the backend (JavaScript cannot read it), which would need CSRF protection and `credentials: true` CORS. That is listed under *Known Limitations*.

---

## 6. Security

| Control | Implementation |
|---|---|
| Password hashing | bcryptjs, 12 salt rounds; equal-time compare for unknown users |
| JWT | Signed with `JWT_SECRET` from env, 1 h expiry, verified on every `/emp` request |
| Helmet | Secure headers on all responses. Its default `Cross-Origin-Resource-Policy: same-origin` would stop `<img>` tags on `localhost:3000` from loading pictures from `localhost:5000`, so **only `/uploads`** sets `Cross-Origin-Resource-Policy: cross-origin` |
| CORS | `cors` package, allow-list from `CORS_ORIGIN` (wildcards are ignored), methods `GET POST PUT DELETE OPTIONS`, headers `Content-Type, Authorization`. Other origins get no CORS headers, so the browser blocks them |
| Rate limiting | `POST /user/login` + `/user/signup`: 10 requests / 15 min per IP. All `/api`: 300 / 15 min. `429` JSON response; the UI shows *"Too many requests. Please wait…"* |
| Input validation | express-validator on every body, param and query; Mongoose schema validation; `isMongoId` on IDs; field whitelisting |
| Search | Regex escaping, character allow-list, length limit, owner filter always applied |
| Uploads | Image MIME + magic-byte check, 2 MB limit, 1 file, random names, served read-only with `nosniff`, ownership check before upload, cleanup on failure/delete |
| Body limits | JSON / urlencoded 10 kb |
| Env vars | Secrets only in `.env` (git-ignored); `.env.example` files committed; nothing hard-coded in `docker-compose.yml` or Dockerfiles |
| Containers | Backend runs as the non-root `node` user; MongoDB has root auth and **no host port**; mongo-express is behind basic auth |

---

## 7. Frontend

### Routes

| Route | Screen | Access |
|---|---|---|
| `/login` | Login (username **or** email + password) | Public (logged-in users → `/employees`) |
| `/signup` | Signup | Public (logged-in users → `/employees`) |
| `/employees` | Employee list + search | Protected |
| `/employees/add` | Add employee (with picture) | Protected |
| `/employees/:id` | Employee details | Protected |
| `/employees/:id/edit` | Update employee (replace/remove picture) | Protected |
| `/` | Redirects to `/employees` or `/login` | – |
| `*` | Not Found page | – |

`ProtectedRoute` renders `<Navigate to="/login" replace />` when there is no token. Because it uses `replace` and the session is cleared on logout, the **back button cannot show a protected page** after logout.

### Main components
- **`api/client.js`** – one Axios instance (`baseURL = VITE_API_URL + /api/v1`, 15 s timeout) with request/response interceptors.
- **`api/employees.js`** – builds `FormData` for create/update (`multipart/form-data`).
- **`api/errors.js`** – turns any error into a friendly message (400, 401, 403, 404, 409, 429, 5xx, network/timeout) and maps backend field errors to the form. Stack traces and raw error objects are never shown.
- **`context/AuthContext.jsx`** – session state, `login`/`logout`, 401 handling, multi-tab sync.
- **TanStack Query** – `useQuery` for list/search/details (caching, loading and error states; 4xx errors are not retried) and `useMutation` for login, signup, create, update and delete (submit buttons are disabled while pending). Cache is cleared on login/logout.
- **`EmployeeList`** – table with thumbnail, name, position, department, salary (`$85,000.00`), joined date (`May 14, 2024`) and View/Edit/Delete. Search inputs are **debounced (400 ms)** and call the **backend search API**. Search terms are kept in the URL; *Clear search* returns to the full list. Loading, empty ("No employees yet.") and error states are included.
- **`EmployeeForm`** – controlled inputs, client validation matching the backend, picture **preview** (`URL.createObjectURL`), client type/size check, "remove current picture" option.
- **`ConfirmDialog`** – native `<dialog>` confirmation before delete (keyboard accessible, Esc cancels).
- **`Avatar`** – shows the stored picture or a **placeholder** image.
- **UX/accessibility** – responsive layout (table turns into cards under 760 px, hamburger menu), labels on every input, `aria-invalid`/`aria-describedby` errors, skip link, focus outlines, toast messages for success/failure, navbar that changes when logged in.

---

## 8. Logging and Health Check

- **Where:** Winston writes `backend/logs/app.log` (all) and `backend/logs/error.log` (errors), plus the console (`docker compose logs backend`). In Docker the folder is the named volume `logs` (`docker compose exec backend cat logs/app.log`).
- **What is logged:** every request (method, path, status, duration, IP), signup/login success and failure, auth failures (missing/invalid/expired token), validation failures (field names only), 403 ownership violations, rate-limit hits, upload rejections, employee create/update/delete, startup/DB errors.
- **Never logged:** passwords, request bodies, `Authorization` headers, JWTs, `JWT_SECRET`, database credentials.
- **Health check:** `GET http://localhost:5000/health`
  ```json
  { "status": "ok", "message": "API is running", "uptime_seconds": 42, "timestamp": "2026-12-06T23:00:00.000Z", "database": "connected" }
  ```
  Used by the backend `HEALTHCHECK` in the Dockerfile and in `docker-compose.yml`. The frontend container waits until the backend is healthy.

---

## 9. Testing and the Two-User Scenario

**Postman** (`postman/`) covers success and failure for every endpoint: signup 201/409/400, login 200/401, create with/without picture, wrong file type 400, file too large 400, invalid data 400, list, get, update with picture replacement, search (partial, both fields, no match → `[]`, special characters, no params 400, no token 401), two-user 403s, delete 204 → 404, and rate limit 429.

**Through the React UI:**
1. Sign up **User A** and **User B** (second browser or private window for B).
2. As A, add employees (e.g. *Engineering / Senior Developer* with a picture, *Design / Designer*). As B, add *Engineering / Developer*.
3. A's list and A's search for `Engineering` show **only A's** employees. Same check for B.
4. Copy one of B's employee URLs (`/employees/<B id>`) and open it, and `/employees/<B id>/edit`, while logged in as A → *"You do not have permission to access this employee."* (403). Delete is impossible for the same reason. Repeat for B.
5. Log out, then press **Back** or visit `/employees` → redirected to `/login`.
6. **Invalid/expired token:** in DevTools → Application → Local Storage, change `token` to any text and reload → redirected to `/login` with the session-expired message. (Or set `JWT_EXPIRES_IN=1m`.)
7. **429:** enter a wrong password 11 times on the login page → *"Too many requests. Please wait a few minutes and try again."*
8. **Pictures:** upload a PNG/JPEG (preview, then shown in the list and details); choose a `.txt` → *"Invalid file type"*; choose an image over 2 MB → *"File too large"*. The backend rejects them too if the client check is bypassed (see Postman).
9. **Network failure:** stop the backend (`docker compose stop backend`) and use the app → *"Cannot reach the server…"*, and the app does not crash.

---

## 10. Known Limitations

- The JWT is stored in `localStorage` (see the trade-off above). An `httpOnly` cookie was not implemented.
- There is no refresh token. When the token expires (1 h) the user logs in again.
- Pictures are stored on a local Docker volume, not cloud storage (Cloudinary etc.). That is fine for Docker Compose but would not survive on a platform with an ephemeral disk.
- The employee list has no pagination or sorting controls (newest first).
- `VITE_API_URL` is set when the frontend image is **built**. If the backend URL changes, rebuild the frontend (`docker compose up --build`).
- Rate limiting is per IP and kept in memory (it resets when the backend restarts).

---

## AI Usage

Generative AI (Anthropic Claude) was used to help write and review parts of the code and this README, as permitted for this assignment. It is declared in the AI Usage Declaration form submitted on D2L. I reviewed, ran and tested the code and can explain every part of it.
