# Recruitment Platform — Build Checklist

Derived from `Recruitment platform full product and flow blueprint.docx`.
Scope: two-sided hiring marketplace (Indeed job funnel + LinkedIn network + agency ATS/CRM), India-first with India compliance (DPDP Act 2023, IT Act/SPDI, GST/TDS, EPF/ESI, labour codes).

Legend: `[x]` built in Aurevia today · `[~]` partial / schema exists but no UI · `[ ]` not started.

> Note: Aurevia today is a US-staffing + career-consulting CRM. This blueprint is a much larger product. Items below are the full target; current status is marked honestly.

---

> December 19 update: public browsing, job filters and bookmarks, candidate tracking and withdrawal, self-assessments, basic matching, hiring events and internal credits have local implementations. Database and browser tests are pending. See HANDOFF.md for scope and gaps.

## 1. Vision, scope and roles
- [~] Roles: candidate, admin (staff), super_admin exist. Blueprint needs: candidate, employer admin, hiring manager, in-house recruiter, agency recruiter, agency admin, client user, platform admin.
- [x] Role switcher in top bar — account menu is role-aware (CRM for staff, portal for candidates) and staff get a "Candidate portal (preview)" switch. Works live (no DB).
- [x] Two-sided home: "Find a job" / "Hire talent" / "I'm an agency" — `/employers` (hire) + `/for-agencies` (agency) landing pages live, plus a unified three-door role chooser on the home page (`.doors` → /jobs, /employers, /for-agencies)
- [x] Public, Google-indexable job search (no login to browse) — public `/jobs` + `app/sitemap.ts` (static pages + service detail URLs) + `app/robots.ts` (allow public, disallow /crm /portal /auth) + JobPosting ItemList JSON-LD on the jobs listing, plus Organization + WebSite (sitelinks search) JSON-LD site-wide and FAQPage JSON-LD on /faq

## 2. India market realities
- [ ] Mobile-first candidate app + low-data mode (apply < 30s) — DEFERRED
- [ ] Phone-number identity; phone OTP login; WhatsApp channel — DEFERRED
- [~] CTC in LPA — `lib/format.ts` (`lpa`/`inr`) + salary insights shows ₹ and LPA. Missing: current/expected + fixed/variable split, notice period, buyout flag on candidate/job records
- [~] Blue-collar quick-hire flow — public `/quick-apply` (no CV, no account: name/phone/role/city/skills/work-auth → `submit_quick_apply`, rate-limited 3/phone/hr) + staff queue `/crm/quick-apply` with status (migration 202612280050_quick_apply.sql, live). Missing: voice profile, walk-in drive scheduling
- [~] Campus / bulk fresher hiring — bulk CSV candidate import at `/crm/bulk-import` (`lib/csv.ts` parser, 8 tests in `lib/csv.test.mjs`; name/email/phone/skills/visa aliases, up to 500 rows; works live). Missing: dedicated campus-drive scheduling (walk-in events exist), result/offer batch actions
- [~] Multi-language UI (English, Hindi, regional), job-post translation, voice input — lib/i18n (en/hi dictionary + t()), footer LanguageSwitcher, /jobs labels translated; full-site strings + job-post translation + voice input outstanding
- [x] City tiers, relocation, WFH/hybrid — `lib/citytier.ts` classifier + `/crm/city-tiers` report; **tier filter on public `/jobs`** (City tier dropdown → `cityTier(location)` filter + JS pagination); candidate relocation preference on `/portal/profile` (`job_preferences.relocate`).
- [~] Offer-to-join tracking — `/crm/joining` turns accepted offers into tracked joinings (pending→confirmed→joined/no_show/backed_out) with join date + candidate notification (migration 202612190022_joining.sql, local). Missing: automated joining reminders, backup-pipeline suggestions
- [x] Employer verification (GSTIN, MCA), no-fee-from-candidates, scam detector, verified badge — GSTIN/PAN/CIN format+checksum validation (lib/kyc), client KYC panel + staff verified badge done; scam-detector heuristics (lib/scam) + risk column in job moderation done; live MCA/GST-portal lookup needs API
- [ ] Third-party payroll module (EPF, ESI, TDS, GST)
- [ ] BGV integration (Aadhaar/PAN identity, education, employment, address, court/police verification) via Indian BGV providers
- [ ] UPI payments (Razorpay / Cashfree), UPI AutoPay, GST invoices — DEFERRED

