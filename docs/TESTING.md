# Testing and verification

## Offline automated checks

Run `node --test tests/workflows.test.cjs` from the repository root with Node.js 22. The tests execute selected exported Code nodes in a small mock of n8n's input and node-reference APIs, using synthetic fixtures. They validate graph connections, inactive templates, privacy placeholders, freshness, salary, deduplication, history exclusion, report batching and delivery detection. They do not reproduce n8n's runtime, live APIs, item linking or OAuth.

## Manual deployment acceptance checklist

Use a test mailbox/chat and test history table. Do not rerun Telegram nodes against the same live data unless duplicate notifications are acceptable. Verify:

1. Gmail retrieves genuine alerts and each parser produces sensible titles, companies, locations and links. API retrieval returns an envelope even if no vacancies qualify.
2. Final Merge returns four source envelopes in one execution. Verify `total_received` equals the sum of actual jobs.
3. Review salary, age, role and eligibility filtering against several source records, including missing data.
4. Format the digest; test sending and check each batch on Telegram. Confirm only successfully delivered jobs enter the history table.
5. Read history back and rerun the exclusion node; already delivered keys should be excluded. Test the empty-history and no-new-jobs paths.
6. Test Gmail backup delivery using pinned synthetic data at Detect Delivery Failures, then remove all pinned data. Test actual Telegram failures in an isolated copy, and confirm failed jobs are not written to history.
7. Test the error handler with a deliberately failing scheduled test workflow, not the live job hunter. Check the notification and remove the test workflow.
8. Publish the configured workflow and verify a successful scheduled run at 08:00 Asia/Dubai. Confirm that the Windows browser can be closed while the host remains running.

## Historical private-instance results (16 December 2026)

| Test | Observed result |
| --- | --- |
| Source collection | Indeed 137, LinkedIn 10, Bayt 8, API 8 |
| Freshness filter | 72 rejected, 91 retained (10 dates unverified) |
| Salary/eligibility | 81 retained |
| Role matching | 18 possible matches, no strong matches |
| Telegram delivery | Six batches, 18 jobs |
| History storage and repeat lookup | 18 stored, 18 excluded on repeat check |
| Backup Gmail send | Successful simulated alert |
| End-to-end repeat | No-new-matches Telegram message received |
| Publish | Confirmed in editor |
| Automatic scheduled execution / real failures | Not yet verified at export |

The original run included a forwarded LinkedIn sample during development. The permanent Gmail filter subsequently excluded the forwarded sample. Results vary with incoming data and profile settings.
