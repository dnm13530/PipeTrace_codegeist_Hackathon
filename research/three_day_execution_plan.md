# Three-Day Execution Plan

## Day 1: Forge foundation

- Verify Forge CLI, Node.js, Atlassian developer site, and Bitbucket shared workspace.
- Create the Forge app.
- Configure the repository card and Jira issue panel.
- Declare only required Jira/Bitbucket scopes.
- Add Forge Storage.
- Create synthetic pipeline payload fixtures.
- Verify deployment and installation.

**Exit criterion:** An installed app renders both a repository card and issue panel.

## Day 2: Core workflow

- Implement failure payload parsing.
- Implement signature normalization.
- Implement family storage and occurrence counting.
- Implement Jira search/create/update.
- Implement resolve/reopen.
- Connect the repository card and issue panel to resolvers.
- Add a manual "simulate failure" demo action.

**Exit criterion:** One synthetic failure creates or updates one Jira issue with persisted evidence.

## Day 3: Hardening and demo

- Test duplicate and distinct signatures.
- Add visible error/loading states.
- Refine UI copy and layout.
- Verify installation from a clean environment.
- Prepare synthetic Jira issue and Bitbucket repository state.
- Record a short demo and submission notes.
- Export a dependency-free setup checklist.

**Exit criterion:** A complete three-minute demo works without private credentials or external paid services.

## Technical architecture

- **Frontend:** Forge UI Kit where supported.
- **Backend:** Forge resolver functions.
- **Persistence:** Forge KVS for MVP records.
- **Atlassian integration:** Jira REST API and Bitbucket APIs.
- **Optional integration:** Confluence runbook URL stored as app configuration.
- **External infrastructure:** None required.

## Data model

- `failureFamily`: signature, status, title, jiraIssueKey, firstSeen, lastSeen, occurrenceCount.
- `failureOccurrence`: familySignature, pipelineId, branch, repository, summary, createdAt.
- `appConfig`: optional runbook URL and demo repository settings.

## Risks

| Risk | Mitigation |
|---|---|
| Bitbucket event ingestion is difficult | Use a manual/demo web trigger and synthetic payload |
| Signature grouping is too naive | Normalize volatile values and demonstrate false-positive/false-negative cases |
| Jira scopes or module setup block install | Start with the smallest manifest and add only verified scopes/modules |
| UI Kit lacks needed controls | Use UI Kit components only; add Custom UI only if necessary |
| Duplicate Jira issue logic fails | Store Jira key in the family and search by app-specific label before create |
| Forge local storage limitations | Deploy and test hosted storage after Day 1 |

## Testing

- Unit test signature normalization.
- Integration test family creation and deduplication.
- Mock Jira API responses.
- Test missing Jira key and duplicate issue key.
- Test resolved and reopened status.
- Deploy and verify in the developer site.

## Submission checklist

- Working end-to-end demo
- Synthetic data
- Required public URL and repository
- Short project video
- Clear Forge integration explanation
- Setup and install instructions
- Confirmed Devpost rules and category before submission
