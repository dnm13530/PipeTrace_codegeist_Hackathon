import crypto from 'node:crypto';
import api, { route } from '@forge/api';
import { kvs, WhereConditions } from '@forge/kvs';
import { makeResolver } from '@forge/resolver';

export function normalizeFailure(summary) {
  return summary
    .replace(/\b\d{4}-\d{2}-\d{2}[T ][^\s]+/g, '<timestamp>')
    .replace(/\b[0-9a-f]{7,40}\b/gi, '<commit>')
    .replace(/\b\d+\b/g, '<number>')
    .replace(/\/[^\s]+/g, '<path>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function createSignature(summary) {
  const normalized = normalizeFailure(summary);
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16);
}

export const handler = makeResolver({
  getDashboard: async () => getDashboard(),
  ingestFailure: async ({ payload }) => ingestFailure(payload, 'manual-demo'),
  linkFailureToIssue: async ({ payload }) => linkFailureToIssue(payload),
  findOrCreateJiraIssue: async ({ payload }) => findOrCreateJiraIssue(payload),
  searchConfluenceRunbooks: async ({ payload }) => searchConfluenceRunbooks(payload),
  saveRunbookLink: async ({ payload }) => saveRunbookLink(payload),
  setFailureStatus: async ({ payload }) => setFailureStatus(payload),
});

async function ingestFailure(payload, source = 'manual-demo') {
  const summary = String(payload?.summary || '').trim().slice(0, 2000) || 'Unknown pipeline failure';
  const signature = createSignature(summary);
  const key = `family:${signature}`;
  const existing = await kvs.get(key);
  const now = new Date().toISOString();
  const occurrence = {
    at: now,
    repository: cleanLabel(payload?.repository, 'demo-payments'),
    branch: cleanLabel(payload?.branch, 'main'),
    pipelineId: cleanLabel(payload?.pipelineId, 'manual-demo'),
    source,
    evidenceUrl: safeHttpUrl(payload?.evidenceUrl),
    commit: cleanLabel(payload?.commit, ''),
  };

  const family = existing
    ? {
        ...existing,
        occurrenceCount: (existing.occurrenceCount || 1) + 1,
        lastSeen: now,
        occurrences: [...(existing.occurrences || []), occurrence].slice(-10),
      }
    : {
        signature,
        title: normalizedTitle(summary),
        status: 'open',
        occurrenceCount: 1,
        firstSeen: now,
        lastSeen: now,
        repository: occurrence.repository,
        branch: occurrence.branch,
        pipelineId: occurrence.pipelineId,
        source,
        jiraIssueKey: null,
        evidenceUrl: occurrence.evidenceUrl,
        commit: occurrence.commit,
        occurrences: [occurrence],
      };

  if (existing && source === 'bitbucket') {
    family.source = source;
    family.evidenceUrl = occurrence.evidenceUrl || family.evidenceUrl;
    family.commit = occurrence.commit || family.commit;
    family.pipelineId = occurrence.pipelineId;
    family.repository = occurrence.repository;
    family.branch = occurrence.branch;
  }

  await kvs.set(key, family);

  return {
    signature,
    duplicate: Boolean(existing),
    family,
  };
}

