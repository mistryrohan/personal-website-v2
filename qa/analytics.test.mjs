import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { runInNewContext } from 'node:vm';

test('GA4 stays off without a hosted ID and never queues the query or fragment', async () => {
  const { outputFiles } = await build({
    entryPoints: ['src/analytics.ts'],
    bundle: true,
    format: 'iife',
    globalName: 'analytics',
    write: false,
  });
  const scripts = [];
  const pageEvents = {};
  const context = {
    window: { addEventListener: (event, listener) => (pageEvents[event] = listener) },
    location: {
      protocol: 'https:',
      origin: 'https://example.com',
      pathname: '/me',
      search: '?email=hidden',
      hash: '#private',
    },
    document: {
      readyState: 'loading',
      createElement: () => ({}),
      head: { append: (el) => scripts.push(el) },
    },
  };
  runInNewContext(outputFiles[0].text, context);
  const { startAnalytics, track } = context.analytics;
  startAnalytics();
  startAnalytics('invalid');
  track('resume_download');
  context.location.protocol = 'file:';
  startAnalytics('G-TEST123456');
  assert.equal(scripts.length, 0);
  assert.equal(context.window.dataLayer, undefined);
  context.location.protocol = 'https:';
  startAnalytics('G-TEST123456');
  startAnalytics('G-TEST123456');
  track('project_select', 4);
  assert.equal(scripts.length, 0, 'Google waits until the page has loaded');
  pageEvents.load();
  assert.equal(scripts.length, 1);
  const queue = context.window.dataLayer;
  assert.equal(queue.length, 3);
  assert.equal(queue[1][2].page_location, 'https://example.com/me');
  // Overriding the referrer would hide which sites visitors come from.
  assert.equal('page_referrer' in queue[1][2], false);
  assert.equal(queue[2][1], 'project_select');
  assert.equal(queue[2][2].project_number, 4);
  assert.doesNotMatch(JSON.stringify(queue), /hidden|private/);
});
