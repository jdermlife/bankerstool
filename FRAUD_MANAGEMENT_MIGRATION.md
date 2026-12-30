# Fraud Management migration audit

## Scope and evidence

All 22 links from the previous FraudGuard menu returned HTTP 200. The source paths below are relative to https://ai.quantech.international/frontend/. The audit inspected the HTML and shared FraudGuardApp, HeatmapModule and SidebarModule scripts as text. It did not sign in to the external application, submit data, or execute external scripts.

All 22 documents shared the Risk Heatmap title. Twelve contained page-specific controls or data. The ten remaining documents had an empty main content area. Nine of those ten were byte-identical. Training had a stray text prefix. The shared scripts included examples, random values and commented API requests. The audit found no working production contract for remote fraud decisions, model training or payment execution.

## Internal routes

Each route below starts with `/fraud-management/`. The original dashboard, case-review query URLs and suite overview remain available.

| Source path | Route | Delivered behavior |
|---|---|---|
| MonitoringAnalytics/riskheatmap.html | risk-heatmap | Select dimensions and a metric, inspect a cell and export the matrix. Flagged or blocked share is labeled as such. |
| CaseManagement/caseHistory.html | case-history | Search, filter, save searches, export and reopen local cases. History shows latest outcomes at transaction time, not a historical audit ledger. |
| CaseManagement/templates.html | investigation-templates | Edit templates, review checklists, record notes and export. |
| CaseManagement/automation.html | workflow-automation | Configure and test workflows against demo cases. No external dispatch. |
| TransactionAnalysis/batch.html | batch-processing | Validate CSV, JSON, XML and manual data, preview scores and confirm import. Limit of 500 USD rows and 1 MiB per file. |
| TransactionAnalysis/behavioral.html | behavioral-analysis | Analyze activity and country patterns by customer and time period. |
| TransactionAnalysis/network.html | entity-network | Explore links among entities, inspect transactions and export. No coordinates or investigation assignment service assumed. |
| Configuration/rulesEngine.html | rules-engine | Create, edit and test simulation rules and inspect overlap. |
| Configuration/riskModels.html | risk-models | Compare cutoffs against recorded scores. No external inference or training service. |
| Configuration/thresholds.html | thresholds | Validate and preview thresholds using local USD values. |
| Configuration/watchlists.html | watchlists | Manage lists and entries, import, export and review matches. No sanctions feed or live blocking. |
| Configuration/whitelists.html | merchant-whitelists | Reuse list management for merchant review. No production exemptions. |

## Internal alternatives for empty source pages

| Source path | Route | Delivered behavior |
|---|---|---|
| Reporting/briefings.html | executive-briefings | Filter portfolio totals and print or export a briefing. |
| Reporting/export.html | data-export | Filter and export local cases. Customer and merchant fields are opt-in. |
| Admin/system.html | system-configuration | Set the default reporting period in a personal draft. |
| Admin/api.html | api-integration | Run the existing backend availability check. No credential or connector provisioning. |
| Admin/retention.html | retention | Show local case and draft lifetimes with a link to support. No deletion policy override. |
| Support/help.html | help | Search and open fraud tools. |
| Support/docs.html | documentation | In-app workflow guide. |
| Support/training.html | training | Guided investigation and knowledge check. |
| Support/contact.html | contact | Reuse the existing Support page. |
| Support/releases.html | release-notes | Describe the local migration and limitations. |

## Trust boundaries

- The module uses the existing admin route guard. The server also requires an administrator for the new `fraud-simulation` autosave scope. The existing draft service enforces owner isolation, revision checks and expiration. No database schema change is required.
- Treat all entries as fictional. Cases, including supplied countries and IP fields, remain in the existing per-user browser store. Browser storage is not a secure banking record system. Personal configuration drafts can sync to the server. The application does not import records from the reference site.
- Batch and manual entry share the same existing evaluator. Simulations do not alter credit decisions, live thresholds, real accounts or payments. CSV exports quote cells and neutralize formula prefixes. The new tools contain no third-party scripts or external frames.
- Review in staging with representative accounts and native devices before production. Confirm governance for retention, real transaction data, audit trails and integrations before enabling any production banking workflow.

## Regression evidence

TypeScript, changed-file lint, Vite production bundling and the 22 internal route checks passed. The backend draft tests include non-admin denials and cross-admin isolation. Android and iOS Capacitor copy checks produced identical FraudGuard asset hashes to the web build. Copy checks do not exercise a device.

The full frontend run recorded 499 passed and 40 failed. Backend pytest recorded 262 passed, 13 failed and 7 skipped. The failed test names matched the earlier application audit. Deployment was withheld. Re-run both full suites and the native release checks after resolving these failures.