export async function receiveBitbucketWebhook(request = {}) {
  if (String(request.method || '').toUpperCase() !== 'POST') {
    return { outputKey: 'method-not-allowed' };
  }

  const secret = process.env.PIPETRACE_BITBUCKET_WEBHOOK_SECRET;
  if (!secret || secret.length < 32) return { outputKey: 'not-configured' };

  const rawBody = typeof request.body === 'string' ? request.body : '';
  if (!rawBody || rawBody.length > 65536) {
    return { outputKey: rawBody ? 'too-large' : 'bad-request' };
  }

  const signature = getHeader(request.headers, 'x-hub-signature');
  if (!isValidBitbucketSignature(rawBody, signature, secret)) {
    return { outputKey: 'unauthorized' };
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { outputKey: 'bad-request' };
  }

  const eventName = getHeader(request.headers, 'x-event-key');
  if (!['repo:commit_status_created', 'repo:commit_status_updated'].includes(eventName)) {
    return { outputKey: 'accepted' };
  }

  const status = event?.commit_status || {};
  const statusState = String(status.state || '').toUpperCase();
  if (!['FAILED', 'SUCCESSFUL'].includes(statusState)) {
    return { outputKey: 'accepted' };
  }

  const repository = event?.repository || {};
  const repositoryName = cleanLabel(
    repository.full_name,
    repository.slug || repository.name || repository.uuid || 'bitbucket-repository',
  );
  const statusKey = cleanLabel(status.key, status.name || 'build-status');
  const commitHash = extractCommitHash(status.links?.commit?.href);
  const statusUrl = safeHttpUrl(status.url);
  const statusRunId = [statusUrl, commitHash].filter(Boolean).join(':') || statusKey;
  const statusIdentity = crypto
    .createHash('sha256')
    .update(`${repository.uuid || repositoryName}:${statusKey}:${statusRunId}`)
    .digest('hex');
  const statusIdentityKey = `bitbucket-status:${statusIdentity}`;

  if (statusState === 'SUCCESSFUL') {
    const signature = await kvs.get(statusIdentityKey);
    if (signature) {
      const familyKey = `family:${signature}`;
      const family = await kvs.get(familyKey);
      if (family?.status === 'open') {
        await kvs.set(familyKey, {
          ...family,
          status: 'resolved',
          lastUpdated: new Date().toISOString(),
          resolutionSource: 'bitbucket-build-status',
        });
      }
    }
    return { outputKey: 'accepted' };
  }

  const eventFingerprint = crypto
    .createHash('sha256')
    .update(`${statusIdentity}:FAILED`)
    .digest('hex');
  const eventKey = `bitbucket-webhook:${eventFingerprint}`;
  if (await kvs.get(eventKey)) return { outputKey: 'accepted' };

  const statusName = cleanLabel(status.name, statusKey);
  const description = String(status.description || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  const summary = `Bitbucket ${repositoryName} ${statusName} failed${description ? `: ${description}` : ''}`;
  const result = await ingestFailure({
    summary,
    repository: repositoryName,
    branch: 'unknown branch',
    pipelineId: statusKey,
    evidenceUrl: statusUrl,
    commit: commitHash,
  }, 'bitbucket');

  await kvs.set(statusIdentityKey, result.signature);
  await kvs.set(eventKey, { signature: result.signature, recordedAt: new Date().toISOString() });
  return { outputKey: 'accepted' };
}

function isValidBitbucketSignature(rawBody, signatureHeader, secret) {
  const match = String(signatureHeader || '').match(/^sha256=([a-f0-9]{64})$/i);
  if (!match) return false;
  const supplied = Buffer.from(match[1], 'hex');
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest();
  return supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
}

function getHeader(headers = {}, expectedName) {
  const name = Object.keys(headers).find((key) => key.toLowerCase() === expectedName);
  const value = name ? headers[name] : undefined;
  return Array.isArray(value) ? String(value[0] || '') : String(value || '');
}

function extractCommitHash(commitUrl) {
  try {
    const url = new URL(String(commitUrl || ''));
    if (url.hostname !== 'api.bitbucket.org') return '';
    const match = url.pathname.match(/\/commit\/([a-f0-9]{7,40})\/?$/i);
    return match ? match[1] : '';
  } catch {
    return '';
  }
}

async function linkFailureToIssue(payload) {
  const signature = String(payload?.signature || '');
  const issueKey = String(payload?.issueKey || '').trim().toUpperCase();
  if (!/^[a-f0-9]{16}$/i.test(signature)) return { error: 'That failure family could not be found.' };
  if (!/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) return { error: 'The current Jira issue key is unavailable.' };

  const key = `family:${signature}`;
  const family = await kvs.get(key);
  if (!family) return { error: 'That failure family could not be found.' };

  const updated = { ...family, jiraIssueKey: issueKey, lastUpdated: new Date().toISOString() };
  await kvs.set(key, updated);
  return { family: updated };
}

async function findOrCreateJiraIssue(payload = {}) {
  const signature = String(payload.signature || '');
  const projectKey = String(payload.projectKey || '').trim().toUpperCase();
  const issueTypeId = String(payload.issueTypeId || '').trim();

  if (!/^[a-f0-9]{16}$/i.test(signature)) return { error: 'That failure family could not be found.' };
  if (!/^[A-Z][A-Z0-9_]*$/.test(projectKey)) return { error: 'The current Jira project is unavailable.' };
  if (!/^\d+$/.test(issueTypeId)) return { error: 'The current Jira work item type is unavailable.' };

  const family = await kvs.get(`family:${signature}`);
  if (!family) return { error: 'That failure family could not be found.' };
  if (family.jiraIssueKey) return { alreadyLinked: family.jiraIssueKey };

  const phrase = escapeJqlPhrase(family.title);
  const jql = `project = ${projectKey} AND summary ~ "\\"${phrase}\\"" ORDER BY updated DESC`;
  const searchResponse = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      jql,
      maxResults: 5,
      fields: ['summary', 'status', 'issuetype'],
    }),
  });

  if (!searchResponse.ok) {
    throw await jiraResponseError(searchResponse, 'Could not search Jira for related issues.');
  }

  const searchData = await searchResponse.json();
  const matches = (searchData.issues || []).map((issue) => ({
    key: issue.key,
    summary: issue.fields?.summary || 'Untitled Jira issue',
    status: issue.fields?.status?.name || 'Unknown status',
    issueType: issue.fields?.issuetype?.name || 'Issue',
  }));

  if (matches.length) return { matches };

  const description = [
    `Created from PipeTrace failure family ${signature}.`,
    `Recorded occurrences: ${family.occurrenceCount}.`,
    `Repository: ${family.repository} · branch: ${family.branch}.`,
    `Latest pipeline: ${family.pipelineId}.`,
    'Source: synthetic PipeTrace demo input; this is not a live Bitbucket event.',
  ];
  const createResponse = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        issuetype: { id: issueTypeId },
        summary: family.title.slice(0, 255),
        description: {
          type: 'doc',
          version: 1,
          content: description.map((line) => ({
            type: 'paragraph',
            content: [{ type: 'text', text: line }],
          })),
        },
      },
    }),
  });

  if (!createResponse.ok) {
    throw await jiraResponseError(createResponse, 'Could not create a Jira issue for this failure.');
  }

  const createdIssue = await createResponse.json();
  const linked = await linkFailureToIssue({ signature, issueKey: createdIssue.key });
  if (linked.error) {
    return {
      createdIssue: { key: createdIssue.key, summary: family.title },
      warning: `Created ${createdIssue.key}, but could not save the PipeTrace link. ${linked.error}`,
    };
  }

  return {
    createdIssue: { key: createdIssue.key, summary: family.title },
    family: linked.family,
  };
}

