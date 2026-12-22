# PipeTrace

PipeTrace is a Forge app for grouping repeated CI failure summaries and keeping triage context with the Jira issue where a developer is working.

## Current demo workflow

1. Open PipeTrace from a Jira issue panel.
2. Record a synthetic failure summary. The app normalizes the summary and groups matching runs into a failure family.
3. Link the family to the current Jira issue, or choose **Find or create Jira issue**. PipeTrace searches the current project by failure title, offers matching issues to link, and creates an issue only when no match is found.
4. Resolve or reopen the family. The status, count, and recent run metadata persist in Forge KVS.
5. Ask the PipeTrace Triage Rovo agent for an evidence-based summary of open or resolved families. Its Forge action reads the same stored data and is read-only.

The demo input is synthetic and editable. PipeTrace does not ingest live Bitbucket pipeline events or provide Confluence runbooks. Finding or creating Jira issues requires the user to approve the app's Jira read/write scopes and have permission to search or create issues in the current project. Created issues use the current Jira work item type and include the synthetic failure evidence. The Bitbucket repository card is declared in the manifest but is not part of the verified demo workflow. Rovo must be available in the Atlassian site to use the PipeTrace agent.

## Development

```powershell
npm test
npm run build
forge lint
```

See `research/` for the problem exploration, source notes, product requirements, and integration analysis. The research is exploratory and does not claim market-wide prevalence.
