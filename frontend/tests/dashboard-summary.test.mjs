import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAnonymizedSummaryFacts,
  resolveInternalChatEndpoint,
} from '../../supabase/functions/_shared/dashboardSummaryCore.ts';

test('model facts include only scoped aggregates, never participant or project identifiers', () => {
  const facts = buildAnonymizedSummaryFacts(
    [
      { id: 'visible-1', status: 'active' },
      { id: 'visible-2', status: 'completed' },
    ],
    [
      {
        id: 'project-visible',
        status: 'in_progress',
        memberEnrollmentIds: ['visible-1', 'hidden-1'],
        milestones: [
          { status: 'completed', assigneeEnrollmentId: 'visible-1' },
          { status: 'overdue', assigneeEnrollmentId: 'hidden-1' },
        ],
      },
      {
        id: 'project-hidden',
        status: 'completed',
        memberEnrollmentIds: ['hidden-1'],
        milestones: [],
      },
    ],
    { startDate: '2026-01-01', endDate: '2026-06-30' }
  );
  const serialized = JSON.stringify(facts);

  assert.equal(facts.participants.total, 2);
  assert.equal(facts.participants.byStatus.active, 1);
  assert.equal(facts.participants.byStatus.completed, 1);
  assert.equal(facts.projects.total, 1);
  assert.equal(facts.projects.visibleMemberships, 1);
  assert.equal(facts.projects.milestoneStatuses.completed, 1);
  assert.equal(facts.projects.milestoneStatuses.overdue, 0);
  assert.doesNotMatch(
    serialized,
    /visible-1|hidden-1|project-visible|project-hidden|unit-a|unit-b/
  );
});

test('endpoint must use an allowlisted internal HTTPS host', () => {
  const allowedHosts = ['ai.internal.example'];

  assert.equal(
    resolveInternalChatEndpoint(
      'https://ai.internal.example/v1/chat/completions',
      allowedHosts
    ),
    'https://ai.internal.example/v1/chat/completions'
  );
  assert.equal(
    resolveInternalChatEndpoint('https://api.openai.com/v1/chat/completions', allowedHosts),
    null
  );
  assert.equal(
    resolveInternalChatEndpoint('http://ai.internal.example/v1/chat/completions', allowedHosts),
    null
  );
  assert.equal(
    resolveInternalChatEndpoint(
      'https://user:pass@ai.internal.example/v1/chat/completions',
      allowedHosts
    ),
    null
  );
});
