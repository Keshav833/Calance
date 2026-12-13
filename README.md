# Event Ticket Booking System

A full-stack event ticket booking app (Incubyte TDD kata). Users register, browse and search upcoming events, book tickets, and cancel bookings while seats are restored. Admins manage events (create, edit, delete, add seats) via the same API and a dedicated UI.

## Features

- **Users:** JWT register/login, browse & filter events, book tickets, view/cancel own bookings, INR pricing.
- **Admins:** everything users can do, plus event create/edit/delete and add-seats management.

## Tech stack & architecture

- **Backend:** Django 5.2, Django REST Framework, SimpleJWT, SQLite, django-cors-headers.
- **Architecture:** business logic in service modules (`events/services.py`, `bookings/services.py`); plain-Python domain exceptions mapped to HTTP in one place per view; serializers for validation/shape.
- **Concurrency:** `select_for_update()` row locks guard seat decrement/restore — effective on PostgreSQL; SQLite ignores them.
- **Frontend:** React 18 + Vite + Tailwind CSS, react-router-dom, axios client with Bearer auth and single in-flight token refresh, Vitest + React Testing Library.

## Setup

### Backend (Django)

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate   |   macOS/Linux: source venv/bin/activate
pip install -r requirements.txt   # note: file is UTF-16 encoded
python manage.py migrate
python manage.py seed_data        # dev demo data (idempotent)
python manage.py runserver        # http://localhost:8000  (API under /api)
```

Seeded dev credentials (override with `--admin-password` / `--demo-password`): `admin` / `admin-dev-password` (staff), `demo` / `demo-dev-password`.

### Frontend (React)

```bash
cd frontend
npm install
copy .env.example .env            # Windows; macOS/Linux: cp .env.example .env
npm run dev                       # http://localhost:5173 (CORS already allows it)
npm run build && npm run preview  # optional production build
```

`VITE_API_URL=http://localhost:8000/api`

## API reference

Base: `http://localhost:8000/api` — no trailing slashes. Errors: `{"field": ["msg"]}` for validation, `{"detail": "msg"}` otherwise.

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | Public | `{username,email,password}` | 201 | 400 field errors |
| POST | `/auth/login` | Public | `{username,password}` | 200 `{access,refresh}` | 401 `{"detail"}` |
| POST | `/auth/token/refresh` | Public | `{refresh}` | 200 `{access}` | 401 invalid, 400 missing |
| GET | `/auth/me` | User | — | 200 `{id,username,email,is_staff}` | 401 |
| GET | `/events` | User | — | 200 array (upcoming only) | 401 |
| POST | `/events` | Admin | event fields | 201 event | 400 field errors |
| GET | `/events/search` | User | query: `name,venue,category,date_from,date_to,min_price,max_price` | 200 array | 400 `{"param":["msg"]}`, 401 |
| PUT | `/events/<id>` | Admin | all event fields (full update) | 200 event | 400/404 |
| DELETE | `/events/<id>` | Admin | — | 204 | 404 |
| POST | `/events/<id>/add-seats` | Admin | `{seats:int}` | 200 event | 400 `{"seats":[...]}`, 404 |
| POST | `/events/<id>/book` | User | `{tickets:int}` | 201 booking | 400 `{"tickets":[...]}`/`{"detail"}`, 404 |
| GET | `/bookings/me` | User | — | 200 array, newest first | 401 |
| POST | `/bookings/<id>/cancel` | User | — | 200 booking (`can_cancel:false`) | 400/404 `{"detail"}` |

Event fields: `code` (unique), `name`, `venue`, `category` (`concert|conference|sports|theatre`), `starts_at` (ISO), `price` (decimal string ≥0), `seats_available` (int ≥0). Booking item: `id,event{id,name,venue,starts_at},tickets,total_price,status,booked_at,can_cancel`.

## Running tests

```bash
cd backend && venv/Scripts/python -m pytest          # pytest + pytest-cov
cd frontend && npx vitest run                          # Vitest + RTL
```

## Test report

Real runs (full output saved to `docs/test-report-backend.txt` and `docs/test-report-frontend.txt`):

- **Backend:** `194 passed in 79.62s` — coverage **TOTAL 98%** (382 statements, 7 missed; per-file table in the report file).
- **Frontend:** `15 test files passed, 47 tests passed`.

## Screenshots

Placeholder — add these files under `docs/screenshots/`:

- `login.png` — Login page
- `register.png` — Register page
- `events.png` — Events dashboard with filters
- `booking-modal.png` — Booking modal open on an event
- `my-bookings.png` — My Bookings list
- `admin.png` — Admin events table

## TDD & commit history

Strict Red→Green: backend features each have a `test:` commit before the matching `feat:` commit (e.g. `test: add booking api tests` → `feat: add book tickets endpoint`). Notable test-bug fix commits: `test: use datetime objects in booking test helpers` (ISO strings broke `can_be_cancelled` comparisons) and `test: scope add-seats modal queries to the dialog` (ambiguous RTL queries). The initial frontend scaffold shipped as one commit (`d0ad924`); later frontend chunks alternate `test:`/`feat:` commits, plus `fix: keep input focus while typing in auth forms` (nested `Field` component remounted inputs).

## Known limitations

- Tokens live in `localStorage` — XSS trade-off noted for this kata.
- SQLite ignores `select_for_update()` row locks (effective on PostgreSQL).
- `GET /events` lists **upcoming** events only — the admin table can't show past events.
- `seed_data` credentials are dev-only defaults.
- `npm audit` reports vulnerabilities in dev dependencies.

## My AI Usage

### Tools used
TO BE WRITTEN BY THE AUTHOR

### How I used them
TO BE WRITTEN BY THE AUTHOR

### Reflection
TO BE WRITTEN BY THE AUTHOR
