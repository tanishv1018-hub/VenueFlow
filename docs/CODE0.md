# Code0 activity log (mandatory assessment item)

**Status: pending genuine Code0 usage.** No Code0 activities have been completed or claimed in this environment. This is a work checklist, not a completed usage report.

Install the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0), open this repository in VS Code, and run these focused activities. Record actual results rather than assuming the tool's answers are correct.

| Activity | Suggested Code0 prompt | Independent verification |
|---|---|---|
| 1. Understand booking implementation | "Trace the event creation request from React to the MongoDB index. Explain why two concurrent requests cannot double-book a half-hour and identify any missing edge case." | Read `server/src/models/Event.js` and `server/src/routes/events.js`. Run integration tests and add a test only if a gap is found. |
| 2. Review registration and check-in | "Review the conditional MongoDB updates for capacity, duplicate registrations and duplicate check-ins. Suggest a specific correctness improvement if needed." | Verify the filter and update pair manually; run `npm run test:integration` and the browser E2E scenario. |
| 3. Improve client validation or accessibility | "Review the CreateEvent form and ticket check-in UI. Identify a concrete usability or accessibility issue and propose a small change." | Inspect the relevant React file, implement a useful suggestion, run `npm run build` and test the affected UI. |
| 4. Test edge cases | "Review the existing tests. Suggest a missing real API test that targets authorization, scheduling or ticket validation, without mocking MongoDB." | Write or review the test, run it against a real local/Atlas test database, and confirm the expected results. |

## Record actual development activities

For each activity actually carried out, add one entry with:

- Date and specific task:
- Code0 prompt or action:
- Suggestion or explanation received:
- What I independently checked:
- Change made (or reason the suggestion was rejected):
- Outcome, including actual test command and result:

Keep 3–5 genuine entries and summarize them in the README. Do not state that a test passed unless it actually ran successfully.
