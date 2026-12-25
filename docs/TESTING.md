# Verification record

**Project:** VenueFlow  
**Verification:** 25–26 December 2026, local Windows terminal

## Results

| Check | Outcome | Evidence |
| --- | --- | --- |
| `npm.cmd run test:all` — unit/HTTP | 13/13 passed | Rerun after the Mongoose refactor; 0 failures |
| `npm.cmd run test:all` — MongoDB integration | 5/5 passed | 0 failures; no deprecated Mongoose option warnings |
| Production build | Passed | Final Vite build transformed 1,695 modules (3.18 s during the demo build stage) |
| `npm.cmd run test:ui` | 3/3 passed | 0 failures; suite duration approximately 3.87 s |
| `npm.cmd run test:e2e` | 1/1 passed | 0 failures; suite duration approximately 7.22 s |

**Total: 22 automated test cases passed.** The two backend suites ran after the Mongoose changes. The final build and browser suites ran after the frontend-only redesign. The browser commands each rebuilt the final React application successfully.

## Coverage

### Unit and HTTP — `server/test/unit.test.js`, `server/test/http.test.js`

- Anonymous requests and invalid/malformed tokens rejected before database access.
- Consistent errors for malformed JSON, invalid credentials/account data, missing routes and unavailable database health.
- Half-open reservation intervals, alignment, timezone, range and future-time validation.
- Capacity, email, identifier, ticket code, password and event metadata validation.
- Randomly salted password hashes and correct verification.
- Event serialization excludes unrelated attendees' ticket codes and email addresses.

The HTTP test named for failed token signatures uses a malformed token. Dedicated tests for independently signed but invalid-signature JWTs and rate-limiter behavior would improve coverage.

### MongoDB integration — `server/test/integration.test.js`

1. Authentication, validation and role-based access.
2. Concurrent overlapping venue reservations: exactly one accepts; cancellation releases the interval and adjacent bookings succeed.
3. Concurrent last-seat registrations, duplicate prevention, withdrawal and private ticket data.
4. Event-specific, permission-protected, single-use ticket check-in, including simultaneous check-in attempts.
5. Metadata update and cancelled-event visibility.

After the Mongoose refactor, the tests additionally verify that withdrawal returns `myRegistration: null` and cancellation returns `status: 'cancelled'`, ensuring updated documents are returned.

These tests use actual MongoDB operations and indexes, not a mock database.

### Browser UI — `server/test/ui.test.js`

1. Desktop sign-in, signup role switch and real Express API input validation.
2. Mobile sign-in fits the viewport without horizontal page overflow.
3. Real QR image generation, PNG download, local decoding and submission of the exact ticket code using an isolated client-contract API fixture.

The third test verifies the client contract, not database persistence. Test fixtures do not appear in the production application.

### Browser E2E — `server/test/e2e.test.js`

A real Chromium and MongoDB workflow creates a venue, publishes an event, registers an attendee, prevents another registration after the single seat is filled, downloads the attendee's QR image, checks in through the organizer interface and rejects duplicate check-in. The organizer dashboard is also opened and captured.

The browser test uses an isolated database and disposable example accounts.

## Reproduce

From the repository root:

```powershell
npm.cmd ci
npm.cmd run test:all
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:ui
npm.cmd run test:e2e
```

Ordinary `npm` and `npx` work on platforms without Windows script-policy restrictions. Integration/E2E tests use a temporary real MongoDB instance via mongodb-memory-server. Alternatively, set `TEST_MONGODB_URI` to a suitable test server that permits creating and dropping isolated test databases. Do not use a production database for these tests.

The browser tests write screenshots to `test-results/screenshots/`. Selected screenshots copied into `docs/screenshots/` document the actual UI and E2E workflow. The standalone raw test QR image is not needed in the repository.

## Environment and limitations

The original development environment could not initialize MongoDB. During the Code0 redesign, automated build attempts also encountered PowerShell execution policy and esbuild directory access restrictions. These were environment blockers, not passing assertions. The subsequent independent Windows runs above resolved the verification gap, including the real MongoDB E2E workflow.

A separate local demo start reported `DBPathInUse` because the demo MongoDB process was already running. Restarting must not create a second process against the same database directory. The build stage had completed successfully and the isolated test suites ran successfully afterward.

The passing tests cover major application workflows, but do not constitute a full security audit, comprehensive accessibility audit, exhaustive viewport testing or production load test. GitHub Actions is configured with a MongoDB service and Chromium; no successful hosted CI run is asserted by this local verification record.
