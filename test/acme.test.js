import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkIntegration,
  checkWebOnly,
  fakeFetch,
} from '@gorihq/integration-kit/test';
import acme from '../src/index.js';

const tool = acme.tools[0];
const run = (input, fetch, secrets = { apiKey: 'k-1' }) =>
  tool.run({ input, secrets, fetch });

test("passes core's startup checks and uses Web APIs only", () => {
  checkIntegration(acme);
  checkWebOnly(import.meta.resolve('../src/index.js'));
});

test('reads a thing', async () => {
  const fetch = fakeFetch(() => ({ id: 't1', name: 'Thing' }));
  assert.deepEqual(await run({ id: 't1' }, fetch), {
    status: 200,
    data: { id: 't1', name: 'Thing' },
    providerAttempts: 1,
  });
  assert.equal(fetch.calls[0].url, 'https://api.acme.test/things/t1');
  assert.equal(fetch.calls[0].headers.authorization, 'Bearer k-1');
});

test('rejects invalid input', () => {
  for (const input of [{}, { id: '' }, { id: 1 }, null])
    assert.equal(tool.parse(input), null);
  assert.deepEqual(tool.parse({ id: 't1' }), { id: 't1' });
});

test('missing credentials make no provider call', async () => {
  const fetch = fakeFetch(() => assert.fail('fetch was called'));
  assert.deepEqual(await run({ id: 't1' }, fetch, {}), {
    status: 503,
    error: 'provider_not_configured',
  });
  assert.equal(fetch.calls.length, 0);
});

test('not found', async () => {
  const fetch = fakeFetch(() => new Response('{}', { status: 404 }));
  assert.deepEqual(await run({ id: 'nope' }, fetch), {
    status: 404,
    error: 'not_found',
    providerAttempts: 1,
  });
});

test('a provider error does not forward its body', async () => {
  const fetch = fakeFetch(
    () => new Response('secret-token-in-body', { status: 500 }),
  );
  const result = await run({ id: 't1' }, fetch);
  assert.deepEqual(result, {
    status: 502,
    error: 'provider_error',
    providerAttempts: 1,
  });
  assert.doesNotMatch(JSON.stringify(result), /secret-token-in-body/);
});

test('a network failure is provider_unavailable', async () => {
  const fetch = fakeFetch(() => new Error('down'));
  assert.deepEqual(await run({ id: 't1' }, fetch), {
    status: 502,
    error: 'provider_unavailable',
    providerAttempts: 1,
  });
});
