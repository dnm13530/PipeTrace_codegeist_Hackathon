# PipeTrace

PipeTrace is an Atlassian Forge app for software teams triaging repeated CI failures. It groups matching failure summaries, keeps triage context beside Jira work, and connects failures to Confluence runbooks and a Rovo agent.

## Demo workflow

1. Open a Jira work item and open the PipeTrace panel.
2. Record a failure summary. PipeTrace normalizes the summary and groups matching records into a failure family with an occurrence count and recent run context.
3. Link the family to the current Jira issue, or choose **Find or create Jira issue**. PipeTrace searches the current project and offers matches to link; it creates an issue when no match is found.
4. Choose **Find runbooks** to search Confluence pages visible to the current user. Save a useful page link to the failure family.
5. Resolve the family after triage, or reopen it if the failure returns.
6. Ask the **PipeTrace Triage** Rovo agent which repeated failures need attention. The agent reads stored family evidence and is read-only.

The interactive failure input is synthetic. The demo does not claim these records came from a live CI pipeline.

## Atlassian integration

- **Forge** hosts the app, resolvers, and KVS storage.
- **Jira** provides the issue and context panels, issue search/creation, and failure-to-issue links.
- **Confluence** provides runbook search and saved page links. Search results respect the current user's access; opening a saved page still requires Confluence permission.
- **Rovo** provides the PipeTrace Triage agent and a read-only action for stored failure-family evidence. Rovo must be available on the site.
- **Bitbucket (optional):** the code includes a repository card module and a static web-trigger handler for commit-status events. Live webhook ingestion is not configured in the demo.

## Bitbucket webhook scope

When configured with `PIPETRACE_BITBUCKET_WEBHOOK_SECRET` and a Bitbucket repository webhook, the receiver validates an HMAC-SHA256 signature and handles failed and successful commit-status events. It stores status metadata such as repository, status name, commit reference, URL, and timestamp. Bitbucket commit-status events do not provide pipeline logs or test stack traces. This optional path has not been enabled or verified as part of the demo.

## Install and try the app

Use the current production installation link on the public Codegeist project page. Install PipeTrace for **Jira and Confluence on the same site** and approve the requested scopes. Do not copy an old signed install URL from project notes; use the current link shown in Developer Console.

After installation:

1. Open a Jira work item and open **PipeTrace** from the issue's app/context area.
2. Record the same synthetic failure summary twice and confirm one family has two occurrences.
3. Link the family to the current issue, or use **Find or create Jira issue** to search and link a match or create an issue.
4. Publish a Confluence page with relevant failure terms, choose **Find runbooks**, and save a matching page to the family.
5. Resolve and reopen the family.
6. If Rovo is available, open **Ask Rovo**, choose **PipeTrace Triage**, and ask: “Which repeated failures need triage first?”

Each Forge installation has separate data. Record the synthetic failure again after installing. No credentials or Bitbucket setup are needed for the demo flow.

## Current limitations

- Manual input is synthetic; live Bitbucket webhook ingestion is not configured in the demo.
- Family records are stored per app installation and are currently listed across that site's Jira projects. The prototype does not yet provide per-project isolation or a delete/retention control; avoid entering confidential or sensitive failure text.
- Jira issue creation depends on the user's Jira permissions and the project’s issue type configuration.
- Rovo use depends on the site's Rovo availability and permissions.
- Development flows were manually exercised. The complete production feature flow has not yet been smoke-tested.

## Known edge cases and next improvements

These are follow-up items for a future version; they are not claims that the current prototype handles these cases.

### Data scope and cleanup

- **Separate families by Jira project.** Family records are currently stored per app installation and returned across that site's projects. Add a project key to each record, filter panel results by project, and apply matching access checks to the Rovo action.
- **Add safe deletion and retention controls.** There is no in-app way to remove an accidental or obsolete family. Add an authorized delete/archive flow and define how long occurrence and evidence data is retained.

### Failure grouping and source accuracy

- **Preserve meaningful numbers when grouping.** Current normalization replaces all numbers, so errors such as HTTP 500 and HTTP 503 can share a signature. Normalize volatile IDs and timings selectively while keeping error codes that distinguish failure types.
- **Represent source per occurrence.** A family can contain manual and Bitbucket records, while the family currently exposes one source label. Keep each occurrence's source clear and derive family-level labels without hiding mixed inputs.
- **Use the actual source when creating Jira issues.** The created issue description currently labels the input synthetic even if the family came from a configured Bitbucket webhook.

### Concurrency and Jira links

- **Protect counters and event deduplication from concurrent writes.** Simultaneous deliveries can read the same count before either update is stored. Use a storage-safe atomic or idempotent update strategy.
- **Prevent duplicate Jira issue creation.** Concurrent users can both search before either creates and links an issue. Add a shared idempotency/locking strategy and handle Jira indexing delays.
- **Verify Jira links.** The current link resolver checks the issue-key format but does not confirm that the target issue exists and is visible to the user.

### Bitbucket and Rovo at scale

- **Handle repeated build-status transitions.** A failed → successful → failed transition with the same build-status identity can be mistaken for a duplicate failure. Model status transitions or delivery generations explicitly.
- **Paginate Rovo family data.** The action reads at most 100 matching KVS records before sorting and returning 10. Add stable ordering and pagination so high-count families are not omitted as the site grows.

## Development

See [`docs/DEV_TESTING.md`](docs/DEV_TESTING.md) for development setup and manual smoke-test steps.

```powershell
npm test
npm run build
forge lint
```

The automated tests currently cover failure-summary normalization/signatures. They do not replace the Jira, Confluence, Rovo, or production smoke tests.

See [`research/`](research/) for problem exploration, source notes, product requirements, and integration analysis. The research is exploratory and does not claim market-wide prevalence.
