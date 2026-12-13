# Event Ticket Booking System

A full-stack event ticket booking application built for the Incubyte TDD kata. Users register, browse and search upcoming events, book tickets and cancel bookings (seats are returned to the event). Admins manage events (create, edit, delete, add seats) through the same API and a dedicated UI.

- **Backend:** Django 5.2 + Django REST Framework, JWT authentication, service layer, 194 tests at 98% coverage.
- **Frontend:** React + Vite + Tailwind CSS single-page app, 49 tests.
- **Process:** Red-Green-Refactor commit history on the backend, with AI usage disclosed per commit (see [My AI Usage](#my-ai-usage)).

## Features

- **Users:** register and log in (JWT with silent token refresh), browse upcoming events, search and filter (name, venue, category, date range, price range), book tickets with a live total, view their own bookings, cancel bookings that have not started. Prices are shown in INR.
- **Admins:** everything users can do, plus create, edit and delete events and add seats.
- **UI:** responsive layout, accessible dialogs (focus handling, Esc to close), loading, empty and error states, toasts, light and dark theme.

## Business rules

| Rule | Where it is enforced |
|---|---|
| Event codes are unique; adding or updating with an existing code is rejected with a clear error | `events` serializer and model (`unique=True`) |
| Ticket count must be a whole number of at least 1 and no more than the seats available; invalid requests leave seats unchanged | `bookings/services.py` (booleans, floats and numeric strings are rejected explicitly) |
| Events that have already started cannot be booked | `bookings/services.py` |
| Every booking stores user, event, tickets, total price (price at booking time x tickets), booking time and a status (confirmed or cancelled) | `bookings/models.py` |
| Only the booking's owner can cancel it, only before the event starts, and only once; cancelling returns the tickets to the event | `bookings/services.py` (another user's booking returns 404, so booking ids are not revealed) |
| Add seats, create, update and delete events are admin-only | `IsAdminUser` permission classes |

## Tech stack and architecture

- **Backend:** Django 5.2, Django REST Framework, SimpleJWT, django-cors-headers, WhiteNoise, gunicorn. SQLite for local development, PostgreSQL in production (selected through `DATABASE_URL`).
- **Layering:** views are thin. Business logic lives in service modules (`events/services.py`, `bookings/services.py`). Services raise plain-Python domain exceptions (no DRF imports), and each view maps them to HTTP responses in one place. Serializers handle validation and response shape.
- **Concurrency:** seat changes run inside `transaction.atomic()` with `select_for_update()`. Row locking takes effect on PostgreSQL; SQLite ignores it, so there is deliberately no threaded concurrency test.
- **Frontend:** React 18, Vite, Tailwind CSS, react-router-dom, axios. The API client attaches the Bearer token and, on a 401, performs a single shared token refresh, retries the request, and logs out if the refresh fails. Vitest and React Testing Library for tests.

### Key folders

```
event-ticket-booking/
  backend/
    accounts/   users, registration, login, /auth/me
    events/     event model, CRUD, search, add seats, seed_data command
    bookings/   booking model, book / my bookings / cancel
    config/     settings and root URLs
  frontend/
    src/        api client, auth context, route guards, pages, components
  docs/         design exports, screenshots, test reports
  prompts/      AI chat history
```

## Setup

### Backend

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate   |   macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data        # demo data, safe to run repeatedly
python manage.py runserver        # http://localhost:8000  (API under /api)
```

`seed_data` creates two users and ten upcoming events across all four categories (including one free and one sold-out event). Development credentials, overridable with `--admin-password` and `--demo-password`:

| User | Username | Password | Role |
|---|---|---|---|
| Admin | `admin` | `admin12` | staff |
| Demo | `demo` | `demo123` | regular user |

These defaults are for local development only; they are not used on the hosted site.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env              # Windows: copy .env.example .env
npm run dev                       # http://localhost:5173 (CORS already allows it)
npm run build && npm run preview  # optional production build
```

`.env` contains `VITE_API_URL=http://localhost:8000/api`.

## Running tests

```bash
cd backend && python -m pytest        # pytest + pytest-django, coverage is on by default
cd frontend && npx vitest run         # Vitest + React Testing Library
```

## API reference

Base URL: `http://localhost:8000/api`. Routes have no trailing slash. Validation errors look like `{"field": ["message"]}`; other errors look like `{"detail": "message"}`.

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | Public | `{username, email, password}` | 201 | 400 field errors |
| POST | `/auth/login` | Public | `{username, password}` | 200 `{access, refresh}` | 401 `{"detail"}` |
| POST | `/auth/token/refresh` | Public | `{refresh}` | 200 `{access}` | 401 invalid, 400 missing |
| GET | `/auth/me` | User | | 200 `{id, username, email, is_staff}` | 401 |
| GET | `/events` | User | | 200 array (upcoming only) | 401 |
| POST | `/events` | Admin | event fields | 201 event | 400 field errors, 401, 403 |
| GET | `/events/search` | User | query: `name, venue, category, date_from, date_to, min_price, max_price` | 200 array | 400 `{"param": ["msg"]}`, 401 |
| PUT | `/events/<id>` | Admin | all event fields (full update) | 200 event | 400, 401, 403, 404 |
| DELETE | `/events/<id>` | Admin | | 204 | 401, 403, 404 |
| POST | `/events/<id>/add-seats` | Admin | `{seats: int}` | 200 event | 400 `{"seats": [...]}`, 401, 403, 404 |
| POST | `/events/<id>/book` | User | `{tickets: int}` | 201 booking | 400 `{"tickets": [...]}` or `{"detail"}`, 401, 404 |
| GET | `/bookings/me` | User | | 200 array, newest first | 401 |
| POST | `/bookings/<id>/cancel` | User | | 200 booking (`can_cancel: false`) | 400 or 404 `{"detail"}`, 401 |

**Event fields:** `code` (unique), `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), `starts_at` (ISO 8601), `price` (decimal string, 0 or more), `seats_available` (integer, 0 or more).

**Booking item:** `id`, `event {id, name, venue, starts_at}`, `tickets`, `total_price`, `status`, `booked_at`, `can_cancel`.

## Test report

Full outputs are saved in `docs/test-report-backend.txt` and `docs/test-report-frontend.txt`.

- **Backend:** 194 passed, total coverage 98% (see the per-file table in the report file).
- **Frontend:** 49 tests passed (47 plus 2 for the password visibility toggle). 
The frontend tests mock the API layer, so they do not replace a manual end-to-end check. There are no browser end-to-end tests.

## Screenshots

## Screenshots

![Login](https://drive.google.com/uc?export=view&id=1_ic_eVw2yAzQ14C9jl22HIcP6FlMuRhD)
![Register](https://drive.google.com/uc?export=view&id=1CfDC7AmEJj3op9m2ctQGsnPE3d6HFMLL)
![Events dashboard with filters](https://drive.google.com/uc?export=view&id=1vzGp4qfzIe7yor3ro26cBiPnjLmJiHip)
![Event details and booking modal](https://drive.google.com/uc?export=view&id=1owu-x9kGOXaRfZj2oJPPFN0PiHsU-YkE)
![My bookings](https://drive.google.com/uc?export=view&id=1bkL-o4MHeklFUCjejoJiZIivn_1J62h6)
![Admin dashboard](https://drive.google.com/uc?export=view&id=1cjHxSdXlGYGHoV9RoMMsGt9uulbfOOJA)


## Design

The visual style was explored in Stitch (the "Cadence" theme, light and dark). Its templates were generic, so they served as inspiration for page layout, card styling and colour choices, and the result was then applied to the existing React components (by Devin, following my direction). The raw exports are kept unedited in `docs/design/`. The redesign was a re-skin on a separate branch: the existing tests had to keep passing after every commit.

Deliberate differences from the exported designs, to keep scope and risk down:

- Booking and event editing stay as **modal dialogs** instead of full pages (no event detail route).
- Event cards use a category-coloured placeholder with an icon instead of remote images.
- No avatar dropdown, no admin KPI cards or table search, and no booking codes (the backend has no such concept).
- Copy was kept truthful: the cancellation note only states that bookings can be cancelled until the event starts and that seats then return to the event.

## Deployment

The hosted version uses Render (API + PostgreSQL) and Vercel (frontend).

**API (Render web service, root directory `backend`)**

- Build command: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
- Start command: `python manage.py migrate && python manage.py seed_data --admin-password "$SEED_ADMIN_PASSWORD" --demo-password "$SEED_DEMO_PASSWORD" && gunicorn config.wsgi:application`

| Variable | Purpose |
|---|---|
| `DEBUG` | `False` in production (defaults to `True` locally) |
| `SECRET_KEY` | required when `DEBUG=False` |
| `DATABASE_URL` | PostgreSQL connection URL; SQLite is used when unset |
| `ALLOWED_HOSTS` | comma-separated host names |
| `CORS_EXTRA_ORIGINS` | comma-separated frontend origins, without trailing slashes |
| `SEED_ADMIN_PASSWORD`, `SEED_DEMO_PASSWORD` | passwords for the seeded demo accounts |

`backend/.env.example` documents these.

**Hosted demo credentials** (https://calance.onrender.com API, Vercel frontend): `admin` / `admin123` (staff) and `demo` / `demo123`. These are public demo accounts for evaluation — do not reuse these passwords anywhere else.

**Frontend (Vercel, root directory `frontend`):** build with `npm run build`, output `dist`, and set `VITE_API_URL` to the API's `/api` URL at build time. `frontend/vercel.json` rewrites all paths to `index.html` so client-side routes survive a refresh.

TODO: delete this whole section if you did not deploy.

## TDD and commit history

- **Backend:** every feature follows Red-Green-Refactor. A `test:` commit with failing tests is made first (the failing run was checked for the right failure reason), then a `feat:` commit makes it pass, for example `test: add booking api tests` followed by `feat: add book tickets endpoint`. Features covered this way: registration and login, event create, list, search, update, delete, add seats, booking, my bookings, cancel, `/auth/me`, token refresh and `seed_data`.
- **Test bugs found along the way,** each fixed in its own commit rather than hidden: `test: use datetime objects in booking test helpers` (ISO strings left an in-memory string that broke a datetime comparison) and `test: scope add-seats modal queries to the dialog` (ambiguous Testing Library queries). Other bugs in AI-written tests, such as a wrong enum reference and a missing fixture, were caught before the tests were committed or in the commit that followed.
- **Frontend:** the first chunk (scaffold, API client, auth context, route guards, login and register) was committed as one large commit (`d0ad924`). Later chunks alternate `test:` and `feat:` commits, plus `fix: keep input focus while typing in auth forms` (a component defined inside another component remounted inputs on every keystroke). The password visibility toggle was added test-first.
- **Not test-first:** the Stitch redesign (`refactor(ui)` commits, existing tests kept green) and the deployment configuration (`chore:` commits, no new behaviour).
- **AI co-authorship:** commits where an AI tool wrote code carry a `Co-authored-by:` trailer naming the tool.

## Security notes

- Passwords are hashed (Django's `create_user`) and are write-only: they never appear in any API response. Tests check that the registration response has no password, that the stored value is a hash, and that `/auth/me` returns only `id`, `username`, `email` and `is_staff`.
- Users cannot make themselves admins at registration (`is_staff` and `is_superuser` are ignored; tested).
- Every events and bookings route requires a valid token; admin routes require staff. Booking lists only ever include the logged-in user's own bookings, and someone else's booking returns 404 so booking ids are not revealed.
- Production secrets come from environment variables (`SECRET_KEY`, `DATABASE_URL`, seeded passwords). With `DEBUG=False` the app refuses to start without a `SECRET_KEY`. CORS and allowed hosts are restricted by configuration.
- The virtual environment, `node_modules`, `.env` files and the local SQLite database are git-ignored. `.env.example` files contain placeholders only.
- Credentials, personal information and local file paths may be redacted from the exported AI chat history, as the assignment allows.
- Not covered: this is not a full security audit. See the limitations below (tokens in `localStorage`, development seed passwords).

## Known limitations

- Access and refresh tokens are stored in `localStorage`, which is exposed to script injection (XSS); httpOnly cookies would be safer.
- `GET /events` returns upcoming events only, so the admin table cannot show or manage past events.
- The events list is not paginated.
- SQLite ignores `select_for_update()`; row locking is only effective on PostgreSQL, and there is no concurrency test for that reason.
- The password visibility button is labelled "Reveal" / "Hide" (it cannot contain the word "password" because existing tests locate fields by that label), so screen-reader context is weaker than it could be.
- Seeded passwords in this repository are development defaults only.
- The free hosting tier sleeps after inactivity (slow first request), and a free hosted database may expire after a limited time. TODO: edit or delete this line to match the host you used.
- `npm audit` reports vulnerabilities in development dependencies; they were not force-upgraded.
- The deployment configuration and the visual redesign were not done test-first.

## My AI Usage

I used three AI tools on this project, and each one had a different job. Claude also helped me write the wording of this section from what actually happened in the project, so I'm saying that up front.

### Tools used

- **Claude** (chat assistant): my partner for backend architecture and system design. We worked out how to structure the API (a service layer, plain-Python domain exceptions mapped to HTTP in one place, thin views), the order of the features, the edge cases in the business rules, and how to run the TDD flow. It also wrote the step-by-step prompts I gave to Devin, gave me manual checks to run after every change, pointed out security basics, helped with the deployment setup, and helped draft this README.
- **Devin** (agentic coding assistant): did the coding. It wrote the failing tests, the implementation and the commits for the backend and the frontend, one small step at a time, based on the specs and rules I gave it.
- **Stitch** (AI UI design tool): used for the UI design. Its templates were pretty generic and looked a lot like other templates, but they still gave me ideas about how to style a page, how to style the cards, colour theory, and which UI style suits this kind of app. The final design choices were mine. The raw exports are in `docs/design/`.



### How I used them

- **Design first, code second.** Before a feature got any code, Claude and I worked out the rules and the design. For booking tickets, for example, we decided the domain exceptions and how each maps to an HTTP status. I changed a few things before any test existed: the order of the validation checks, rejecting booleans and floats as ticket counts, and keeping the domain code free of DRF imports.
- **A strict red-green loop with Devin.** Every feature went red first, then green. I asked Devin for only the failing tests, checked that they failed for the right reason (a missing route or module, not a typo), and committed them. Only then did I let it write the code. I told it not to edit tests during the green step, and to stop and tell me if a test looked wrong. That is how the test bugs described below came out.
- **Checking everything myself.** I never took Devin's summary at face value. After each step I ran the checks Claude gave me: the full test run and the pass count, `git status`, `git log` and `git show --stat` to see which files each commit really contained (and that the message and trailer were right), plus real requests against the running API and clicking through the app in the browser.
- **Data security.** I went through the sensitive areas with Claude: what the API returns, what gets committed to the repository, and what production needs. The results are in [Security notes](#security-notes).
- **Design to code.** To bring the Stitch designs into the app, I gave Devin the exported files and told it to match them as closely as it could, without changing behaviour or breaking tests. It did the theme tokens first, then the shared components, then one page per commit. The result is close to the design but not pixel for pixel, and the differences are listed in the Design section.
- **Deployment.** Claude walked me through the production setup: settings from environment variables, PostgreSQL instead of SQLite, WhiteNoise and gunicorn, CORS, the single-page-app rewrite, and the Render and Vercel configuration. TODO: edit or delete this bullet if you did not deploy.
- **Decisions that were mine.** I chose not to write a threaded concurrency test because SQLite ignores row locks. I chose 404 instead of 403 for someone else's booking so booking ids aren't revealed. I kept booking and event editing as modals instead of building the extra pages the Stitch designs implied, because there wasn't time to do them safely.
- **The parts I did by hand.** Running and checking the app, reading the commits, and deciding what to keep or cut. TODO: add anything else you did yourself without AI, for example the screenshots or the `vercel.json` file.

### Reflection

- **What it sped up:** the common, repetitive, time-consuming work. Turning the designs I chose into working code, and writing most of the tests (the long lists of edge cases for every feature) and the routine code around them, would have taken me far longer by hand. That left more of my time for the parts that needed my judgment: deciding the rules and the architecture, reading the failing runs and commits, and checking the app myself.
- **Where it went wrong, and what I had to check:** the tests the AI wrote had real bugs: a wrong enum reference, ISO strings used for datetimes, a fixture that wasn't requested, and test queries that matched several elements. The first frontend chunk came back as one big commit instead of the small ones I had asked for, and a dependency file ended up in the wrong encoding. I only caught these because I read the failing output and the commit contents instead of trusting the summary.
- **What I would do differently:** I would check the real app earlier. Most of my frontend tests mock the API, so they can't tell me whether the whole thing works together, and I only found that out by clicking through it. I would ask for small commits from the very first frontend step instead of finding out afterwards. I would also show Devin screenshots of the Stitch design, not only the exported files, because the first result didn't look the way I had pictured it. Given more time, I would add a browser end-to-end test for the booking flow.

