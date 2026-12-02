import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';
import { GET, POST } from '../api/progreso.js';

const prepararConfiguracion = (t, fetchSimulado) => {
  const envKeys = ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'];
  const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;

  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io/';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'test-token';
  globalThis.fetch = fetchSimulado;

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
};

test('registra una finalización en una transacción global atómica', async (t) => {
  let requestUrl;
  let requestHeaders;
  let requestBody;
  prepararConfiguracion(t, async (url, options) => {
    requestUrl = url;
    requestHeaders = options.headers;
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify([
      { result: 3 },
      { result: 28 },
      { result: 21 }
    ]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  const request = new Request('https://example.com/api/progreso', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preguntasEvaluadas: 10, aciertos: 7 })
  });
  const response = await POST(request);

  assert.equal(response.status, 200);
  assert.equal(requestUrl, 'https://example.upstash.io/multi-exec');
  assert.equal(requestHeaders.Authorization, 'Bearer test-token');
  assert.deepEqual(requestBody, [
    ['INCRBY', 'cofe:estadisticas:completados', 1],
    ['INCRBY', 'cofe:estadisticas:evaluadas', 10],
    ['INCRBY', 'cofe:estadisticas:aciertos', 7]
  ]);
  assert.deepEqual(await response.json(), {
    stats: { completados: 3, evaluadas: 28, aciertos: 21 }
  });
});

test('lee las métricas globales actuales', async (t) => {
  let requestUrl;
  let requestBody;
  prepararConfiguracion(t, async (url, options) => {
    requestUrl = url;
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ result: ['3', '28', '21'] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  const response = await GET();

  assert.equal(response.status, 200);
  assert.equal(requestUrl, 'https://example.upstash.io');
  assert.deepEqual(requestBody, [
    'MGET',
    'cofe:estadisticas:completados',
    'cofe:estadisticas:evaluadas',
    'cofe:estadisticas:aciertos'
  ]);
  assert.deepEqual(await response.json(), {
    stats: { completados: 3, evaluadas: 28, aciertos: 21 }
  });
});

test('devuelve ceros cuando todavía no hay finalizaciones guardadas', async (t) => {
  prepararConfiguracion(t, async () => new Response(JSON.stringify({
    result: [null, null, null]
  }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  }));

  const response = await GET();

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    stats: { completados: 0, evaluadas: 0, aciertos: 0 }
  });
});

test('rechaza resultados inválidos antes de contactar el almacenamiento', async (t) => {
  let fetchInvocado = false;
  prepararConfiguracion(t, async () => {
    fetchInvocado = true;
    throw new Error('No debe ejecutarse');
  });

  const request = new Request('https://example.com/api/progreso', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preguntasEvaluadas: 3, aciertos: 4 })
  });
  const response = await POST(request);

  assert.equal(response.status, 400);
  assert.equal(fetchInvocado, false);
});
