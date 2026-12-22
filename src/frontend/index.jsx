import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Badge,
  Button,
  Heading,
  Inline,
  Link,
  Stack,
  Text,
  Textfield,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const DEMO_SUMMARY = 'AssertionError: expected 200 but received 503\n    at checkout.test.js:42';

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;
  const [summary, setSummary] = useState(DEMO_SUMMARY);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [issueMatches, setIssueMatches] = useState({});
  const [jiraActionSignature, setJiraActionSignature] = useState(null);
  const [runbookResults, setRunbookResults] = useState({});
  const [runbookActionSignature, setRunbookActionSignature] = useState(null);
  const projectKey = context?.extension?.project?.key || issueKey?.split('-')[0];
  const issueTypeId = context?.extension?.issue?.typeId;

  const refresh = useCallback(async () => {
    const dashboard = await invoke('getDashboard');
    setResult(dashboard);
  }, []);

  useEffect(() => {
    refresh().catch((requestError) => {
      setError(requestError.message || 'Could not load failure families.');
    });
  }, [refresh]);

  const perform = async (action, successMessage) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const response = await action();
      if (response?.error) throw new Error(response.error);
      await refresh();
      setNotice(successMessage(response));
    } catch (requestError) {
      setError(requestError.message || 'The action could not be completed.');
    } finally {
      setLoading(false);
    }
  };

  const simulateFailure = () =>
    perform(
      () =>
        invoke('ingestFailure', {
          pipelineId: 'demo-run',
          repository: 'demo-payments',
          branch: 'main',
          summary,
        }),
      (response) =>
        response.duplicate
          ? `Repeat grouped. This failure has occurred ${response.family.occurrenceCount} times.`
          : 'New failure family recorded from the synthetic demo.',
    );

  const linkToIssue = (signature, targetIssueKey = issueKey) =>
    perform(
      () => invoke('linkFailureToIssue', { signature, issueKey: targetIssueKey }),
      () => {
        setIssueMatches((matches) => ({ ...matches, [signature]: [] }));
        return `Linked to ${targetIssueKey}.`;
      },
    );

  const findOrCreateIssue = async (family) => {
    setJiraActionSignature(family.signature);
    setError(null);
    setNotice(null);
    try {
      const response = await invoke('findOrCreateJiraIssue', {
        signature: family.signature,
        projectKey,
        issueTypeId,
      });
      if (response?.error) throw new Error(response.error);
      if (response.alreadyLinked) {
        setNotice(`This failure is already linked to ${response.alreadyLinked}.`);
      } else if (response.matches) {
        setIssueMatches((matches) => ({ ...matches, [family.signature]: response.matches }));
        setNotice(
          response.matches.length
            ? `Found ${response.matches.length} matching Jira issue${response.matches.length === 1 ? '' : 's'}. Choose one to link.`
            : 'No related Jira issues found.',
        );
      } else if (response.createdIssue) {
        setIssueMatches((matches) => ({ ...matches, [family.signature]: [] }));
        await refresh();
        setNotice(
          response.warning || `Created ${response.createdIssue.key} and linked it to this failure family.`,
        );
      }
    } catch (requestError) {
      setError(requestError.message || 'Could not find or create a Jira issue.');
    } finally {
      setJiraActionSignature(null);
    }
  };

  const findRunbooks = async (family) => {
    setRunbookActionSignature(family.signature);
    setError(null);
    setNotice(null);
    try {
      const response = await invoke('searchConfluenceRunbooks', { query: family.title });
      if (response?.error) throw new Error(response.error);
      const pages = response.pages || [];
      setRunbookResults((results) => ({ ...results, [family.signature]: pages }));
      setNotice(
        pages.length
          ? `Found ${pages.length} Confluence runbook${pages.length === 1 ? '' : 's'} for this failure.`
          : 'No matching Confluence pages found. Try a more distinctive failure summary.',
      );
    } catch (requestError) {
      setError(requestError.message || 'Could not search Confluence runbooks.');
    } finally {
      setRunbookActionSignature(null);
    }
  };

  const saveRunbook = (family, page) =>
    perform(
      () => invoke('saveRunbookLink', { signature: family.signature, page }),
      () => `Saved "${page.title}" to this failure family.`,
    );

  const toggleStatus = (family) =>
    perform(
      () => invoke('setFailureStatus', { signature: family.signature }),
      () => (family.status === 'resolved' ? 'Failure family reopened.' : 'Failure family resolved.'),
    );

  const families = result?.families || [];
  const linkedToCurrentIssue = issueKey
    ? families.filter((family) => family.jiraIssueKey === issueKey)
    : [];

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Heading size="medium">PipeTrace</Heading>
        <Text>Group repeat CI failures, keep their latest evidence, and attach triage to a Jira issue.</Text>
        <Text size="small">
          {result?.bitbucketWebhookReady
            ? 'The Bitbucket webhook secret is set. Add the repository webhook to begin receiving failed build statuses; pipeline logs are not included.'
            : 'Demo input is synthetic. Bitbucket webhook ingestion needs a secret and repository webhook setup.'}
        </Text>
      </Stack>

      <Stack space="space.100">
        <Text weight="semibold">Failure summary</Text>
        <Textfield
          value={summary}
          maxLength={2000}
          onChange={(event) => setSummary(event.target.value)}
          placeholder="Paste a pipeline failure summary"
          isDisabled={loading}
        />
        <Inline space="space.150" shouldWrap>
          <Button appearance="primary" onClick={simulateFailure} isDisabled={loading || !summary.trim()}>
            {loading ? 'Recording…' : 'Record demo failure'}
          </Button>
          <Button
            appearance="subtle"
            onClick={() => setSummary(DEMO_SUMMARY)}
            isDisabled={loading}
          >
            Reset sample
          </Button>
        </Inline>
      </Stack>

      {error && <Text color="color.text.danger">{error}</Text>}
      {notice && <Text color="color.text.success">{notice}</Text>}

      {issueKey && (
        <Stack space="space.100">
          <Heading size="small">This Jira issue · {issueKey}</Heading>
          {linkedToCurrentIssue.length ? (
            linkedToCurrentIssue.map((family) => (
              <Text key={family.signature} size="small">
                Linked failure: {family.title} · {family.occurrenceCount} occurrences
              </Text>
            ))
          ) : (
            <Text size="small">No failure families are linked to this issue yet.</Text>
          )}
        </Stack>
      )}

      <Stack space="space.150">
        <Inline spread="space-between" alignBlock="center">
          <Heading size="small">Failure families</Heading>
          <Badge appearance="primary">{families.length}</Badge>
        </Inline>
        {families.length === 0 ? (
          <Text size="small">No failures recorded. Add a synthetic failure above to start a triage family.</Text>
        ) : (
          families.map((family) => (
            <Stack key={family.signature} space="space.100">
              <Text weight="semibold">{family.title}</Text>
              <Inline space="space.100" shouldWrap>
                <Badge appearance={family.status === 'resolved' ? 'success' : 'warning'}>
                  {family.occurrenceCount} occurrence{family.occurrenceCount === 1 ? '' : 's'}
                </Badge>
                <Text size="small">{family.repository} · {family.branch}</Text>
                <Text size="small">{family.status}</Text>
                <Text size="small">{family.source === 'bitbucket' ? 'Bitbucket commit status' : 'Synthetic demo'}</Text>
                {family.jiraIssueKey && <Text size="small">Jira: {family.jiraIssueKey}</Text>}
              </Inline>
              <Text size="small">
                First seen {new Date(family.firstSeen).toLocaleString()} · latest run {family.pipelineId}
              </Text>
              {family.evidenceUrl && <Link href={family.evidenceUrl} openNewTab>Open Bitbucket build</Link>}
              {family.runbooks?.length > 0 && (
                <Stack space="space.050">
                  <Text weight="semibold">Saved runbooks</Text>
                  {family.runbooks.map((runbook) => (
                    <Link key={runbook.id} href={runbook.url} openNewTab>{runbook.title}</Link>
                  ))}
                </Stack>
              )}
              <Inline space="space.100" shouldWrap>
                {issueKey && family.jiraIssueKey !== issueKey && (
                  <Button
                    appearance="default"
                    onClick={() => linkToIssue(family.signature, issueKey)}
                    isDisabled={loading}
                  >
                    Link to {issueKey}
                  </Button>
                )}
                {!family.jiraIssueKey && projectKey && issueTypeId && (
                  <Button
                    appearance="default"
                    onClick={() => findOrCreateIssue(family)}
                    isDisabled={loading || jiraActionSignature === family.signature}
                  >
                    {jiraActionSignature === family.signature
                      ? 'Checking Jira…'
                      : 'Find or create Jira issue'}
                  </Button>
                )}
                <Button
                  appearance="subtle"
                  onClick={() => findRunbooks(family)}
                  isDisabled={runbookActionSignature === family.signature}
                >
                  {runbookActionSignature === family.signature ? 'Searching Confluence…' : 'Find runbooks'}
                </Button>
                <Button
                  appearance="subtle"
                  onClick={() => toggleStatus(family)}
                  isDisabled={loading}
                >
                  {family.status === 'resolved' ? 'Reopen' : 'Resolve'}
                </Button>
              </Inline>
              {!family.jiraIssueKey && projectKey && issueTypeId && (
                <Text size="small">
                  Searches this project by failure title and creates an issue only when no match is found.
                </Text>
              )}
              {(issueMatches[family.signature] || []).map((match) => (
                <Inline key={match.key} space="space.100" shouldWrap alignBlock="center">
                  <Text size="small">
                    {match.key} · {match.summary} · {match.status}
                  </Text>
                  <Button
                    appearance="subtle"
                    onClick={() => linkToIssue(family.signature, match.key)}
                    isDisabled={loading}
                  >
                    Link to {match.key}
                  </Button>
                </Inline>
              ))}
              {(runbookResults[family.signature] || []).map((page) => (
                <Stack key={page.id || page.url} space="space.050">
                  {page.url ? (
                    <Link href={page.url} openNewTab>{page.title}</Link>
                  ) : (
                    <Text weight="semibold">{page.title}</Text>
                  )}
                  {page.excerpt && <Text size="small">{page.excerpt}</Text>}
                  <Button
                    appearance="subtle"
                    onClick={() => saveRunbook(family, page)}
                    isDisabled={loading || !page.url || family.runbooks?.some((item) => item.id === page.id)}
                  >
                    {family.runbooks?.some((item) => item.id === page.id) ? 'Saved to failure' : 'Save to failure'}
                  </Button>
                </Stack>
              ))}
            </Stack>
          ))
        )}
      </Stack>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
