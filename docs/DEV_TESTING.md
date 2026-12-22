# PipeTrace development smoke test

This guide updates and checks the development installation only. It does not deploy to production.

## 1. Deploy and upgrade the development installation

From the PipeTrace repository folder in PowerShell, run:

```powershell
$env:ATL_FORGE_ATTRIBUTION_SKILL_NAME = "forge-app-builder"
forge deploy -e development --approve MAJOR_VERSION_RULE
forge install --upgrade all -e development --site one-atlas-m9r2g.atlassian.net --product Jira
```

When Jira asks to approve the app's updated permissions, approve them for this development site. The new permissions are Jira issue read/write and Confluence search. If the CLI says the app is not installed on that site, stop and check the site and environment in `forge install list` before installing anything.

## 2. Check repeated failure grouping

1. Open any Jira issue in the development site and open the **PipeTrace** panel.
2. Leave the sample failure summary as-is and click **Record demo failure** twice.
3. Confirm the panel shows one family with two occurrences.

The input is synthetic test data. It is not a real Bitbucket pipeline event.

## 3. Check Jira search, link, and create

1. Click **Find or create Jira issue** on the unlinked family.
2. If PipeTrace finds matching issues, choose **Link to** one of them and confirm the family shows that issue key.
3. If it finds no match, PipeTrace creates a Jira issue in the current project using the current issue type and links the family to it.
4. Open the new issue and confirm its description includes the failure family details and says the source is synthetic.

If you want to force the matching path, create a temporary Jira issue first with a summary equal to a new failure family's title, then record that failure and run the search. Remove temporary test issues afterward if your project permissions allow it.

## 4. Check Confluence runbook search

Click **Find runbooks** on a family. PipeTrace should show up to five visible Confluence pages matching the failure title. Open a result to confirm it points to the page. Search results depend on the current user's Confluence access and on Confluence being available on the site. A no-results message can simply mean there is no matching page.

## 5. Check status and Rovo

1. Click **Resolve**, confirm the family status changes, then click **Reopen**.
2. If Rovo is available on the development site, ask **PipeTrace Triage**: "Which repeated failures need triage first?" Confirm it reports the stored count and labels the manual demo record synthetic.

## Not part of this smoke test

Live Bitbucket build-status ingestion is not enabled in this app. Forge rejects combining the Bitbucket workspace scope needed for event ingestion with this app's Jira and Confluence site scopes. The **Bitbucket** manifest card does not mean live pipeline events are connected.
