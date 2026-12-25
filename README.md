# VenueFlow

**Venue scheduling, event registration and verified attendance.**

VenueFlow is a MERN application for colleges, clubs and small organizations that need to reserve shared venues, publish events and manage registrations without double bookings or duplicate check-ins. The database starts empty: every count is calculated from real event and ticket records created by users.

## Features

### Organizer
- Create shared venues with a location and seating capacity.
- View upcoming venue schedules and publish events in available 30-minute slots.
- Enforce conflict-free venue reservations at the database level.
- Manage event details and cancel eligible events, freeing their reserved slots.
- View registration counts, attendance and remaining capacity.
- Verify QR ticket images or manually enter a ticket code; reject invalid, wrong-event and duplicate check-ins.
- View attendees of owned events only.

### Attendee
- Register an account, discover events and filter by category or status.
- Register for an event while seats remain; receive a unique QR ticket.
- Download the QR code as a PNG or copy the ticket code.
- View registrations, verified attendance and cancelled events.
- Withdraw a registration before the event begins, if not checked in.

## Technologies

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, React Router, CSS, Lucide icons |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (HS256), Node.js scrypt password hashing |
| Tickets | qrcode.react (generation), jsQR (image decoding) |
| Testing | Node.js test runner, Supertest, Playwright, mongodb-memory-server |
| Tooling | npm workspaces, GitHub Actions, Docker Compose (optional) |

## Quick start

Prerequisites: Node.js **22.12+**, npm, and internet access for the first dependency installation. No API keys, payment service, external data, or hosted database account are required.

### Option A: One-command local demo

```bash
npm ci
npm run demo
```

Open **http://localhost:4000**. This starts a genuine local MongoDB binary via `mongodb-memory-server`, builds React, and serves both the frontend and Express API on the same origin. The MongoDB binary may need to download on first run. Local demo records persist in the ignored `.venueflow-data/` directory; stop with Ctrl+C.

If your computer cannot start a downloaded MongoDB binary, use Option B with an installed MongoDB server or MongoDB Atlas.

### Option B: Development with local MongoDB or Atlas

1. Install dependencies: `npm ci`.
2. Start a local MongoDB server, or use Docker: `docker compose up -d mongo`. For Atlas, create a database and use its connection URI.
3. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` and a unique 32+ character `JWT_SECRET`. To generate a secret, run:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

4. Run `npm run dev` at the repository root. Open **http://localhost:5173**. The Vite server proxies `/api` requests to Express at port 4000.
5. For a single-process production-style setup, run `npm run build`, set `NODE_ENV=production` in `server/.env`, then `npm start`. Open http://localhost:4000.

Never commit `.env` or a real connection string. The Docker Compose database is for local development and binds to loopback; production deployments should use an authenticated database behind appropriate network controls.

## Demonstration: real user workflow

Use two browser windows (or normal and private windows) to keep user sessions separate.

1. Register an **Organizer** account. Add a venue with a capacity of 20 seats.
2. Create a workshop at a future time, using a registration capacity of **1** seat.
3. Attempt a second event in the same venue during an overlapping time. The UI shows the conflict, and the API also rejects overlapping writes.
4. Register an **Attendee** in a separate browser window. Open the workshop and register. Download the QR ticket PNG.
5. Sign in as another attendee and try to register for the same one-seat event. The seat is unavailable.
6. In the organizer window, open the event, upload the QR ticket PNG and select **Verify & check in**. The verified attendee and attendance count update.
7. Upload the same QR again, or paste its code. The server rejects the duplicate.
8. For a separate future event without checked-in attendees, cancel it and create a new event in its released venue slots.

See [the demo checklist](docs/DEMO.md) for a concise presenter script.

### Screenshots

The sign-in and account-creation views below are screenshots of the actual frontend. No fabricated event statistics are shown. To generate screenshots with real database records, run the end-to-end scenario below on a machine where MongoDB can start.

![Sign-in](docs/screenshots/sign-in.png)

![Account creation](docs/screenshots/create-account.png)

## Architecture

```mermaid
flowchart LR
  U[Organizer or attendee] --> R[React client]
  R -->|JSON REST + bearer token| E[Express API]
  E --> A[Authentication and access control]
  A --> S[Validation and business rules]
  S --> M[Mongoose models]
  M --> DB[(MongoDB)]
  R --> Q[QR generation and local image decoding]
  Q -->|Ticket code verification| E