async function searchConfluenceRunbooks(payload = {}) {
  const rawQuery = String(payload.query || '').trim().slice(0, 200);
  if (rawQuery.length < 3) return { error: 'Enter at least 3 characters to search Confluence.' };

  const phrase = rawQuery.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const cql = `type = page AND text ~ "${phrase}" ORDER BY lastmodified DESC`;
  const params = new URLSearchParams({ cql, limit: '5' });
  const response = await api.asUser().requestConfluence(route`/wiki/rest/api/search?${params}`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    if (response.status === 401) {
      throw new Error('Confluence access needs approval. Ask your site admin to approve PipeTrace, then try again.');
    }
    if (response.status === 403) {
      throw new Error('You may not have permission to view or search Confluence pages.');
    }
    throw new Error(details.message || 'Could not search Confluence runbooks.');
  }

  const data = await response.json();
  const base = data?._links?.base || data?.links?.base ||
    data.results?.find((page) => page?._links?.base || page?.links?.base)?._links?.base ||
    data.results?.find((page) => page?._links?.base || page?.links?.base)?.links?.base || '';
  return {
    pages: (data.results || []).slice(0, 5).map((page) => ({
      id: String(page.id || page.content?.id || page.entity?.id || page.entityRef?.idProperties?.id || ''),
      title: page.title || 'Untitled runbook',
      excerpt: String(page.excerpt || '').replace(/<[^>]*>/g, '').slice(0, 240),
      url: buildConfluencePageUrl(
        base,
        page._links?.webui || page.links?.webui || page.url ||
          page.resultGlobalContainer?.displayUrl || page.resultParentContainer?.displayUrl ||
          page.resourceType?.url ||
          ((page.id || page.content?.id || page.entity?.id || page.entityRef?.idProperties?.id)
            ? `/pages/viewpage.action?pageId=${encodeURIComponent(page.id || page.content?.id || page.entity?.id || page.entityRef?.idProperties?.id)}`
            : ''),
      ),
    })),
  };
}

function buildConfluencePageUrl(base, webuiPath) {
  try {
    const directUrl = parseConfluencePageUrl(webuiPath);
    if (directUrl) return directUrl;
    const baseUrl = new URL(String(base || ''));
    if (baseUrl.protocol !== 'https:' || !baseUrl.hostname.endsWith('.atlassian.net')) return '';
    const path = String(webuiPath || '');
    if (!path) return '';
    if (path.startsWith('/wiki/')) return new URL(path, baseUrl.origin).toString();
    const basePath = baseUrl.pathname.replace(/\/$/, '');
    const wikiBase = basePath.endsWith('/wiki') ? basePath : `${basePath}/wiki`;
    const suffix = path.startsWith('/') ? path : `/${path}`;
    return new URL(`${wikiBase}${suffix}`, baseUrl.origin).toString();
  } catch {
    return '';
  }
}

