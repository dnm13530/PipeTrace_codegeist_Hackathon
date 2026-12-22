# Opportunity Scorecard

## Scoring

Weights:

- Evidence: 25%
- Real-world impact: 20%
- Differentiation: 15%
- Atlassian fit: 15%
- Three-day feasibility: 15%
- Demo and presentation: 10%

## Top five

| Candidate | Evidence 25% | Impact 20% | Differentiation 15% | Atlassian fit 15% | Feasibility 15% | Demo 10% | Weighted |
|---|---:|---:|---:|---:|---:|---:|---:|
| Pipeline failure triage | 7 | 8 | 7 | 9 | 8 | 9 | **8.00** |
| Review ownership and stale-PR triage | 6 | 8 | 7 | 9 | 8 | 8 | **7.65** |
| Incident handoff assistant | 6 | 8 | 6 | 9 | 7 | 8 | **7.20** |
| Engineering decision memory | 5 | 7 | 7 | 9 | 6 | 7 | **6.65** |
| Unplanned work visibility | 6 | 7 | 5 | 7 | 7 | 6 | **6.35** |

## Justification

### Pipeline failure triage - Primary

- **Evidence:** Moderate. It is grounded in first-hand flaky-test stories and repeated CI maintenance concerns.
- **Impact:** Repeated failures consume debugging time and slow verification.
- **Differentiation:** The niche is controlled deduplication and Jira/Confluence action, not a generic pipeline dashboard.
- **Atlassian fit:** Strong across Bitbucket, Jira, and optional Confluence.
- **Feasibility:** Forge UI, hosted storage, and Jira APIs are feasible in three days.
- **Demo:** Synthetic failures can visibly create, update, and resolve one Jira issue.

### Review ownership and stale-PR triage - Backup

- **Evidence:** Moderate, especially from discussions about AI-generated code and review rigor.
- **Differentiation:** A Jira-aware review exception workflow is plausible but overlaps with repository-native review policies.
- **Feasibility:** A Jira issue panel plus Bitbucket PR queries is feasible.

### Incident handoff assistant

Incidents have strong Atlassian fit, but the MVP would depend on credible incident and Confluence data and could risk becoming a generic postmortem tool.

### Engineering decision memory

This has a strong product thesis, but evidence was not deep enough and existing ADR/Confluence practices may already solve a large portion.

### Unplanned work visibility

It is easy to overbuild and ethically sensitive because metrics can be interpreted as employee surveillance.

## Recommendation

**Primary:** Pipeline failure triage.

**Backup:** Review ownership and stale-PR triage.

This is a feasibility recommendation, not a claim that the pain is the most prevalent developer problem globally.
