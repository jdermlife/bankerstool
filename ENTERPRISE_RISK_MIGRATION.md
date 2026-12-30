# Enterprise Risk migration

## Application map

The [reference dashboard](https://ai.quantech.international/model/index.php) supplied a financial risk, model validation and compliance workspace. The suite continues to open `/modules/enterprise-risk`. It uses the signed-in application shell, account controls, role-filtered pages and sign-out handler. Existing `?report=` links still use the original module reports. The new workspace uses `?page=` links for its screens.

The audit read public HTML, the two model navigation fragments and the linked theme. It did not sign in to Quantech, execute its scripts or transfer any customer data. The reference application bundle and its credit parent link returned 404. Most embedded secondary screens contained a description and a loading message. The converted views use the available examples and local tools rather than suggesting those services are connected.

## Source and destination map

| Source under /model/ unless indicated | Destination or behavior |
|---|---|
| index.php | Unified dashboard, exposure chart, KPI and executive views, sample inventory, exception filters, reporting and export |
| cr_engine/dashboard.html and dashboard2.html | Consolidated credit dashboard at `credit`, with historical snapshot, sector filters, CSV, spreadsheet XML and browser printing |
| cr_engine/pd-engine5.html and model_dev_engine/frontend/pd_development.html | One `pd` workspace for five illustrative parameter presets and observed delinquency transitions |
| model_dev_engine/frontend/index_model.html | `development` with four personal review checks, document selection, a 14-column portfolio check and reversible data preparation |
| lgd_development.html and ead_development.html in the same directory | `lgd` recovery and haircut examples and `ead` balance, conversion and utilization examples |
| macroeconomicvariables.html, staging_dev.html and rest_dev.html | `macro`, `staging` and `ecl` for correlations, five staging comparisons, loan-level loss scenarios and a personal review checklist |
| model_validation_engine/index_val.html, index_val2.html and index_val3.html | `validation`, `metrics` and `validation-practices` share one fixed-prediction evaluator with six partition methods, classification, regression and calibration views |
| ICAAP.html, Ascore.html, Bscore.html and Cscore.html | Empty HTTP 200 responses. Replaced with an illustrative capital sensitivity view, the existing lending scorecard and links to permitted monitoring, collections and validation tools |
| /frontend/MonitoringAnalytics/realtimechecks.html and riskheatmap.html | These market-risk links pointed at FraudGuard. The suite keeps FraudGuard separate and supplies historical loss and earnings sensitivity views for the financial labels |
| Embedded risk, governance and administration entries | Reuse permitted Treasury, Governance, Compliance, Fraud, Lending, Collections, account, audit, permissions, assistant and support destinations. Preserve the Risk Analysis and Risk Management routes |

## Data and access boundaries

Use fictional or de-identified inputs. Dashboard numbers are historical examples. Empty-page replacements and sensitivity calculations are illustrations. They do not approve credit, train models, certify compliance, submit reports or deploy decisions. Validation measures predictions provided in a file. It cannot independently verify how those predictions were produced.

Files are parsed in the current browser view. The bounded parser accepts comma, tab or semicolon text, up to 2 MiB, 10,000 data rows and 128 columns. Individual tools can have tighter limits. Export Excel worksheets to CSV before importing. Changing screens discards the imported rows. No third-party scripts, hosted widgets or additional packages are required.

Only checklist item IDs use the existing authenticated autosave client. The existing API and draft table retain their ownership, revision and expiry rules. The new `enterprise-risk` scope follows the administrator, subscriber and lender subscriber roles already used for the suite. Borrower access is denied server-side. No schema or existing financial engine changes were made.

## Release checks

Use the six Enterprise test files with the navigation, autosave, authorization and native billing tests, then run the complete frontend and backend suites. Check TypeScript, changed-file lint, production bundling and dependency audit. Verify both native asset copies, Android unit tests and on-device behavior before release. Packaging checks alone do not exercise device file pickers, downloads or printing.

### Local verification results

- TypeScript, changed-file ESLint, production bundling and 118 focused tests passed. Chrome previews covered the dashboard, drawer, PD workspace and narrow validation layout.
- Android and iOS release configuration checks and isolated Capacitor copies passed. The Enterprise Risk CSS and JavaScript bundles matched the web build on both platforms. The Android debug unit test task succeeded with all tasks up to date. No Android device was connected. iOS device testing requires an Apple build environment.
- Full frontend regression recorded 556 passes and 42 failures. Forty names matched the preceding audit. The logout navigation and user billing display tests failed in the full run and passed in a separate serial run.
- Backend pytest recorded 263 passes, 13 failures and 7 skips. All 13 failure names matched the prior audit. The new draft access and ownership checks passed.
- The production npm audit flagged axios, follow-redirects, react-router and react-router-dom, with three high and one moderate finding. Review compatible patches before release. No packages or lockfiles changed.
- Deployment remains blocked. No production data was imported, no branch was pushed and no release was signed.
