# Product Requirements: Pipeline Failure Triage

## Problem statement

Engineering teams repeatedly investigate similar pipeline failures without a lightweight way to group occurrences, retain the evidence, and connect the failure to Jira ownership and a known runbook.

## Target users

- Software developers
- QA/SDET engineers
- SRE or platform engineers
- Release managers

## Core user journey

1. A Bitbucket pipeline fails.
2. The app receives pipeline evidence or a synthetic demo event.
3. The app extracts a normalized failure signature.
4. It checks Forge Storage for an existing failure family.
5. It finds or creates one Jira issue.
6. It displays occurrence history and a runbook link.
7. The user marks the family as resolved or creates/updates the Jira issue.

## MVP features

- Repository-level pipeline health card.
- Failure event intake, manual demo input, or validated Bitbucket trigger.
- Signature generation from normalized error lines.
- Occurrence count and first/last seen timestamps.
- Jira issue search/create/update.
- Jira issue-panel context.
- Confluence runbook link field, when available.
- Resolve/reopen action.
- Synthetic demo dataset.

## Excluded for the MVP

- Generic CI-provider integrations.
- Automated code repair.
- Model fine-tuning or custom AI infrastructure.
- Multi-repository machine learning clustering.
- Team productivity metrics.
- Automatic code ownership reassignment.
- Automated incident severity policy.
- Full Confluence authoring.

## Functional requirements

- FR-1: Accept a pipeline failure payload and record it.
- FR-2: Normalize volatile text, timestamps, IDs, and paths before generating a signature.
- FR-3: Group failures with the same signature.
- FR-4: Add repeated occurrences to the existing family.
- FR-5: Search Jira for an existing issue link before creating a duplicate.
- FR-6: Create or update a Jira issue using app-scoped Atlassian authentication.
- FR-7: Expose occurrence history in a Bitbucket repository card.
- FR-8: Expose the linked failure family in a Jira issue panel.
- FR-9: Allow an operator to set resolved/reopened state.

## Non-functional requirements

- NFR-1: No external paid service.
- NFR-2: No personal or customer production data in demos.
- NFR-3: Store only the minimum pipeline evidence needed for triage.
- NFR-4: Error states must be visible and actionable.
- NFR-5: Synthetic demo must complete end to end.
- NFR-6: Use one small Forge app and hosted storage.

## Acceptance criteria

- A seeded payload creates one Jira issue and one Forge failure family.
- A second payload with the same normalized signature increases occurrence count and does not create a duplicate issue.
- A payload with a materially different signature creates a separate family.
- The repository card shows family, count, latest status, and Jira link.
- The Jira issue panel shows the linked family and occurrence history.
- Resolve/reopen state persists across invocations.

