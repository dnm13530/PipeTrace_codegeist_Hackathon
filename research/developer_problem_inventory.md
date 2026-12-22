# Developer Problem Inventory

Access date: 2026-12-19

This is an initial evidence inventory, not a prevalence claim. The 2026 Devpost page and Reddit were blocked by automated access controls. HN, Stack Overflow, GitHub API, and Atlassian developer documentation were accessible.

## P1 - CI failures are repeated and expensive to classify

- **Source:** [PyTorch flaky Dynamo export tests](https://dev-discuss.pytorch.org/t/debugging-story-the-case-of-the-flaky-dynamo-export-tests/1124)
- **Platform/date:** PyTorch developer discussion, 2023
- **Reported fact:** A debugging case documents a flaky test that required investigation and reproduction.
- **Why it happens:** Non-deterministic timing or environment conditions can make failure symptoms look inconsistent.
- **Impact:** Debugging time and pipeline latency increase.
- **Likely workaround:** Developers rerun pipelines/tests and inspect logs manually.
- **Counterargument:** Teams may already have flaky-test quarantine, retry, or rerun tooling.
- **Recurrence:** Recurring as a known pattern, but this source alone does not establish prevalence.
- **Atlassian opportunity:** Store normalized failures, link repeated occurrences to Jira bugs/incidents, and surface a runbook in Confluence.

## P2 - Multi-step agent evaluations are slow, brittle, and expensive to maintain

- **Source:** [Ask HN: What eval harness holds up in practice](https://news.ycombinator.com/item?id=49430207)
- **Platform/date:** Hacker News, 2026-08-25
- **Reported fact:** The asker reports that LLM judges, retry behavior, and snapshots can create flaky tests and slow CI.
- **Suggested by commenters:** The thread mentions dedicated frameworks or custom runners and curated golden sets.
- **Existing-solution limitation:** Not enough evidence from the accessible thread summary to identify one unanimous limitation.
- **Recurrence:** Unclear; isolated Ask HN discussion.
- **Atlassian opportunity:** Turn repeated evaluation failures into Jira work items and preserve the expected/actual evidence as project context.

## P3 - AI-assisted code is easier to generate than to understand and review rigorously

- **Source:** [Show HN: Assert - A new way to review software](https://news.ycombinator.com/item?id=50957838)
- **Platform/date:** Hacker News, 2026-12-18
- **Reported fact:** The product author argues that source is increasingly complex and that previewing behavior before implementation review is useful.
- **Their workaround/position:** Treat pull requests as the source of truth and provide branch previews beside the review.
- **Counterargument:** A preview does not replace security, correctness, maintainability, or domain review.
- **Recurrence:** Repeated in the broader AI-code-review ecosystem, but only limited evidence is included here.
- **Atlassian opportunity:** Add PR preview and review evidence to Jira issue context.

## P4 - Unplanned engineering work becomes invisible

- **Source:** [Show HN: Meridian - better way to recognize developer contributions](https://github.com/Meridiona/meridian)
- **Platform/date:** Hacker News/GitHub, 2026-08-27
- **Reported fact:** Developers can spend substantial time on debugging, PR review, incidents, flaky tests, and questions not represented in estimates.
- **Impact:** Sprint slippage can appear to be estimate error rather than unplanned work.
- **Workaround:** Manual notes or team discussion.
- **Limitation:** Tracking these activities automatically can be intrusive or gamified.
- **Recurrence:** First-hand product hypothesis, not independent proof.
- **Atlassian opportunity:** Categorize unplanned Jira work and distinguish system-generated evidence from manager commentary.

## P5 - Developer tools expose tool-fragmentation and context-switching problems

- **Sources:**
  - [VS Code issue: Meta - Request rate limiting](https://github.com/microsoft/vscode/issues/253124)
  - [GitLab runner issue search](https://github.com/search?q=org%3Agitlabhq+flaky+test&type=issues)
- **Platform/date:** GitHub, 2024-2026
- **Reported fact:** Teams encounter externally visible limits, failures, and product issues across tools.
- **Interpretation:** There is a general context problem, but this evidence does not establish a single shared root cause.
- **Recurrence:** Broad ecosystem pattern; individual symptoms vary.
- **Atlassian opportunity:** Create a controlled Jira action for external failure evidence rather than a broad cross-tool dashboard.

## P6 - Public Jira/CI questions do not establish a strong interview-ready pain point without comments

- **Source:** [TeamCity REST API Flaky test](https://stackoverflow.com/questions/73204596/teamcity-rest-api-flaky-test)
- **Platform/date:** Stack Overflow, 2022
- **Reported fact:** A user could not resolve a flaky TeamCity test through REST API automation.
- **Existing workaround:** The question had no accepted answer and no answer_count.
- **Recurrence:** Unclear.
- **Atlassian opportunity:** Poor fit for a Forge-only MVP unless the app can aggregate pipeline evidence and Jira/Bitbucket context.

