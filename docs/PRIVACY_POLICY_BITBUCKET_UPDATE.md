# Privacy policy update for Bitbucket webhook ingestion

Merge this section into the public PipeTrace privacy policy before enabling the webhook for production repositories. The existing public demo policy describes synthetic input only.

## Bitbucket build-status data

If a site administrator configures a Bitbucket Cloud repository webhook, PipeTrace receives signed Bitbucket commit-status events. For failed build statuses, PipeTrace stores the repository name, build-status name and description (limited to 500 characters), status URL, commit hash when supplied, status key, occurrence time and count, and a signature used to group repeated records. The event does not provide pipeline logs or test stack traces, and PipeTrace does not fetch those logs.

PipeTrace verifies each webhook's HMAC-SHA256 signature before processing the payload. The webhook secret is stored as an encrypted Forge environment variable. PipeTrace stores failure-family records in Forge hosted key-value storage for the Atlassian site where the app is installed. The Rovo triage action can read these stored records to answer questions about failures.

Build-status descriptions and URLs are supplied by the connected CI service and may contain information entered by users or the service. Do not include personal, confidential, or sensitive information in build-status descriptions. If a user saves a Confluence runbook to a failure family, PipeTrace also stores its page ID, title, and URL with that family. Saved runbook titles and URLs are visible to users who can view the failure family; opening the page still requires Confluence access. Records remain until they are deleted or app data is otherwise removed by the site's administrator or Atlassian platform; the current app does not include a delete-record control.
