# Smart sourcing work log

19 December 2026. Added app/(workspace)/crm/sourcing/page.tsx, match.ts and match.test.mjs. Navigation is owned by the integration agent. No schema changes or remote writes.

Staff can rank eligible CRM candidates for one of the 200 newest open job orders with vacancies. A filtered submissions anti-join excludes previous submissions for this job. The server reads eligible records in batches of 500, ranks domain terms and presents 25 matches per page. Names, contact details, demographics and visa status do not affect points. Review reasons and follow the talent pool link to tag people manually.

Node 24 ran all three tests successfully using node "app/(workspace)/crm/sourcing/match.test.mjs". The isolated test runner encountered spawn EPERM. Direct execution succeeded. Verify anti-join behavior in a local Supabase fixture, including candidates submitted to other jobs. The talent pool depends on migration 010. Ranking is lexical and reads all eligible domains on each request. Consider indexed database ranking for large datasets and a searchable job selector beyond 200 orders.
Both sourcing files passed TypeScript transpilation. Project-wide tsc reported only generated .next/dev/types/validator.ts layout constraints for /companies. Regenerate matching Next route types before release.
