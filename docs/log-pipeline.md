# Pipeline and events work log

## 2026-12-19 | Local changes only

Recovered Claude's projects board, hiring events, candidate registration and the existing staff attendance controls for registered, arrived and no-show. Reviewed the Next.js server action guide and confirmed that staff_list_candidates returns active user profile IDs.

- supabase/migrations/202612190003_projects.sql and app/(workspace)/crm/projects/{actions.ts,page.tsx,[id]/page.tsx} now support audited active, paused and closed transitions. Paused and closed pipelines prevent additions and stage changes in both the UI and SQL. The add procedure checks active user profiles. Blank hiring targets stay null. Lookup failures are surfaced.
- supabase/migrations/202612190004_events.sql and app/(workspace)/{crm,portal}/events/{actions.ts,page.tsx} use India Standard Time for event entry and display. Server and database checks prevent past-event registration. A shared row lock protects registration during unpublishing. HTTP(S) links are clickable, blank openings stay null, and both views revalidate after changes. Published events are limited to active authenticated candidates and staff. Added indexes on start time and candidate registrations.
- Both migrations explicitly grant authenticated reads under RLS and restrict writes to audited procedures. Anonymous and public execution grants were revoked.

## Checks and next steps

Local TypeScript transpilation parsed all seven route files. A sample IST conversion and static checks for all eight procedure grant and revoke pairs passed. No shared database changes or remote tests. Before release, run migrations on a disposable local database and confirm staff status changes, duplicate registration, anonymous denial, draft visibility and concurrent unpublishing with test accounts. Large lists still need pagination beyond the existing event, registration, project and Supabase limits.