```

```text
VenueFlow/
├── client/
│   ├── src/              # React pages, components, API client and styling
│   ├── index.html
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── models/       # Mongoose schemas and indexes
│   │   ├── routes/       # Auth, venue and event routes
│   │   ├── middleware/   # Authentication and authorization
│   │   ├── services/     # Validation, password hashing, serialization
│   │   ├── app.js        # Express application factory
│   │   ├── index.js      # Normal server entry point
│   │   └── demo.js       # Local MongoDB demo runner
│   └── test/             # Unit, API, integration and browser tests
├── docs/
├── .github/workflows/ci.yml
├── compose.yaml
└── package.json
```

### Database design and key engineering decisions

- **User:** name, unique email, hashed password, organizer/attendee role.
- **Venue:** name, location, maximum capacity, description and creator.
- **Event:** venue and organizer references, category, date range, capacity, reservation slots, status and embedded registrations.
- **Registration:** attendee reference, name/email snapshot, unique random UUID ticket code, registration time and check-in time.

**Booking integrity.** The API converts each event's half-open interval `[start, end)` into 30-minute UTC timestamps. MongoDB's partial unique compound multikey index on `{ venue, reservationSlots }` prevents two published events from reserving the same half-hour at the same venue, including concurrent requests. Adjacent events can share a boundary. Cancelling an eligible event removes it from the active index while preserving audit history.

**Capacity integrity.** The registration API performs one conditional MongoDB update: the event must be published, not yet started, have remaining capacity, and not already contain the attendee. An atomic `$push` adds the registration only if all conditions hold. This prevents overselling and duplicate registrations without a separate transaction.

**Ticket integrity.** The QR image contains a random UUID, not personal details. Only the event owner can verify it. A conditional positional update sets `checkedInAt` once and rejects repeated or wrong-event codes. No third-party scanning or QR service is used. Counts are derived from embedded registrations rather than separately maintained counters.

**Bounded document model.** The 500-seat cap keeps registrations bounded in a single MongoDB document, making the critical updates atomic and easy to reason about. A larger-scale deployment would use a separate registration collection and transactional inventory or reservation logic.

## REST API

All protected endpoints require `Authorization: Bearer <token>`. Error responses use `{ "error": { "code": "...", "message": "..." } }`.

| Method | Endpoint | Access |
|---|---|---|
| GET | /api/health | Public |
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Authenticated |
| GET | /api/venues | Authenticated |
| POST | /api/venues | Organizer |
| GET | /api/venues/:id/schedule | Authenticated |
| GET | /api/events?mode=discover\|mine\|tickets | Authenticated |
| POST | /api/events | Organizer |
| GET | /api/events/:id | Authenticated (visibility rules) |
| PATCH | /api/events/:id | Owner |
| POST | /api/events/:id/cancel | Owner |
| POST | /api/events/:id/register | Attendee |
| DELETE | /api/events/:id/registration | Registered attendee |
| GET | /api/events/:id/attendees | Owner |
| POST | /api/events/:id/check-in | Owner |

Example validation codes: `INVALID_SCHEDULE`, `VENUE_CONFLICT`, `EVENT_FULL`, `ALREADY_REGISTERED`, `ALREADY_CHECKED_IN`, `FORBIDDEN`.

## Testing and debugging

```bash
npm test                  # Unit and basic real HTTP API checks
npm run test:integration  # Real MongoDB integration tests
npm run build             # React production build
npx playwright install chromium
npm run test:ui           # Browser sign-in/registration validation and responsive layout
npm run test:e2e           # Full workflow on a real MongoDB database
```

Integration and E2E tests use a temporary real MongoDB binary by default. Alternatively, set `TEST_MONGODB_URI` to a MongoDB server that permits creating and dropping temporary test databases. Tests use unique database names and drop them after completion. Do not point this variable at a restricted production server.

The real E2E test creates two account types, publishes an event, tests capacity, downloads an attendee QR, checks in using the QR image, verifies a duplicate rejection, and captures authentic screenshots in `test-results/screenshots/`. The basic browser UI test runs without MongoDB: it uses the real Express validation route for invalid signup data, checks mobile layout, and uses explicitly isolated API fixtures to exercise real client-side QR image generation and decoding. The fixture-based QR test does not prove database persistence.

**Verification record:** See [docs/TESTING.md](docs/TESTING.md) for execution results and limitations. The included GitHub Actions workflow runs unit, MongoDB integration and browser tests on push and pull request. A CI configuration is not proof of a passing run until GitHub reports the result.

## AI development experience

This implementation was created with Codex assistance. The Frigga Cloud assessment specifically requires the **Code0 VS Code extension**; this extension was not available in the implementation environment, so genuine Code0 usage has **not yet been completed or claimed**.

[docs/CODE0.md](docs/CODE0.md) contains four focused review/debugging activities and a record template. Complete them using Code0 in VS Code and record the actual prompts, suggestions, independently verified results and code changes before submission.

## Known limitations

- Organizers self-register for this small local application. A production instance should use administrator-controlled organizer invitations.
- Venue reservations are 30-minute increments, events last at most 12 hours, and capacity is capped at 500.
- Venue records are create/read only; events permit metadata edits, but changes to booked times, venues and capacity require cancellation/recreation.
- Check-in accepts a QR image upload or manual code (no live camera stream), before the event ends. A valid ticket can be shared; it is a single-use entry credential, not ID verification.
- Attendee email/name are stored with registration; the application does not send email, process payments, or provide notifications.
- Analytics reflect real database state on load/refresh; no live socket updates.
- Sessions are tab-scoped in sessionStorage; production hardening might use secure HttpOnly cookies, stricter authentication policies and distributed rate limiting.
- The local execution environment prevented MongoDB processes from initializing. Database integration and browser E2E tests therefore require a supported local/CI environment before claiming full verification.
