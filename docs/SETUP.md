# Installation and configuration

## Prerequisites

- A self-hosted n8n instance with core Code, Gmail, Telegram, HTTP Request, Merge and Data Table nodes (the source export uses Data Table 1.1 and Gmail 2.2).
- Persistent n8n storage, network access to Gmail, Telegram and the public postings API.
- A Google account receiving job-alert emails and a Telegram bot created via BotFather. Start the bot chat before testing.
- An n8n-compatible Google OAuth web client with the Gmail API enabled. Use the exact redirect URL displayed by your own n8n credential editor. For a local installation, the source deployment used `http://localhost:5678/rest/oauth2-credential/callback` through an SSH tunnel. Never expose an unsecured n8n editor on the internet.

## Import

1. In n8n, create a workflow and use the workflow menu's import-from-file option to import `workflows/uae-job-hunter-v1.0.0-public.json`.
2. Import `workflows/uae-job-hunter-error-handler-v1.0.0-public.json` as a separate workflow.
3. Keep the main workflow unpublished until all tests pass. Both templates are exported inactive.

## Configure external connections

| Node | Required action |
| --- | --- |
| Retrieve Job Alert Emails | Select your Gmail OAuth credential. Create alerts for the desired roles in each supported job platform. |
| Send Delivery Failure Alert | Select the Gmail credential and replace `you@example.com` with your private alert mailbox. |
| Telegram Notification | Select your Telegram bot credential and replace `REPLACE_WITH_TELEGRAM_CHAT_ID` with your chat ID. |
| Send Workflow Error Alert (separate workflow) | Select the bot credential and enter your chat ID. |
| Government Contractor Jobs | Review the company-specific public API URL; replace only with a supported endpoint if needed. |

The Gmail query is `{from:linkedin.com from:indeed.com from:bayt.com from:naukrigulf.com} newer_than:2d`. Naukrigulf messages are collected but not converted to vacancies. Use a dedicated mailbox if practical; avoid exposing mail contents in screenshots or logs. Google OAuth Testing mode may expire refresh tokens after seven days. Use an appropriate supported OAuth configuration for your own account; the original deployment used Personal mode. Tokens can still be revoked or expire for other reasons.

## Create the history table

In your n8n project, create a Data Table named `Job Application History`. Add the columns below. The public template preserves the source table's exported schema (all strings, including score and timestamp); the score is a display value, and the timestamp is ISO 8601 text. This avoids a silent schema migration. A future typed schema migration should be tested separately.

| Column | Type |
| --- | --- |
| job_key | String |
| title | String |
| company | String |
| location | String |
| source | String |
| application_url | String |
| match_score | String |
| employer_category | String |
| salary_status | String |
| notified_at | String |
| application_status | String |

Select the new table in both `Retrieve Job History` and `Save Notified Jobs`. Confirm the upsert matches `job_key` with `{{ $json.job_key }}` and maps input fields automatically. Ensure Always Output Data is enabled on the read node. Do not add example rows to a live history table.

## Configure the search

Edit the raw JSON in `Job Search Configuration`. The public template uses a generic profile; replace its skills, certifications and experience with your own accurate data. Dates for experience entries use `YYYY-MM` and `Present` where applicable. Keep your personalized workflow private.

| Setting | Default |
| --- | --- |
| minimum_monthly_salary | 5000 AED |
| preferred_monthly_salary | 6000 AED |
| max_job_age_hours | 48 |
| max_daily_results | 20 |
| minimum_match_score | 65 |
| timezone | Asia/Dubai |

The weights are technical skills 30, professional experience 25, role alignment 15, education/certifications 10, location/eligibility 10 and salary 10. Missing evidence is excluded from the normalized match denominator and reflected in a separate evidence coverage score. Some configuration fields (education, employment types, nationality, notice period) are reserved profile metadata, not fully enforced rules. Changing the country or timezone also requires reviewing hard-coded parser, filter and formatter assumptions.

## Connect the error workflow and publish

1. Configure and publish the separate error handler if required by your n8n version.
2. In main workflow settings, select the imported handler under Error Workflow. The original instance-specific handler ID was removed from the public export.
3. Confirm v1 execution order and Asia/Dubai timezone. In Schedule Trigger confirm one day between triggers, 8 AM, minute 0.
4. Follow the testing checklist. Publish the main workflow only after successful tests, and verify the next scheduled run in Executions.

For the Docker host, maintain persistent volumes and backups. Do not use a second published copy of the workflow with the same schedule and destination.
