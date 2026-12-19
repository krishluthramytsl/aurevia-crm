# Job reports

- Migration 202612190017_job_reports.sql adds staff-only report reads, one pending report per candidate and listing, and audited decisions. Unpublish clears public_summary per migration 012. Reports block hard deletion of the job order.
- app/(public)/jobs/{page.tsx,report.tsx,report-action.ts} lets signed-in candidates report an open listing. app/(workspace)/crm/job-reports/page.tsx shows the oldest 50 pending reports with links, dismissal and confirmed unpublishing. Other reports remain reviewable.
- TypeScript passed. No database or browser run. Locally verify anonymous denial, duplicate reporting, competing decisions, invalid reasons and listing removal. No email, automatic suspension or appeals.
