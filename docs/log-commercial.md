# Commercial CRM work log, 19 December 2026

Claude had created the three screens, their server actions and migrations. Codex reviewed the files and made these local changes.

- In supabase/migrations/202612190007_credits.sql, removed direct staff wallet and ledger mutations, rejected zero adjustments, constrained ledger balances and protected ledger history from cascading wallet deletion. The existing adjustment function locks each wallet and writes the balance and ledger in one transaction.
- In 202612190008_bd.sql, added an audited update_lead_contact function matching both contact and lead ID. Under app/(workspace)/crm/bd, page.tsx and actions.ts now support editing contacts, email validation, blank scores and direct moves between all stages. Lost leads no longer need to pass through Won.
- In 202612190009_company_pages.sql, separated anonymous publication policies from staff role checks and required a published parent page for public reviews. Anonymous reads exclude staff IDs. Under crm/company-pages, actions.ts and page.tsx validate HTTP(S) websites.
- All three migrations restrict writes to staff-checked functions. All three page.tsx files now report read failures instead of displaying false empty states.

## Checks and follow-up

All six route files passed a TypeScript transpilation check. A local script checked the nine RPC names against server actions and execute revocations. No remote changes. These checks do not test SQL execution or authenticated flows.

Next, test concurrent debits, unauthorized table writes, contact edits and draft/review visibility against a disposable local PostgreSQL instance. The user chose to keep migrations local. The UI still caps wallets at 200, ledger entries at 100, leads and reviews at 500 each. Public company route and payment processing are outside this batch.
