# VenueFlow demonstration checklist

## Preparation

- Run `npm ci` and `npm run demo`, or use `npm run dev` with a configured MongoDB server.
- Launch two separate browser windows or incognito profiles.
- Create an organizer and attendee account. Use non-sensitive demonstration addresses (for example, `organizer@example.test`).
- Create a venue named Seminar Hall. Set capacity to 20.
- Set an event's start to a future half-hour and end one hour later.

## Presenter walkthrough (approximately 2–3 minutes)

1. **Organizer overview:** Open Venues, add Seminar Hall, then create Engineering Workshop, capacity 1. Show the event and actual empty attendance count.
2. **Conflict protection:** Attempt to book the same venue during the same time. Show the schedule warning; the integration test also verifies concurrent conflicting writes at the MongoDB level.
3. **Attendee registration:** Switch to the attendee window. Discover Engineering Workshop and register. The QR ticket is generated immediately. Download the ticket PNG.
4. **Capacity:** Use a second attendee to show that the one-seat event is now full.
5. **Check-in:** Return to the organizer event page, upload the attendee's ticket image and click Verify & check in. Observe the attendance record and checked-in count.
6. **Duplicate defense:** Upload the same ticket again or paste its ticket code. Verify that a second entry is rejected.
7. **Results:** Refresh the organizer dashboard to show registration and attendance counts from the database.

For a real demonstration, keep your passwords and actual email addresses out of the recording. QR codes shown should be disposable demo tickets.

## Automated recording assistance

`npm run test:e2e` performs the real two-role browser workflow and stores the screenshots under `test-results/screenshots/`. The test requires a functioning MongoDB process and Playwright Chromium.
