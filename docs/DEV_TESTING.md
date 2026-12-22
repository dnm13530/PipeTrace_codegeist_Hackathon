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

Click **Find runbooks** on a family. PipeTrace should show up to five visible Confluence pages matching the failure title. Open a result, click **Save to failure**, then refresh the Jira panel and confirm it appears under **Saved runbooks**. Search results depend on the current user's Confluence access and on Confluence being available on the site. A no-results message can simply mean there is no matching page. Saved runbooks should also appear in the PipeTrace Triage action data.

## 5. Check status and Rovo

1. Click **Resolve**, confirm the family status changes, then click **Reopen**.
2. If Rovo is available on the development site, ask **PipeTrace Triage**: "Which repeated failures need triage first?" Confirm it reports the stored count and labels the manual demo record synthetic.

## 6. Configure live Bitbucket build-status events

This setup needs a Bitbucket repository administrator and a CI system that reports commit build statuses to Bitbucket. PipeTrace listens for failed commit-status events; the event does not contain the pipeline logs.

1. Generate a random secret with at least 32 characters in a password manager. Do not put it in source code, chat, or a command argument.
2. Store it as an encrypted development variable. Forge CLI prompts for the value:

   ```powershell
   forge variables set --encrypt --environment development PIPETRACE_BITBUCKET_WEBHOOK_SECRET
   ```

3. Redeploy development so Forge exposes the variable to the function:

   ```powershell
   forge deploy -e development --approve MAJOR_VERSION_RULE
   ```

4. Generate the development webhook URL. Select the development installation on `one-atlas-m9r2g.atlassian.net` when prompted:

   ```powershell
   forge webtrigger create --functionKey bb-status-webhook
   ```

5. In Bitbucket, open the repository's **Settings → Webhooks → Add webhook**. Paste the Forge URL, use the same secret in Bitbucket's **Secret** field, and select **Build status created** and **Build status updated** triggers.
6. Confirm the PipeTrace panel says the webhook secret is set. Cause or wait for a CI build to report a failed commit status, then refresh the Jira panel. The family should show **Bitbucket commit status** and an **Open Bitbucket build** link when the status payload includes a URL.

Bitbucket signs each payload with HMAC-SHA256. PipeTrace verifies the signature before parsing or storing it and deduplicates repeated events. The status payload may not contain a branch name, so the family can show `unknown branch`. When a status that previously failed is later updated to `SUCCESSFUL` with the same status key, commit and status URL, PipeTrace resolves its failure family. A successful status without a matching earlier failure is ignored.

Before enabling this on production repositories, update the public privacy policy to describe the real Bitbucket status metadata PipeTrace stores. The current public demo policy describes synthetic input only.
