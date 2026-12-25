# VenueFlow

VenueFlow is a MERN application for colleges, clubs, and small organizations to book shared venues, register attendees, and verify tickets at the door. It starts with an empty database. Dashboards show counts calculated from the events and registrations users create.

## What you can do

- **Organizers** create venues, check availability, publish and manage events, track attendance, and verify uploaded QR images or manually entered ticket codes.
- **Attendees** discover events, reserve available seats, download QR tickets, and view or withdraw eligible registrations.
- The responsive Bento interface covers account access, both dashboards, scheduling, event details, tickets, and check-in.

## Run locally

Requires Node.js **22.12+** and npm.

```sh
npm ci
npm run demo
```

Open **http://localhost:4000**. The demo builds the client and serves it with Express. It starts a real local MongoDB instance, which may download a binary on first run, and keeps demo records in the ignored `.venueflow-data/` directory.

For development with an existing MongoDB instance, copy `server/.env.example` to `server/.env`, set `MONGODB_URI` and a unique `JWT_SECRET` of at least 32 characters, and run `npm run dev`. Open **http://localhost:5173**. Vite proxies API requests to Express on port 4000. Keep `server/.env` out of version control.

## See the workflow

Add a venue and publish an event as an organizer. In a separate browser session, register as an attendee and download the event ticket. Return to the organizer event page, upload the QR image, and select **Verify & check in**. Submitting the same ticket again is rejected. [Demo walkthrough](docs/DEMO.md)

The Windows browser E2E run captured these screens using records created during the test.

**Organizer dashboard**

![Organizer dashboard showing the event, registration count, and verified attendance](docs/screenshots/organizer-dashboard.png)

**Attendee ticket**

![Attendee ticket with event details, a QR code, and download controls](docs/screenshots/attendee-ticket.png)

**Verified check-in**

![Organizer event view displaying a successful ticket check-in](docs/screenshots/verified-check-in.png)

[Sign-in](docs/screenshots/sign-in.png) · [Registration](docs/screenshots/create-account.png) · [Mobile sign-in](docs/screenshots/mobile-sign-in.png) · [Venues](docs/screenshots/venues.png) · [Event creation](docs/screenshots/create-event.png)

## Architecture

- **Client.** React, Vite, React Router, CSS, and Lucide. The browser generates QR tickets with `qrcode.react` and decodes uploaded images with `jsQR`.
- **API.** Express validates requests and enforces role and event ownership. Authentication uses signed JWTs and scrypt password hashing.
- **Data.** MongoDB and Mongoose store users, venues, and events with embedded registrations. A unique index protects published venue slots from concurrent double-booking. Conditional updates prevent duplicate registrations, overselling, and repeat check-ins.

### System Architecture

![System Architecture](docs/diagrams/architecture.png)

### Technical Flowchart

![Technical Flowchart](docs/diagrams/technical-flowchart.png)

<details>
<summary>View application workflow and decision flowchart</summary>

### Application Workflow

![Application Workflow](docs/diagrams/workflow.png)

### Decision Flowchart

![Decision Flowchart](docs/diagrams/flowchart.png)

</details>

## Verification and Code0

The production build succeeded. Independent Windows runs passed **13 unit and HTTP tests**, **5 MongoDB integration tests**, **3 UI tests**, and **1 browser E2E test**. [Commands, coverage, and evidence](docs/TESTING.md)

Code0 was used for the Mongoose deprecation fix and regression testing, architecture understanding, security review, and the Bento frontend redesign. [Code0 activity log](docs/CODE0.md)

## Known limitations

- Reservations use 30-minute increments. Events last up to 12 hours, with a maximum capacity of 500.
- Venues support creation and viewing. Changing a booked event's time, venue, or capacity requires cancellation and recreation.
- Organizers can self-register, and sessions are tab-scoped. Check-in uses image upload or manual entry. Each ticket is a shareable, single-use credential.
- Dashboard counts update on load or refresh. Email delivery, notifications, and payments are outside the current scope.


