# Campus Resource Booking Service

CSC337 Advanced Web Technologies, Lab Final Term.
**Abdullah Asghar · FA23-BCS-130 · Variant 0 (Lab equipment / Loan)**

Students browse lab equipment and request loans. Staff move each loan forward. Asking for more
units than are left returns **409 Not enough units left**.

**Live API health check:** <https://fa23-bcs-130-api.vercel.app/api/v1/health>

| Folder | What it is |
|---|---|
| `backend/` | REST API: Express and PostgreSQL |
| `web/` | Next.js frontend (in progress) |
| `evidence/` | Test output, logs and screenshots |

## Test users

| Username | Password | Role |
|---|---|---|
| `student1` | `pass1234` | student |
| `staff1` | `pass1234` | staff |

## Run the API

Needs Node.js 20 or newer. Without a `DATABASE_URL` it uses an in-memory store, so there is no
database to install.

```bash
cd backend
npm install
npm start        # http://localhost:4000/api/v1/health
npm test
```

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
