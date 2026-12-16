# Aurevia

US staffing and AI tech career consulting — public marketing site plus a role-based CRM and candidate portal. Built with Next.js App Router, Supabase, and Framer Motion + Lenis for the animated UI.

## Public site

- `/` home — hero, services, stats, process, inquiry form
- `/services`, `/services/[slug]` — service catalog and detail
- `/about`, `/approach`
- `/contact` — inquiry form → `/api/inquiries` → `submit_inquiry` RPC

Content lives in `lib/site.ts`. The service catalog reads from Supabase and falls back to `lib/site.ts#fallbackServices` until the database is wired, so the public site renders without credentials.

## CRM (role-based)

Roles: `super_admin`, `admin`, `user` (candidate). Access is enforced in the UI and in the database (RLS + security-definer RPCs).

- `/crm` — dashboard metrics (admin + super admin)
- `/crm/leads` — lead queue: claim → contacted → qualified → closed, enroll qualified candidates
- `/crm/enrollments` — manage engagement status and next actions
- `/crm/content` — service catalog editor (super admin)
- `/crm/users` — accounts, roles, activate/deactivate (super admin)
- `/crm/audit` — read-only audit log (super admin)
- `/portal` — candidate view of their enrollments (user)

## Local setup

Requires Node.js 24. Run `npm install`, copy `.env.example` to `.env.local`, and fill in values from a Supabase project. Apply both migrations in `supabase/migrations/` (initial, then CRM) via the Supabase CLI or SQL editor. Run `npm run check` and `npm run build` before `npm run dev`.

Disable self-signup in Supabase Auth for invite-only operation. Provision test accounts with verified emails through the Supabase Auth dashboard; the trigger creates a matching `public.profiles` row. Promote your first staff account by updating `public.profiles.role` for its Auth user UUID. Keep the secret key server-side.

## Workflow

Super Admin publishes services under `/crm/content` and manages accounts under `/crm/users`. Staff claim leads and advance them. A qualified lead with a selected service and a verified candidate account at the same email can be enrolled; the candidate then sees it in `/portal`.
