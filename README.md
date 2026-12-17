# UAE Job Hunter | n8n automation

A self-hosted, scheduled job-discovery pipeline for IT support, infrastructure, networking and DevOps roles in the United Arab Emirates. It turns job-alert emails and a public recruiting API into ranked Telegram digests, with persistent notification history and failure alerts.

**v1.0.0 portfolio snapshot** | n8n core nodes · JavaScript · Docker-hosted deployment · Gmail OAuth · Telegram Bot API · n8n Data Tables

![Workflow canvas from a successful manual run](docs/images/workflow-canvas.png)

*Actual workflow canvas, cropped to exclude browser and account details. The disconnected Naukrigulf inspection node is a work in progress.*

## Problem and solution

Job alerts arrive from multiple platforms, often contain repeated or unsuitable roles, and vary in completeness. This workflow normalizes the incoming records, applies configurable location, freshness, salary and role filters, ranks the remaining jobs and sends a limited daily digest. It does not automatically apply for jobs.

## Architecture

```mermaid
flowchart TD
    S[Daily schedule: 08:00 Dubai] --> C[Search configuration]
    C --> G[Gmail job alert retrieval]
    C --> A[SmartRecruiters public postings API]
    G --> P[Normalize email records]
    P --> I[Indeed parser]
    P --> B[Bayt parser]
    P --> L[LinkedIn parser]
    A --> K[API parser]
    I --> M1[Append merge]
    B --> M1
    L --> M2[Append merge]
    K --> M2
    M1 --> M3[Final append merge]
    M2 --> M3
    M3 --> F[Location and freshness]
    F --> E[Salary and eligibility]
    E --> R[Role and evidence scoring]
    R --> D[Deduplicate candidates]
    D --> H[Read job history]
    H --> N[Exclude previously notified]
    N --> T[Format batched report]
    T --> TG[Telegram]
    TG --> V[Prepare confirmed records]
    V --> W[Upsert history]
    TG --> X[Detect delivery failures]
    X --> Y[Gmail backup alert]
    ET[Separate error workflow] --> Z[Telegram workflow error alert]
```

## Features and implementation

| Component | Implementation |
| --- | --- |
| Sources | Indeed, LinkedIn and Bayt job-alert emails; one SmartRecruiters company endpoint |
| Scheduling | Daily, 08:00 Asia/Dubai |
| Filtering | UAE locations, estimated 48-hour freshness, salary thresholds, selected title and eligibility exclusions |
| Ranking | Keyword and evidence-based scoring; employer preference signals; incomplete data explicitly flagged |
| Deduplication | Normalized title/company/location key, then persistent history lookup |
| Delivery | HTML Telegram digest, up to 20 selected jobs, four jobs per batch |
| Persistence | n8n Data Table upsert after confirmed Telegram response |
| Observability | Stage statistics, execution logs, Gmail backup alert and separate error workflow |

## Observed development test

One manual run of the original private workflow collected **163 vacancies** from four sources. The pipeline retained 91 after location/freshness filtering, 81 after salary/eligibility filtering, and 18 possible matches after role scoring and deduplication. Six Telegram batches were delivered. All 18 history records were read back, and a repeat history check excluded all 18.

These are historical test results, not a promise of daily volume or a benchmark. The public template uses a generic candidate profile, so scoring results can differ.

## Getting started

1. Have a running self-hosted n8n installation and a Telegram bot.
2. Follow [installation and configuration](docs/SETUP.md) to import the two inactive workflow templates, set credentials and create the history table.
3. Follow [testing](docs/TESTING.md) before publishing.
4. Review [security and operations](docs/OPERATIONS.md) for backups, troubleshooting and limitations.

```bash
node --test tests/workflows.test.cjs
```

The included GitHub Actions workflow runs offline tests against the exported JavaScript and checks the workflow graph. It does not deploy n8n or use live credentials.

## Repository layout

```text
workflows/       Importable, sanitized n8n JSON templates
docs/            Setup, operations, testing and cropped screenshot
tests/           Offline synthetic-fixture tests
.github/         CI validation workflow
```

## Status and limitations

- The original private workflow was published and manually exercised. Its first scheduled execution and actual failure recovery were not yet verified at the time of export.
- Naukrigulf email retrieval is configured, but vacancy extraction is not implemented. The inspection node is disconnected.
- Email parsers depend on provider formatting. Salary, posting age, eligibility and experience requirements can be incomplete or inaccurate. Scores are heuristics, not probabilities of being hired; senior roles may pass the current broad title filter.
- The public API covers one company, not the UAE government job market. Employer classifications are signals, not verified employment relationships.
- Unknown posting dates and salaries are retained and flagged. A title/company/location key can merge distinct vacancies or miss duplicates with different spellings. Network failures or concurrent runs can still cause duplicates.
- The public templates are sanitized exports; they have not been imported into or executed against a live n8n instance. Offline tests are separate from deployment validation.

No personal mailbox contents, credential secrets, job-history rows or private Telegram screenshots are included. No software license has been selected for this repository.
