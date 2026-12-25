# Code0 development experience

**Assessment:** Frigga Cloud Labs — Software Developer Intern  
**Project:** VenueFlow  
**Development period:** 25–26 December 2026

Code0 (CodeZero) was installed in VS Code, signed in and connected to the VenueFlow repository. The extension was configured to use the Codex provider after the initial Copilot CLI setup blocker. Codex also assisted the original implementation outside the extension; that work is not represented as Code0 usage here.

The following four activities were actually completed through Code0. The two read-only reviews did not change source files. Independent verification refers to local terminal test runs and checking findings against the referenced code and test coverage, not a claim that every suggested security improvement was implemented.

## 1. Debug Mongoose deprecations and strengthen regression tests

**Task given to Code0:** Review all Mongoose `findOneAndUpdate` operations, replace deprecated `new: true` with `returnDocument: 'after'` without changing business logic, and explain the relevant regression tests.

**How it helped:** Code0 found five affected operations in `server/src/routes/events.js`: event editing, cancellation, registration, withdrawal and check-in. It proposed retaining query filters, update operators, validation and response handling. It also identified two existing tests that could assert the updated document more directly.

**Change made:** After reviewing and approving the plan, Code0 replaced all five options and added assertions to `server/test/integration.test.js` for withdrawal returning `myRegistration: null` and cancellation returning `status: 'cancelled'`.

**Independent verification:** I ran `npm.cmd run test:all` in the Windows terminal after the change. All 13 unit/HTTP checks and all five MongoDB integration checks passed, with no recurrence of the previous Mongoose deprecation warnings.

**Outcome:** Updated Mongoose API usage with the same business behavior and stronger response regression coverage. Recorded in commit `2d3b150` (`Fix deprecated Mongoose update options and strengthen tests`).

## 2. Understand the full-stack event reservation workflow

**Task given to Code0:** Trace event creation from the React form through Express to MongoDB. Explain how the compound unique index prevents concurrent double bookings, allows adjoining reservations and releases slots on cancellation. Reference source files and tests without modifying anything.

**How it helped:** Code0 traced `client/src/CreateEvent.jsx` and `client/src/api.js` through the Express event route, schedule validation and `server/src/models/Event.js`. It explained why the frontend conflict check is only a usability aid and why the database index is the concurrency guarantee.

**Independent verification:** The explanation was checked against the half-open slot calculation in `server/src/services/validation.js`, the partial unique index in `Event.js`, the API error handling in `server/src/routes/events.js` and the existing unit/integration test assertions. The already-passing local integration suite confirmed that concurrent overlaps accept exactly one request, adjacent slots work and cancelled reservations can be reused.

**Outcome:** A clearer understanding of the complete React → API → database workflow, including why cancellation frees reserved slots while preserving the event document. This was an architecture-understanding activity, with no source modifications and no new test run during the review itself.

## 3. Review authentication, access control and ticket security

**Task given to Code0:** Review authentication, role authorization, registration capacity checks, QR verification and attendee privacy. Distinguish genuine weaknesses from intentional limitations, and reference existing tests. Do not modify files.

**How it helped:** Code0 mapped the main protections to the auth middleware, auth/event routes, password service, model and serializer. It identified several hardening opportunities:

- Client logout removes a session token locally, but the server has no revocation mechanism for the issued eight-hour JWT.
- Cancelled event visibility is inconsistent: detail access can return 404 while a registration attempt can return 409, disclosing event existence.
- Signup exposes duplicate-account status and does not verify ownership of the email address. Login may show a timing difference between known and unknown accounts.
- Organizer self-signup, shareable single-use tickets and early check-in are intentional demonstration policies, not unimplemented authorization checks.
- The HTTP test named for a failed token signature sends a malformed token; it does not establish rejection of every well-formed token with an invalid signature. Rate limiting is disabled in the relevant test suites.

**Independent verification:** The findings were cross-referenced with `server/src/routes/auth.js`, `server/src/middleware/auth.js`, `server/src/routes/events.js`, `server/src/services/passwords.js`, `server/src/services/serializers.js` and the existing HTTP/integration test cases. The successful local backend suite covers protected access, invalid input, role permissions, capacity races, duplicate registrations/check-ins and private ticket data. The later real browser E2E run also verifies successful QR upload and duplicate rejection.

**Outcome:** Existing controls and remaining limitations are documented rather than claiming production-grade security. No security fix or fresh test run was made as part of this read-only review.

## 4. Plan and implement the modern Bento frontend

**Task given to Code0:** Redesign VenueFlow's entire frontend with warm off-white surfaces, lavender and sage accents, charcoal text and rounded modular cards. Preserve React/CSS architecture, backend contracts, real MongoDB data, authentication, QR functionality and existing tests. Plan first and run the production build and browser tests afterward.

**How it helped:** Code0 prepared a scoped plan covering the shared design system, navigation, authentication, organizer/attendee dashboards, event and venue cards, scheduling, check-in and the perforated QR ticket layout. After approval, it implemented the visual changes across eight frontend files: `components.jsx`, `styles.css`, `Auth.jsx`, `Dashboard.jsx`, `EventList.jsx`, `Venues.jsx`, `CreateEvent.jsx` and `EventDetail.jsx`. It retained the current UI architecture and introduced no additional dependencies or backend changes.

**Independent verification:** Code0 reported successful JSX/CSS parsing and `git diff --check`. Its environment could not complete the build owing to PowerShell script restrictions and later an esbuild directory-access error. I independently ran the commands locally on Windows instead:

| Command | Observed result |
| --- | --- |
| `npm.cmd run demo` (build stage) | Final frontend built successfully; Vite transformed 1,695 modules in 3.18 s |
| `npm.cmd run test:ui` | 3/3 browser tests passed; included a successful production build |
| `npm.cmd run test:e2e` | 1/1 real MongoDB browser workflow passed; included a successful production build |

The demo startup following the successful build reported that its database path was already locked by the existing running demo instance. This was not a frontend build failure. UI and E2E verification subsequently passed in the local terminal.

**Outcome:** A coherent redesigned interface with the original working registration, scheduling and QR check-in behavior preserved by the existing browser assertions. The screenshot outputs from those tests document the finished interface. A broader manual accessibility and responsive-layout audit remains a follow-up.

## Development takeaway

The useful part of AI assistance was not simply generating code, but tracing unfamiliar behavior, identifying specific changes, approving a scoped plan and checking actual application behavior using repeatable tests. The two read-only reviews helped distinguish what the application guarantees from what a production deployment would still need.
