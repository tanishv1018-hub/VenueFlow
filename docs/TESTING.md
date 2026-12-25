# Verification record

Date: 25 December 2026

## Executed successfully

| Check | Result | Details |
|---|---|---|
| `npm test` | 13 / 13 passed | Eight unit checks and five HTTP checks against the real Express application |
| `npm run build` | Passed | React/Vite production bundle generated successfully |
| `npm run test:ui` | 3 / 3 passed | Desktop auth and real API validation; mobile viewport overflow; real QR PNG download and decoding using isolated client-contract API fixtures |
| `npm audit` | 0 reported vulnerabilities | After updating Mongoose and mongodb-memory-server to patched releases; this is a point-in-time registry audit, not a comprehensive security certification |

The QR browser test deliberately fixtures the API only within the test. It verifies the actual QR generation, PNG download, image decoding and submitted code, but not database persistence or the server check-in update. The production application does not contain any mock database, simulated attendance or preloaded event data.

## Blocked database-dependent checks

`npm run test:integration` was attempted with actual MongoDB 7.0.x and 8.0.x binaries. MongoDB failed during process initialization in the restricted execution environment (MongoDB 7 reported `open: Operation not permitted`; MongoDB 8 aborted during CPU/system detection). The integration tests could not reach their setup or execute assertions against MongoDB. The full browser E2E scenario requires a running MongoDB instance and has not been verified here.

This is a test-environment blocker, not a passing result. It also means database behavior is **not yet verified end to end**.

## Real database scenarios implemented

- Authentication, duplicate emails and role authorization
- Concurrent overlapping venue creation: only one succeeds
- Adjacent reservations and release after cancellation
- Capacity limits under concurrent registrations
- Duplicate registration and private ticket data
- Withdrawal and seat release
- Event-specific QR verification, duplicate check-in, and organizer-only attendee access
- Metadata editing and cancelled-event visibility

The browser E2E test covers a live organizer-to-attendee workflow and real QR image upload.

## How to complete verification

1. Start MongoDB via the local service, Docker Compose, or Atlas.
2. Run `npm run test:integration` and `npm run test:e2e`.
3. Review the output. Do not submit the work as fully tested until both pass.
4. The GitHub Actions workflow automates these checks with a real MongoDB service and Chromium; verify the actual workflow run after publishing.