async function saveRunbookLink(payload = {}) {
  const signature = String(payload.signature || '');
  const pageId = String(payload.page?.id || '').trim();
  const title = String(payload.page?.title || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!/^[a-f0-9]{16}$/i.test(signature)) return { error: 'That failure family could not be found.' };
  if (!/^\d{1,30}$/.test(pageId) || !title) return { error: 'That Confluence page could not be saved.' };

  const url = parseConfluencePageUrl(payload.page?.url);
  if (!url) return { error: 'PipeTrace can save links to Confluence Cloud pages only.' };

  const key = `family:${signature}`;
  const family = await kvs.get(key);
  if (!family) return { error: 'That failure family could not be found.' };

  const existingRunbooks = Array.isArray(family.runbooks) ? family.runbooks : [];
  const runbooks = [
    { id: pageId, title, url, savedAt: new Date().toISOString() },
    ...existingRunbooks.filter((runbook) => String(runbook.id) !== pageId),
  ].slice(0, 5);
  const updated = { ...family, runbooks, lastUpdated: new Date().toISOString() };
  await kvs.set(key, updated);
  return { family: updated };
}

function parseConfluencePageUrl(value) {
  try {
    const url = new URL(String(value || ''));
    if (
      url.protocol !== 'https:' ||
      !url.hostname.endsWith('.atlassian.net') ||
      !url.pathname.startsWith('/wiki/')
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function escapeJqlPhrase(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
}

async function jiraResponseError(response, fallback) {
  const data = await response.json().catch(() => ({}));
  const details = [
    ...(Array.isArray(data.errorMessages) ? data.errorMessages : []),
    ...Object.values(data.errors || {}),
  ].filter(Boolean);
  if (response.status === 401) {
    return new Error('Jira access needs approval. Ask your Jira admin to approve PipeTrace, then try again.');
  }
  if (response.status === 403) {
    return new Error('You may not have permission to search or create issues in this Jira project.');
  }
  return new Error(details[0] || fallback);
}

async function setFailureStatus(payload) {
  const signature = String(payload?.signature || '');
  if (!/^[a-f0-9]{16}$/i.test(signature)) return { error: 'That failure family could not be found.' };

  const key = `family:${signature}`;
  const family = await kvs.get(key);
  if (!family) return { error: 'That failure family could not be found.' };

  const status = family.status === 'resolved' ? 'open' : 'resolved';
  const updated = { ...family, status, lastUpdated: new Date().toISOString() };
  await kvs.set(key, updated);
  return { family: updated };
}

async function getDashboard() {
  const { results } = await kvs
    .query()
    .where('key', WhereConditions.beginsWith('family:'))
    .limit(100)
    .getMany();

  return {
    bitbucketWebhookReady: Boolean(process.env.PIPETRACE_BITBUCKET_WEBHOOK_SECRET),
    families: results
      .map((entry) => entry.value)
      .sort((left, right) => right.lastSeen.localeCompare(left.lastSeen))
      .slice(0, 20),
  };
}

export async function getPipelineFailureFamilies(payload = {}) {
  const requestedStatus = String(payload?.status || 'open').toLowerCase();
  const statusFilter = ['open', 'resolved', 'all'].includes(requestedStatus)
    ? requestedStatus
    : 'open';
  const { results } = await kvs
    .query()
    .where('key', WhereConditions.beginsWith('family:'))
    .limit(100)
    .getMany();

  const families = results
    .map((entry) => entry.value)
    .filter((family) => statusFilter === 'all' || family.status === statusFilter)
    .sort((left, right) => right.occurrenceCount - left.occurrenceCount)
    .slice(0, 10)
    .map((family) => ({
      title: family.title,
      signature: family.signature,
      status: family.status,
      occurrenceCount: family.occurrenceCount,
      repository: family.repository,
      branch: family.branch,
      jiraIssueKey: family.jiraIssueKey,
      firstSeen: family.firstSeen,
      lastSeen: family.lastSeen,
      latestPipelineId: family.pipelineId,
      source: family.source === 'bitbucket' ? 'Bitbucket commit status' : 'synthetic demo',
      resolutionSource: family.resolutionSource || null,
      evidenceUrl: family.evidenceUrl || null,
      commit: family.commit || null,
      runbooks: Array.isArray(family.runbooks) ? family.runbooks : [],
    }));

  return {
    statusFilter,
    bitbucketWebhookSecretConfigured: Boolean(process.env.PIPETRACE_BITBUCKET_WEBHOOK_SECRET),
    families,
  };
}

function normalizedTitle(summary) {
  const firstLine = summary.split('\n')[0].trim();
  return firstLine.length > 100 ? `${firstLine.slice(0, 97)}...` : firstLine;
}

function cleanLabel(value, fallback) {
  const label = String(value || '').trim().slice(0, 100);
  return label || fallback;
}

function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}
