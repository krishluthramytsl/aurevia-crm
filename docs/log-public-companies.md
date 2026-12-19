# Public company directory | 19 December 2026

- Added app/(public)/companies/page.tsx and [id]/page.tsx with directory.tsx, directory.module.css and data.ts. The directory and reviews display 12 records per page. Invalid IDs and unpublished profiles return 404. Database failures show an availability message.
- Added directory and published profile links in app/(workspace)/crm/company-pages/page.tsx.
- Public reads always use a fresh anonymous Supabase client with no user cookies and explicit publication filters. No staff identifiers, private CRM names or contact records are queried. HTTP(S) website links reject embedded credentials.
- Migration 009 has no public company name. Display the website hostname or short introduction as a heading until an explicit public name field is available. No migration or shared database changes.
- Combined project TypeScript check passed after replacing a nested layout with a shared wrapper to avoid a generated route mismatch. Next, confirm visibility using a disposable local database, including rejected reviews, profiles unpublished after approval, pagination and logged-in staff visiting public URLs. No browser or database tests run.