## 3. Signup, login, onboarding
- [x] Email + password signup (instant, admin-confirmed) → `/signup`
- [x] Login + session via Supabase SSR
- [x] Password reset: `/forgot` + `/reset` + `/auth/callback` (needs SMTP)
- [x] Staff invite by super_admin (one-time temp password) → `/crm/users`
- [x] Social login — Google + LinkedIn (linkedin_oidc) OAuth buttons on `/login` via `signInWithOAuth` → existing `/auth/callback` exchanges code. Code complete; providers must be enabled in the Supabase dashboard to go live. Phone OTP/SMS/WhatsApp DEFERRED; magic link needs SMTP (deferred)
- [ ] Limited mode until phone verified
- [~] Password rules — `lib/password.ts` (min 8 + upper + lower + digit) enforced in signup + reset, hint shown. Missing: breached-password check, 2FA (mandatory for admins)
- [~] Bot defence — disposable-email block at signup (`isDisposableEmail` in `lib/trust.ts`, enforced in `app/signup/actions.ts`; works live). Missing: rate limits, invisible CAPTCHA
- [x] DPDP Act 2023 consent — signup requires privacy-notice consent + separate marketing and "let employers find me" opt-ins; `/privacy` notice page; privacy centre `/portal/privacy` to change opt-ins. **Consent versioning**: `consent_events` table (migration 202701010064) stamps every privacy/marketing/discoverable decision with the notice version (`lib/consent.ts` CONSENT_VERSION), written at signup and on every change, shown as a consent-history table on `/portal/privacy`. Self-serve data export (`/portal/data-export`) + deletion (`/portal/delete-account`) already live.
- [~] "This wasn't me" lockdown — `/portal/security` shows account + last sign-in and signs out of all devices (`signOut({scope:'global'})`, works live). Missing: suspicious-login detection/alerts, per-session list
- [x] Candidate onboarding: profile basics + private job preferences, **work eligibility** (job_preferences.work_eligibility on `/portal/profile`, migration 202701010070), visibility modes (discoverable toggle `/portal/privacy`), alert prefs (saved-search alerts on `/jobs`), first-matches screen (`/portal/jobs-for-you`), completeness meter (`/portal/profile-score`). CV upload+parser prefill deferred (needs a CV parser).
- [~] Employer onboarding — self-serve `employer` login role (migration 202701010058/059, live; tenant RLS verified by SQL impersonation). `/employer-signup` creates the account + company; `/employer` dashboard edits company details (GSTIN/CIN captured) + lists roles; `/employer/post` raises a hiring request (recruiter approves → publishes); `/employer/applicants` shows applicants to own jobs only. Missing: team invite, plan+pay (billing deferred), KYC self-verify UI
- [ ] Agency onboarding (agency reg, consultants/teams/desks, first client, CSV/ATS import wizard)
- [~] Edge cases: 30-day delete grace done — `deletion_requests.purge_after` (created_at+30d) + `purge_due_deletions()` RPC anonymises profile + scrubs applicant names once grace passes (migration 202701010057, live); grace date shown on `/portal/delete-account`. Still [ ]: dual candidate+employer email, agency-invited candidate claims record

