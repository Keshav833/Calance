# Event Ticket Booking System

Backend API for an event ticket booking system (Incubyte TDD kata). Built with Django, Django REST Framework, SimpleJWT, and SQLite. A React + Tailwind (Vite) frontend is planned.

## Features

- JWT auth: register, login, token refresh, current user
- Admin event management: create, update, delete, add seats
- Upcoming event list and search/filter
- Ticket booking with seat decrement, price snapshot, and cancellation that restores seats
- Per-user bookings list with a `can_cancel` flag

## Tech stack

- **Backend:** Django 5.2, Django REST Framework, SimpleJWT, SQLite
- **Tests:** pytest, pytest-django, pytest-cov
- **Frontend (planned):** React, Tailwind CSS, Vite

## Project layout

```text
backend/    Django project (accounts, events, bookings, config)
frontend/   React + Tailwind app (planned)
docs/       Project documentation
prompts/    Feature prompts/specs
```

## Backend setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
# source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data   # optional demo data
python manage.py runserver
```

Seeded dev credentials (override with `--admin-password` / `--demo-password`):

- `admin` / `admin-dev-password` (staff)
- `demo` / `demo-dev-password`

## API endpoints

All endpoints are under `/api` with no trailing slash.

### Auth

| Method | Endpoint                  | Access      |
|--------|---------------------------|-------------|
| POST   | `/api/auth/register`      | Public      |
| POST   | `/api/auth/login`         | Public      |
| POST   | `/api/auth/token/refresh` | Public      |
| GET    | `/api/auth/me`            | Authenticated |

### Events

| Method | Endpoint                         | Access        |
|--------|----------------------------------|---------------|
| GET    | `/api/events`                    | Authenticated |
| POST   | `/api/events`                    | Admin         |
| GET    | `/api/events/search`             | Authenticated |
| PUT    | `/api/events/<id>`               | Admin         |
| DELETE | `/api/events/<id>`               | Admin         |
| POST   | `/api/events/<id>/add-seats`     | Admin         |

### Bookings

| Method | Endpoint                    | Access        |
|--------|-----------------------------|---------------|
| POST   | `/api/events/<id>/book`     | Authenticated |
| GET    | `/api/bookings/me`          | Authenticated |
| POST   | `/api/bookings/<id>/cancel` | Authenticated |

## Tests

```bash
cd backend
pytest
```

Coverage is configured via `backend/pytest.ini` and `backend/.coveragerc`.

## Notes

- Business logic lives in service modules; validation in serializers; permissions in permission classes.
- Domain errors are plain Python exceptions mapped to HTTP in the views.
- `db.sqlite3` and other local artifacts are gitignored.
