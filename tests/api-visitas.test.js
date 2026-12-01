import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';
import { POST } from '../api/visitas.js';

test('increments the configured CounterAPI workspace and slug', async (t) => {
  const envKeys = [
    'COUNTERAPI_WORKSPACE',
    'COUNTERAPI_API_KEY',
    'COUNTERAPI_COUNTER_SLUG'
  ];
  const originalEnv = Object.fromEntries(
    envKeys.map((key) => [key, process.env[key]])
  );
  const originalFetch = globalThis.fetch;

  t.after(() => {
    for (const key of envKeys) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
    globalThis.fetch = originalFetch;
  });

  process.env.COUNTERAPI_WORKSPACE = "team's workspace";
  process.env.COUNTERAPI_API_KEY = 'test-token';
  process.env.COUNTERAPI_COUNTER_SLUG = 'first-counter-6409';

  let requestUrl;
  let requestHeaders;
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestHeaders = options.headers;
    return new Response(JSON.stringify({ data: { up_count: 7 } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  };

  const response = await POST();

  assert.equal(response.status, 200);
  assert.equal(requestUrl, "https://api.counterapi.dev/v2/team's%20workspace/first-counter-6409/up");
  assert.equal(requestHeaders.Authorization, 'Bearer test-token');
  assert.deepEqual(await response.json(), { visitas: 7 });
});