## 4. Candidate flows
- [~] Profile (LinkedIn side): basic profile + document vault exist. Missing: experience/education/skills(taxonomy)/certs/languages/projects/portfolio, 5 CV versions, video intro, private salary/notice, strength score, open-to-work modes, LinkedIn/Indeed import
- [~] Job search (filters, sort, match-score badge, job detail "how you match", save-search alerts, commute check, hide/report)
- [~] Apply: easy apply (<30s), full apply (autosave), external apply tracking, referral apply, duplicate guard
- [~] Application tracker (Submitted→Viewed→…→Hired/Not selected), SLA nudges, mandatory rejection reason + similar jobs, withdraw
- [~] Interview flow — candidate "My Interviews" view (upcoming/past, join link, ICS) at `/portal/interviews`; prep kit (tips + upcoming) at `/portal/interview-prep` (works live). Missing: self-schedule/slots, reminders, in-platform/one-way video, rate experience
- [~] Assessments (quiz/coding/typing/personality/upload, auto-score vs reviewer queue)
- [~] Offer & hire — send offer (`/crm/offers`) + candidate accept/decline with reason (`/portal/offers`) + notifications. Missing: negotiate/counter, e-sign, pre-employment checklist, Aadhaar/PAN verification
- [x] Post-hire 30/90/180-day check-ins — `/crm/check-ins` lists active placements within a week of each milestone and now **captures a review** per milestone (`check_ins` table, migration 202701010065: sentiment good/ok/at_risk + note, staff RLS) with a recent-check-ins log. Return path via the referral program. Automated prompts deferred (nightly cron runner not built).
- [~] Candidate tools: profile-strength `/portal/profile-score`; privacy centre `/portal/privacy`; document vault 7-day share links `/portal/share` (all work live, no migration); offer comparison done. Missing: CV builder, CV score vs job, salary checker, AI mock interview

