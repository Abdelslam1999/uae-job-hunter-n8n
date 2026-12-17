# Security, operations and troubleshooting

## Security boundary

- Store bot tokens and OAuth secrets only in n8n credentials or a secure secret store. Never commit raw credential exports, `.env` files, actual email bodies, personal job history, or links with tracking tokens.
- Restrict editor access to trusted users, use HTTPS or private access, and protect the n8n encryption key. Keep the host and n8n updated. Review execution retention because full email payloads may be stored in logs.
- The public JSON templates remove original credential bindings, private chat and mailbox identifiers, database IDs, instance metadata, pinned data and candidate-specific history. Public copies are inactive and need configuration.
- Email-derived links and descriptions are untrusted input. The formatter escapes display HTML and checks HTTPS syntax but does not validate every destination domain. Review links before clicking. No automatic applications are sent.

## Maintenance

Review daily execution results and check source counts for drops. Adjust email parsers when provider layouts change. Monitor OAuth permissions, disk usage and Data Table growth. History currently reads all rows on each run; consider bounded retention or indexed lookup when scaling, with a clear policy for repeated vacancies.

## Troubleshooting

| Symptom | Checks / action |
| --- | --- |
| Gmail authentication failed | Check client ID/secret pair, exact callback URL and consent; reconnect the credential. Never share secrets in logs. |
| Zero LinkedIn emails | Confirm daily alert delivery and primary mailbox match. Search Gmail directly. |
| Source counts fall to zero | Inspect raw email privately and compare formatting to parser assumptions. Alert creation confirmations are not job listings. |
| Merge runs twice | Verify the three two-input append merges and v1 execution order. Compare actual and reported source counts. |
| Empty history stops flow | Enable Always Output Data on Retrieve Job History. |
| Unknown database column | Match all column names exactly and reselect the correct table. |
| Telegram HTML or delivery error | Inspect error output, credentials, message length and chat ID. Check backup Gmail alert. |
| No new jobs | Normal when all qualifying matches already exist in history; verify source counts and freshness filters. |
| Daily run missing | Check Published status, timezone, Docker container health and Executions. |

## Backup and restore

Keep private workflow exports separately from this repository. Exports alone do not include the history table contents, stored credentials or n8n encryption key. Back up the actual n8n database and persistent volumes with an appropriate consistent database backup method, plus configuration and encryption key in encrypted private storage. Restore into an isolated instance before production recovery. Rebind credentials and table IDs if importing JSON to a new instance; link the error handler again. Avoid publishing the restored copy until the original is disabled.

## Reliability backlog

- Add Naukrigulf parsing after obtaining genuine alert fixtures.
- Validate real partial and total Telegram failures, automatic error workflow invocation and scheduled execution.
- Improve role seniority and experience checks, exact location validation, date precision and employer classification.
- Add source-specific pagination and failure isolation; currently an API or Gmail error can stop the main workflow.
- Improve tracking-link cleanup and destination validation, verify job age and salary from full postings, and add parser fixtures for additional email variants.
- Upsert may reset application status if an already-notified record is reprocessed; exact-once delivery is not guaranteed. A crash after Telegram accepts a message but before storage can cause duplicates.
- Review the Telegram error alert text expression with an actual Error Trigger payload. Errors in an unavailable host or Telegram outage cannot reliably be reported by that same service.
