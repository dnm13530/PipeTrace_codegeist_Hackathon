# Problem Clusters

## Cluster 1: Repeated pipeline failures lack a durable triage workflow

**Underlying need:** Convert noisy pipeline evidence into a small number of actionable failure families.

- **People affected:** Developers, SREs, QA engineers, release managers.
- **Lifecycle stage:** Build, test, verification, incident response.
- **Trigger:** A pipeline fails; the same normalized symptom recurred across runs or branches.
- **Current behavior:** Rerun, inspect logs, search Jira/Confluence, or create a duplicate bug.
- **Why existing approaches are insufficient:** Reruns reduce immediate noise but do not preserve ownership or evidence. Generic dashboards show activity without a deduplication and action workflow.
- **Product opportunity:** Receive Bitbucket Pipeline events, normalize the failure signature, store occurrence history, match or create a Jira issue, and link a Confluence runbook.
- **Counterargument:** Some teams already use Datadog, BuildPulse, Trunk, or pipeline-native flaky-test management. An MVP must work for a narrower underserved scenario: repeated failures plus Jira and Bitbucket context.

## Cluster 2: Review ownership and review context are disconnected

**Underlying need:** Make an under-reviewed pull request discoverable and assignable from its Jira context.

- **Evidence:** HN discussions about previewing agent work and making code review rigorous.
- **Product opportunity:** Identify stale or unowned PRs, calculate a simple review state, and create or update Jira ownership tasks.
- **Counterargument:** CODEOWNERS, GitHub/Bitbucket review policies, and team workflow rules may already solve assignment.
- **Why differentiation is possible:** Forge can bring PR state, Jira ownership, and an auditable reassignment action into the Atlassian workflow.

## Cluster 3: Historical engineering decisions are lost between Jira, Confluence, and PRs

**Underlying need:** Locate why an implementation or exception exists before repeating analysis.

- **Evidence:** The problem clusters are supported by cross-tool context-switching observations, but no repository-specific discussion was collected at the same depth.
- **Counterargument:** ADR repositories and Confluence decision logs may already solve this in mature teams.
- **Risk:** Low clarity of recurrence and difficult product differentiation.

## Cluster 4: Unplanned work remains outside planning data

**Underlying need:** Separate unavoidable engineering work from a genuinely missed estimate.

- **Evidence:** A 2026 HN/GitHub product discussion describes PR review, debugging, incidents, flaky tests, and questions.
- **Counterargument:** This can encourage surveillance or mislabel productive collaboration as overhead.
- **Risk:** Requires careful opt-in design and may look like a productivity/people metric.

## Cluster 5: Dependency/security remediation lacks a focused deduplicated workflow

**Underlying need:** Prioritize repeated vulnerability or dependency findings and convert them into controlled Jira work.

- **Evidence:** General ecosystem evidence exists, but not enough first-hand discussion was collected for a strong inventory claim.
- **Counterargument:** Renovate, Dependabot, Snyk, and similar tools already provide mature remediation workflows.

