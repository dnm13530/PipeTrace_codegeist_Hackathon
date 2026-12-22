# PipeTrace

PipeTrace is a Forge app for grouping repeated CI failure summaries and keeping triage context with the Jira issue where a developer is working.

## Current demo workflow

1. Open PipeTrace from a Jira issue panel.
2. Record a synthetic failure summary. The app normalizes the summary and groups matching runs into a failure family.
3. Link the family to the current Jira issue, or choose **Find or create Jira issue**. PipeTrace searches the current project by failure title, offers matching issues to link, and creates an issue only when no match is found.
4. Choose **Find runbooks** to search visible Confluence pages for the failure title. Save useful pages to the failure family so they remain visible in Jira and Rovo summaries.
5. Resolve or reopen the family. The status, count, and recent run metadata persist in Forge KVS.
6. Ask the PipeTrace Triage Rovo agent for an evidence-based summary of open or resolved families. Its Forge action reads the same stored data and is read-only.

The editable manual input is synthetic. PipeTrace can also receive Bitbucket commit-status webhooks through a static Forge web trigger. The receiver verifies Bitbucket's HMAC-SHA256 signature and deduplicates repeated deliveries using both the build URL and commit reference when available. Failed statuses are stored with the repository, build-status name and description, commit reference when supplied, status URL, and timestamp. A later successful update to the same build-status identity resolves its failure family. Bitbucket commit-status events do not include pipeline logs or failure stack traces. This webhook route avoids the workspace scope that Forge does not allow alongside the app's Jira and Confluence site scopes. Confluence search results respect the current user's access. Saved runbook titles and links are shared with users who can see the failure family; opening a page still requires Confluence access. Jira issue search and creation require the Jira read/write scopes and corresponding user permissions. The Rovo action reports stored records with their source and is read-only. Rovo must be available in the Atlassian site to use the PipeTrace agent.

## Development

See [`docs/DEV_TESTING.md`](docs/DEV_TESTING.md) for the development-only deployment and manual smoke-test steps.

```powershell
npm test
npm run build
forge lint
```

See `research/` for the problem exploration, source notes, product requirements, and integration analysis. The research is exploratory and does not claim market-wide prevalence.
