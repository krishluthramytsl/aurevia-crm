# Candidate interview calendar

- Added a download link to portal/interviews/page.tsx, a private candidate-scoped GET handler in calendar/route.ts, and an iCalendar formatter plus tests in calendar/format.ts and calendar/format.test.mjs.
- Only upcoming scheduled interviews belonging to the active candidate are downloadable. The file uses UTC start time, title, mode and location. No end time is invented because the schema has no duration. Downloads are static snapshots.
- Run node "app/(workspace)/portal/interviews/calendar/format.test.mjs". Check cross-account denial, cancelled appointments and calendar imports locally before release. No schema or remote changes.
- Both formatter tests passed locally. Authenticated route testing remains pending.
