import crypto from 'node:crypto';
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
  ingestFailure: async ({ payload }) => ingestFailure(payload),
  linkFailureToIssue: async ({ payload }) => linkFailureToIssue(payload),
  setFailureStatus: async ({ payload }) => setFailureStatus(payload),
});

async function ingestFailure(payload) {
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
        jiraIssueKey: null,
        occurrences: [occurrence],
      };

  await kvs.set(key, family);

  return {
    signature,
    duplicate: Boolean(existing),
    family,
  };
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
      source: 'synthetic demo',
    }));

  return {
    statusFilter,
    liveBitbucketIngestionEnabled: false,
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
