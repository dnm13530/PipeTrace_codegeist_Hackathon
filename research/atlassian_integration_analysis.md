# Atlassian Integration Analysis

## Primary candidate: Pipeline Failure Triage

### Essential Atlassian products

- **Bitbucket:** receive repository and pipeline context.
- **Jira:** maintain one linked issue per repeated failure family.
- **Confluence:** optional runbook and known-fix links.

### Forge modules

The MVP should prefer supported native UI modules with a simple repository or Jira entry point:

- `bitbucket:repoCodeOverviewCard` for repository-level pipeline health.
- `jira:issuePanel` for Jira issue triage context.
- A scheduled trigger or Forge web trigger only if confirmed in the final implementation environment.

Module and trigger names must be verified against the installed Forge CLI/version before implementation.

### APIs

- Bitbucket repository and pipeline APIs for repository/pipeline data.
- Jira REST API for issue search/create/update/comments.
- Confluence REST API for runbook links, if Confluence is included.
- Forge hosted storage for failure signatures and occurrence history.

### Authentication and permissions

- Use Forge app identity and Atlassian API scopes declared in `manifest.yml`.
- Use OAuth scopes only if required; do not add broad scopes in the initial manifest.
- Bitbucket Forge apps require a shared team workspace rather than a personal workspace.
- No external third-party token should be required for the MVP demo.

### Feasibility

- A personal Atlassian developer site can demonstrate the Jira and Bitbucket sides with synthetic repositories and events.
- Forge Storage is sufficient for small deduplication state.
- External CI providers can be excluded from the initial MVP.
- Judges should be able to install the app if a Forge environment and shared workspace are available.

### Important limitation

Bitbucket Pipeline event ingestion is a Forge integration risk that must be validated during implementation approval. If the event mechanism is too complex or unavailable in the final environment, the MVP can use a manual "simulate failure" action and a Forge web trigger with synthetic payloads.

*** Add File: research/opportunity_scorecard.md
# Opportunity Scorecard

## Scoring

Weights:

- Evidence: 25%
- Impact: 20%
- Differentiation: 15%
- Atlassian fit: 15%
- Three-day feasibility: 15%
- Demo: 10%

## Top five

| Candidate | Evidence 25% | Impact 20% | Differentiation 15% | Atlassian fit 15% | Feasibility 15% | Demo 10% | Weighted |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pipeline failure triage | 7 | 8 | 7 | 9 | 8 | 9 | **8.00** |
| Review ownership/exception triage | 6 | 8 | 7 | 9 | 8 | 8 | **7.65** |
| Incident handoff assistant | 6 | 8 | 6 | 9 | 7 | 8 | **7.20** |
| Engineering decision memory | 5 | 7 | 7 | 9 | 6 | 7 | **6.65** |
| Unplanned work visibility | 6 | 7 | 5 | 7 | 7 | 6 | **6.35** |

## Justification

### Pipeline failure triage - Primary

- **Evidence:** Moderate, based on first-hand flaky-test stories and LLM evaluation discussions, plus clear CI workflow patterns.
- **Impact:** Repeated failures consume debugging and CI time.
- **Differentiation:** Deduplicates failures and turns evidence into Jira work with a runbook.
- **Atlassian fit:** Strong across Bitbucket, Jira, and optional Confluence.
- **Feasibility:** Forge UI plus storage plus issue APIs is feasible in three days.
- **Demo:** Synthetic failures can visibly create, update, and resolve one Jira issue.

### Review ownership/exception triage - Backup

- **Evidence:** Moderate, especially around AI-generated code and review rigor.
- **Differentiation:** Forge-aware stale review context is plausible, but more likely to overlap with existing review policies.
- **Feasibility:** Strong, especially as a Jira issue panel plus Bitbucket PR queries.

## Selection

**Primary recommendation:** Pipeline Failure Triage.

**Backup recommendation:** Review Ownership/Exception Triage.

This scorecard is not a market-prevalence study. It is a three-day hackathon feasibility decision.