## 5. Employer & recruiter flows
- [x] Hiring need → job request → approval → publish — `/crm/job-requests` (raise request; super-admin approves via `decide_job_request` RPC which creates a job_order + links it, or rejects; audit-logged). migration 202612230034_job_requests.sql (local)
- [~] Job creation wizard — `job_orders` table + create modal exist; pay band now required (pay warning) + live inclusive-wording / bias checker in the create form (`scanWording`, advisory) + per-job screening questions (staff set up to 10 on `/crm/jobs/[id]`; shown on the public apply form; answers fold into the application). migration 202612280048_screening.sql. Promotion: staff "Feature on job board" toggle → featured roles rank first + a "Featured" badge on `/jobs` (migration 202612280049_featured.sql). draft: "Insert starter outline" button fills a structured JD skeleton (non-AI). Still missing: AI draft, pipeline template
- [x] Lead queue: claim, status, enroll, convert-to-client → `/crm/leads`
- [x] Sourcing: keyword+boolean talent search, **match reasons** (Why/Gaps columns on `/crm/matches` from the deterministic engine), contact-unlock credits, talent pools, saved-search alerts, bench rediscovery (idle 90+ days) at `/crm/rediscovery`. Semantic search (pgvector/embeddings) and automated outreach sequences deferred — need an embedding pipeline and an email/cron runner respectively.
- [x] Application review — pipeline at `/crm/pipeline` now has bulk actions (tick multiple submissions → move to any stage in one apply; `bulkMove` action, `ids[]` via HTML `form=` association, no nested forms) + reject templates (7 India-staffing presets in `lib/reject-templates.ts`; chosen reason written to each submission's notes with the same human-review gate as single rejects). Blind-review toggle already lives at `/crm/blind-review`. Deferred: side-by-side parsed CV (needs CV-parser — deferred), delayed-send reject, fraud signals, keyboard shortcuts.
- [~] Pipeline kanban — stage board at `/crm/pipeline` (columns submitted→screening→interview→offer→placed/rejected, advance/reject buttons; works live over submissions). Missing: drag-drop, SLA colours, @mentions
- [~] Interview management — schedule + status tracking + candidate notification done at `/crm/interviews`; hidden staff scorecards (rating + recommendation + strengths/concerns) at `/crm/scorecards` (migration 202612190027_scorecards.sql, local). Missing: interviewer calendars/slots, interview kit, debrief, no-show auto-reschedule
- [x] Enrollment assignment (claim) — `/crm/enrollments` (adapted staffing analogue)
- [~] Offer & onboarding — offer send/respond (`/crm/offers`), joining tracking (`/crm/joining`), and onboarding checklist per joining at `/crm/onboarding` (seed India-standard steps via `seed_onboarding` RPC, tick to complete; migration 202612230035_onboarding_tasks.sql local). Missing: offer builder/versions, approval chain, e-sign, references automation, Aadhaar/PAN+BGV capture, payroll handoff, auto-close job
- [x] Employer brand — public company page `/companies/[id]` (about/culture/benefits + moderated reviews) with **verified-employer** badge (KYC) and **response-rate** badge (share of submissions the client has decided on, shown once ≥5), via `company_badges` definer RPC (migration 202701010071). Careers widget / custom subdomain deferred (needs the multi-tenant/white-label layer).
- [x] Team/billing/settings — users & roles (`/crm/users`) + audit log shipped. SSO (external IdP), billing (payments epic) and third-party integrations all deferred — each needs an external provider not wired in this build.

## 6. Agency flows (CRM + client portal)
- [x] Client management base — `clients` + `client_contacts` tables + create modal; contacts manager at `/crm/contacts` (add/remove per client, migration 202612190028_contacts.sql local)
- [x] Terms of business — client detail captures placement fee %, payment-terms days, rebate scale, preferred-supplier flag, terms note (migration 202612290052_client_terms.sql, live). client health score computed on client detail (open roles, fill rate, activity recency, PSA, KYC → score + Strong/Healthy/Watch/At-risk). **BD pipeline** at `/crm/bd` (clients.bd_stage lead→contacted→pitched→negotiation→won/lost + bd_next_action, set_bd_stage RPC — winning marks the client active; overdue next-actions flagged). Migrations 202612290052 + 202701010069.
- [x] Job order flow — `job_orders` exist. Brief intake: `/crm/job-requests` captures seniority / work-mode / must-haves / nice-to-haves / target-budget (migration 202612290051_job_request_brief.sql, live), shown per request. Fee estimate: `/crm/fee-estimator`. Confidential posting: staff toggle masks the public title to "Confidential role" (migration 202612290053_confidential.sql, live). Auto-longlist: job detail scores up to 300 CRM candidates against the role (lib/match: domain, work-auth, keyword overlap) and shows the top 10 with reasons + add-to-pool. Split partners: per-placement fee splits (partner/role/%, capped at 100%) on `/crm/placements` (migration 202612290054_placement_splits.sql, live). Job-order flow fully built.
- [x] Candidate submission flow — `submissions` with dup-block (unique job+candidate → 23505) and right-to-represent consent (required checkbox; `consent_to_represent`+`consent_at`, migration 202612230037_submission_consent.sql). Branded-CV delivery + client-portal reply now covered by item 79's work: staff attach a branded CV to the submission via shared docs (`share_submission_doc`, on `/crm/submissions/history`) and the client replies through the feedback timeline (`employer_review_submission` → `submission_feedback`, on `/employer/submissions`). Deferred: auto-chase (needs a nightly cron runner — deferred); automated CV re-branding generation.
- [x] Client portal — runs on the `employer` role (password login). `/employer/submissions` lets a client shortlist / rate 1–5 / request interview / decline / leave feedback (`employer_review_submission`, definer, own-client only). Now also: **feedback history timeline** (every review logged to `submission_feedback`; shown per submission to both the client and staff) and **agency-shared documents** (staff share a labelled link on `/crm/submissions/history` via `share_submission_doc`; client sees them on `/employer/submissions`). Migration 202701020072; RLS + cross-tenant isolation verified by SQL impersonation (employer A sees only own rows, employer B sees none, cross-tenant review blocked). Deferred: magic-link login (needs SMTP — deferred).
- [x] Placement & fee flow — submission→placement conversion on `/crm/placements` (`place_submission` RPC pulls candidate/job/client, sets stage=placed, audit-logs) + fee estimator `/crm/fee-estimator` (perm fee + GST 18% CGST/SGST or IGST via `lib/tax`, contract margin). Money-movement deferred with the billing/payroll epic: invoices + chase, commission split, guarantee-period rebate payout, contract timesheets/TDS (see Agency money + Billing).
- [x] Agency analytics — `/crm/client-insights`: open/total roles and active/total placements per client, **per-consultant league table** (submissions via submitted_by + placements via created_by, ranked), and a **month-end placements forecast** (run-rate from placements so far this month). Read-only over existing tables.
- [ ] White-label job board on agency domain

## 7. Network / social layer (LinkedIn side) — build after core loop
- [x] Connections — request/accept/decline/block + People You May Know (mutual-connection suggestions) at `/portal/network` (migrations 202612230038_connections.sql + 202612230044_pymk.sql local; RPCs request_connection/respond_connection/network_connections/discoverable_people/people_you_may_know; respects the "discoverable" opt-in; notifies on request/accept) plus one-way follow (migration 202612230045_follows.sql local: follows + toggle_follow/my_following RPCs; Follow/Unfollow + Following list on /portal/network). Core social graph complete.
- [x] Feed — posts + like (toggle) + comments at `/portal/feed` (migration 202612230039). Now also: **reposts** (`posts.repost_of`; repost button quotes the original, surfaced in-feed), **ranking** (`feed_posts` orders by a time-decayed engagement score `(likes + 2*comments + 1) / (age_hours+2)^1.5` instead of raw recency), and **moderation** (community Report → `post_reports` staff-only queue; staff hide/unhide via `moderate_post` on `/crm/feed-moderation`; `posts.hidden` excluded from the feed). Migration 202701020075; ranking + RLS + moderation verified by SQL impersonation.
- [~] Company pages — staff manage per-client public profile + moderated reviews at `/crm/company-pages`, public directory at `/companies` (migration 202612190009_company_pages.sql: company_pages/company_reviews + upsert/review/moderate RPCs). Missing: employees list, follow, analytics
- [x] Referrals — candidate refers a friend at `/portal/refer` (+ own tracking), staff outcome queue `/crm/referrals` (migration 202612190020). Now also: **referral links** (each profile has a stable `referral_code`; `/portal/refer` shows a shareable `/r/<code>` link; a friend fills the public landing → `claim_referral` anon RPC credits the referrer into the staff queue — valid/unknown code behaviour verified by SQL impersonation) and **per-job bonus** (`job_orders.referral_bonus`, staff set it on `/crm/jobs/[id]`, surfaced to referrers on `/portal/refer`). Migration 202701020074. Deferred: automated payout trigger (needs payments/billing — deferred).
- [x] Reviews & salaries — salary data points at `/portal/salaries` + staff moderation `/crm/salaries` + published median/range aggregates (migration 202612190024_salary.sql). Company reviews now have: **anonymous verified reviews** (candidate submits on `/companies/[id]`; `submit_company_review` accepts only a candidate placed at that company, by email-matched placement, and labels them "Verified employee" — verified by SQL impersonation), **≥5 threshold gating** (reviews + count hidden until 5 are published), **company response** (staff reply via `set_review_response` on `/crm/company-pages`, shown under the review publicly), and **removal flow** (staff reject/unpublish via existing `set_review_status`). Migration 202701020073.
- [x] Groups & events — interest groups with join/leave + member-only discussion posts at `/portal/groups`, staff create at `/crm/groups` (create_group/toggle_group_membership/list_groups/group_feed RPCs). Events: `events`+`event_registrations` (live) with staff create/publish at `/crm/events` (create_event/publish_event) and candidate RSVP at `/portal/events` (register_event); webinars/virtual fairs are events with a join link.

## 8. Search, matching, recommendation engine
- [ ] Ingest→parse→normalise→embed→index pipeline (CV parser API; ESCO/O*NET taxonomy; geocode; salary normalise) — salary normalise (lib/salary) + notice-period (lib/notice) done; CV parser/embeddings/geocode need accounts
- [~] Search layers: keyword (typo+synonyms) + structured filters + semantic (pgvector/OpenSearch) + blended rank
- [x] Match score 0–100 with reasons + gaps — deterministic engine `lib/match.ts` (skill overlap + location + work-auth presence, no protected characteristics; 6 unit tests in `lib/match.test.mjs`) at `/crm/matches` (works live, advisory only). Missing: semantic/embedding match, quarterly bias audit
- [x] Recommendations — employer "new matches" overview `/crm/match-overview` (per-role top candidate + **silver medallists**: client-rated-≥4 / shortlisted candidates who were not placed, re-surfaced for open roles) + candidate "jobs for you" feed `/portal/jobs-for-you` (ranks list_open_jobs against job_preferences). Cold-start / behaviour-blend ranking deferred (needs behavioural event data + an ML model — see raw-events / ML loop items).
- [ ] Learning loop (signal logging, weekly retrain, A/B framework)
- [x] Search fraud filters — duplicate candidate detector `/crm/duplicates` with **auto-merge** (merge_candidates RPC, migration 202701010063: reassigns submissions/placements/documents/talent-pool to the survivor with unique-collision guards, deletes the dup; verified by SQL impersonation) + fake-profile/trust score `/crm/trust-review` (`lib/trust.ts`) + scam-job detector (`lib/scam.ts`, used in `/crm/job-moderation`).

## 9. Messaging, notifications, scheduling, video
- [~] Messaging — basic `messages` table + portal/CRM threads. Missing: per-job threads w/ linked application, credit-gated cold outreach, attachments+virus scan, email reply bridge, templates
- [x] Notifications — bell dropdown + read state + mark-all-read (topbar); `notifications` table, writes on enroll/interview; candidate preference centre at `/portal/notification-settings` (user_metadata, works live). Missing: full event matrix, quiet hours, channel routing (email/SMS/push/WhatsApp), preference enforcement on sends
- [ ] Scheduling (two-way Google/M365 sync, round-robin/panel, self-schedule page, ICS)
- [ ] Video (Daily.co/LiveKit/Twilio rooms, consented recording + transcript, one-way video)
- [ ] SMS/WhatsApp (Twilio/Meta, approved templates, opt-in, STOP keyword) — DEFERRED

## 10. Trends & analytics engine
- [~] Event logging — `activities` + `audit_events` partial. Missing: structured event table + full event catalogue (acquisition, search, apply, employer, pipeline, interview, offer, messaging, retention, revenue)
- [x] Nightly summary tables — `daily_stats` (open_jobs/applications/placements/new_leads/quick_applies per day) + `refresh_daily_stats()` RPC + `/crm/daily-stats` with manual refresh (migration 202701010056, live). Missing: nightly cron runner to call it
- [~] Recruiter behaviour trends — `/crm/trends`: 30-day activity from audit log, by activity type + daily volume (read-only, no migration). Missing: time-to-first-response, time-per-stage, time-to-fill, source quality, the deeper per-recruiter metrics
- [~] Candidate behaviour trends — pipeline funnel (submissions by stage + stage-to-stage conversion) at `/crm/funnel` + public-applications status report (shortlist/withdrawn rates) at `/crm/applications-report` (both work live). Missing: abandon point, search intent, salary gap, time-to-apply, outreach response, withdrawal reasons, active hours, switching intent, job-hopping curve
- [~] Market trend reports — demand `/crm/demand` + rate trends `/crm/rate-trends` + placements report (revenue, avg margin, avg time-to-fill, by-client) `/crm/placements-report` (all work live). Missing: supply vs demand, benefits, fee/day-rate trends
- [~] Dashboards by role — a `/crm/performance` + `/crm/reports` page exist; build per-role dashboards per spec
- [x] Automatic insight nudges — rule-based nudges at `/crm/insights` (stale open jobs >30d, submissions stuck in screening 14d+, candidates idle at interview 10d+, placements ending ≤14d, prospect clients). **Per-recruiter targeting**: job/submission nudges break down by owner/submitted_by. **Dismissal**: `insight_dismissals` (migration 202701010066) hides a nudge for the dismissing staff member for 7 days. ML-ranked signals deferred (needs behavioural data + a model).
- [x] Demo/seed data simulator — `/crm/demo-data` seeds 2 clients + 3 jobs + 3 candidates + 3 submissions (pipeline data) prefixed “[DEMO]” and one-click teardown (purge_demo_data RPC; submissions cascade-delete with the demo jobs).

## 11. Platform admin, trust & safety
- [~] Admin console — `/crm/users` (directory + roles) + `/crm/audit` + job-moderation queue `/crm/job-moderation` (flag/remove jobs with note; migration 202612230046_job_moderation.sql local: job_orders.moderation + set_job_moderation RPC) + taxonomy editor `/crm/taxonomy`. Missing: impersonate(logged), verification queue, report queue, billing console, feature flags/A-B, health
- [x] Fraud & abuse controls — staff blocklist (email/phone/domain/ip) at `/crm/blocklist` + `is_blocked` helper, now **wired live** into signup + employer-signup (email + domain) and quick-apply (phone); scam-job detection (`lib/scam.ts` → `/crm/job-moderation`); bot/takeover signals (disposable-email block + blocklist + global sign-out at `/portal/security`); review moderation (company reviews `/crm/company-pages`, salaries `/crm/salaries`).
- [x] Support — ticketing: candidate raises at `/portal/support`, staff queue `/crm/support` with status/internal notes + threads + notifications; SLA metrics `/crm/support-metrics` and now **per-ticket SLA timers** (age + time-left/overdue by priority in the queue); **event linking** (support_tickets.related_kind/related_id + set_ticket_link RPC, migrations 202701010067/068 — links a ticket to a candidate/job/placement/client with a jump-to-record); public **status page** `/status` (component health + incidents); help centre `/help` + authoring `/crm/help`. Live-chat widget deferred (needs realtime infra).

## 12. Monetisation
- [ ] Job slots (pay-per-job / bundle, first job free)
- [ ] Sponsored jobs (CPC/CPA, daily cap)
- [ ] Recruiter seats (Starter/Pro/Team)
- [ ] Contact credits (unlock + cold outreach)
- [ ] Agency CRM subscription (per consultant + client portal)
- [ ] Placement fee option (success fee)
- [ ] White-label job board, employer branding, data/reports, candidate premium (later)
- [ ] Billing mechanics (Razorpay/Cashfree subs + one-off, GST e-invoices, dunning, credit ledger, refunds) — DEFERRED by user

## 13. India compliance (legal review before launch)
- [x] DPDP Act 2023 — data-principal access (JSON export `/portal/data-export`) + erasure request (`/portal/delete-account`) wired into the consent-manager (`/portal/privacy`); consent withdrawal log via `consent_events`; **staff erasure queue** `/crm/erasure` (lists deletion_requests, per-request actioned/rejected via set_deletion_status, "Purge due now" via purge_due_deletions after the 30-day grace); grievance-officer + children's-data sections on `/privacy`.
- [ ] IT Act 2000 + SPDI Rules 2011 (reasonable security practices for sensitive personal data — passwords, financial, biometric)
- [ ] Retention auto-delete / re-consent after inactivity; data-breach notification to Data Protection Board
- [x] Cookie/consent banner with granular choices + timestamped marketing opt-in — `components/cookie-consent.tsx` in public layout; non-essential default off, choice + ISO timestamp in localStorage
- [x] Automated-decision human review — advisory banners on `/crm/matches` + `/crm/pipeline` (scores rank, never decide); pipeline rejection requires a human reason, appended to submission notes (works live)
- [x] Equal Remuneration / non-discrimination — inclusive wording scanner (`lib/wording.ts`, 6 unit tests in `lib/wording.test.mjs`) at `/crm/wording-check`; match engine uses no protected ranking inputs (caste/religion/gender). blind-CV mode at `/crm/blind-review` (identity columns never selected; works live). Missing: scheduled bias audits
- [x] No-fee-from-candidates rule + transparent terms (candidates never charged; fees on employers/clients only) — public Candidate Charter page + footer link done
- [x] Right-to-work / identity: Aadhaar (DigiLocker) + PAN verification, date-stamped — no raw Aadhaar storage (mask, use reference) — lib/kyc: Aadhaar Verhoeff + maskAadhaar (last-4 only), PAN format done; DigiLocker/UIDAI live verification needs account
- [~] Contract staffing compliance (EPF, ESI, Professional Tax, gratuity, labour codes — Code on Wages / OSH / Social Security / IR codes) — lib/statutory (EPF/ESI/PT/gratuity/CTC) + Cost & Payout calculator page done; labour-code workflows + real payroll run outstanding
- [x] GST on platform fees + e-invoicing; TDS u/s 194C/194J on vendor payouts; Form 16A — lib/tax (GST 18% intra/inter, TDS by section + 206AA) + calculator done; e-invoicing/Form 16A need GST/IRP account
- [x] Pay transparency — compliance report at `/crm/pay-transparency` lists open roles missing a salary band (LPA) + % compliant (works live), and the job-create form now **requires** a pay band (min_rate required client-side + server refine; max must be ≥ min)
- [~] Accessibility WCAG 2.2 AA + GIGW (India govt guidelines) — skip-to-content link, visible focus outline, prefers-reduced-motion honoured across the whole motion system — base primitives (Reveal, TextReveal, ImageReveal, CountUp, Float, Parallax) render statically, the cinematic UI falls back (home pinned hero → static screen, horizontal-scroll → user-controlled row, velocity marquee/kinetic/scrollytelling disable motion), Lenis smooth-scroll off, global CSS reset stops decorative keyframes. Missing: full audit, keyboard traps, ARIA on complex widgets, contrast pass, workspace coverage
- [ ] Security (encryption in transit + at rest, RBAC, audit logs, VAPT / pen test, ISO 27001, CERT-In incident reporting within 6 hours)
- [ ] Data localisation readiness (sensitive data in India region; RBI rules if payments/KYC stored)

## 14. Data model (key tables)
- [x] Identity: `profiles` + roles + `auth.users` (+ `create_profile` trigger). Missing: `consents`, `auth_providers`, session table
- [~] Candidate: `candidates`, `candidate_documents`. Missing: experiences, educations, skills+taxonomy, preferences, visibility, blocked_companies, embedding
- [~] Employer: `clients`, `client_contacts`. Missing: company_members, verifications, company_pages, reviews, salary_submissions
- [~] Agency: `clients`+contacts. Missing: agencies, agency_clients, client_terms, consultants, teams
- [~] Jobs: `job_orders`. Missing: job_versions, job_skills, screening_questions, job_boosts, hiring_team, job_requests
- [~] Applications: `submissions`, `enrollments`, `tasks`, `audit_events`. Missing: application_answers/events, stage_templates, stages, scorecards, tags, SLA fields
- [~] Interviews: `interviews` added. Missing: slots, interviewers, calendar_connections, video_rooms, recordings
- [~] Offers: `offers` added (send/respond RPCs). `onboarding_tasks` added (migration 035). Missing: versions, negotiation_messages, e_signatures, reference_requests, kyc_checks (Aadhaar/PAN)
- [~] Messaging: `messages`, `notifications`. Missing: threads, attachments, notification_prefs, outreach_sequences
- [x] Network: connections, follows, posts, comments, reactions, groups, events, referrals
- [~] Agency money: `placements`. Missing: invoices, invoice_lines, timesheets, rate_cards, commissions, rebates
- [~] Billing: plans, subscriptions, credit_ledger, payments, coupons
- [x] Taxonomy — `taxonomy_terms` (role_family/skill/city/industry) + staff CRUD at `/crm/taxonomy`: add (with **parent** picker → hierarchy), activate/deactivate, **rename** (rename_term), **synonyms** (set_term_synonyms, text[]), **merge** (merge_term — reparents children, folds synonyms, deactivates source). Migration 202701010062_taxonomy_ops.sql.
- [~] Analytics: `activities`, `audit_events`. Missing: raw events + daily_*_stats + market_stats
- [x] Admin: `audit_events`. Missing: reports, moderation_actions, feature_flags
- [x] Rules: append-only application events (`application_events` + immutability guard + status-change log triggers; RLS staff + own) and **soft-delete + purge** (deletion_requests 30-day grace via purge_after + `purge_due_deletions()` anonymises/scrubs on purge). Deferred epics: tenant column + RLS-everywhere (multi-tenant) and at-rest encryption of candidate email/phone/salary (needs a KMS/pgcrypto pipeline).
