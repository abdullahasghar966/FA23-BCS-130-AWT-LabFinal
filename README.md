# Campus Resource Booking Service

CSC337 Advanced Web Technologies, Lab Final Term.
**Abdullah Asghar · FA23-BCS-130 · Variant 0 (Lab equipment / Loan)**

Students browse lab equipment and request loans. Staff move each loan forward. Asking for more
units than are left returns **409 Not enough units left**.

| Link | |
|---|---|
| Live site | <https://fa23-bcs-130-lab-loans.vercel.app> |
| Health check | <https://fa23-bcs-130-lab-loans.vercel.app/api/health> |
| Booking API | <https://fa23-bcs-130-api.vercel.app/api/v1/health> |
| Rendering decisions | [DECISIONS.md](DECISIONS.md) |

| Folder | What it is |
|---|---|
| `backend/` | REST API: Express and PostgreSQL |
| `web/` | Next.js 15 frontend: App Router, TypeScript, Tailwind CSS |
| `evidence/` | Test output, logs and screenshots |

## Test users

| Username | Password | Role |
|---|---|---|
| `student1` | `pass1234` | student |
| `staff1` | `pass1234` | staff |

## Run it

Needs Node.js 20 or newer. Without a `DATABASE_URL` the API uses an in-memory store, so there is no
database to install.

```bash
cd backend
npm install
npm start                     # http://localhost:4000/api/v1/health
```

In a second terminal:

```bash
cd web
npm install
cp .env.example .env.local
npm run dev                   # http://localhost:3000
```

## Test it

```bash
cd backend && npm test        # API tests on both the in-memory and PostgreSQL stores
cd web
npx playwright install chromium   # first time only
npm test                      # Jest component tests, then Playwright end-to-end tests
```

Playwright starts its own API and web app, so nothing needs to be running.

## How it works

- **Login:** NextAuth sends the username and password to the API. The session holds the user's role.
  The API's access token stays in an encrypted, HTTP-only cookie.
- **Access:** `web/src/middleware.ts` protects `/dashboard` and `/staff`. The staff page and staff
  Route Handlers check the role again on the server, and so does the API.
- **Loans:** a new loan appears in the list at once (optimistic update). If the API refuses it, the
  loan is removed and the API's message is shown in the form.
- **Logs:** every request has an `x-correlation-id`, taken from the caller or created. It is in the
  response header, in every pino log line, and is passed on to the API. See `evidence/logs.txt`.
- **Health:** `/api/health` returns 200 when the API is up and 503 when it is down.

## Deployment

Two Vercel projects are built from this repository, with the root folders `backend` and `web`.
Settings are stored in Vercel, never in the repository:

| Project | Environment variables |
|---|---|
| `backend` | `DATABASE_URL` (Neon), `JWT_SECRET` |
| `web` | `API_BASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET` |

## API

| Method | URI | Access |
|---|---|---|
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/resources?page=&limit=&q=` | Public |
| GET | `/api/v1/resources/:id` | Public |
| POST | `/api/v1/bookings` | Student |
| GET | `/api/v1/bookings/mine` | Student |
| GET | `/api/v1/bookings` | Staff |
| PATCH | `/api/v1/bookings/:id/status` | Staff |
| GET | `/api/v1/health` | Public |

Loan status only moves forward: `pending → approved → checked_out → returned`, or `pending → rejected`.
