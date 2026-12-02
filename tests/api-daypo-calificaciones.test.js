import assert from 'node:assert/strict';
import process from 'node:process';
import test from 'node:test';
import { GET, POST } from '../api/daypo-calificaciones.js';

const ID_VOTANTE = '123e4567-e89b-12d3-a456-426614174000';
const ID_TEST = 'practicas-laborales-i-cofe';
const ID_TEST_SECUNDARIO = 'inteligencia-artificial-cofe';

const prepararConfiguracion = (t, fetchSimulado) => {
  const envKeys = ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'];
  const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;

  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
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

test('lee promedios globales y el voto guardado del navegador', async (t) => {
  let requestBody;
  prepararConfiguracion(t, async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify({
      result: [
        '{"sum":9,"count":2}',
        '4',
        null,
        null
      ]
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  const parametros = new URLSearchParams({
    visitorId: ID_VOTANTE,
    ids: `${ID_TEST},${ID_TEST_SECUNDARIO}`
  });
  const response = await GET(new Request(`https://example.com/api/daypo-calificaciones?${parametros}`));

  assert.equal(response.status, 200);
  assert.equal(requestBody[0], 'MGET');
  assert.equal(requestBody.length, 5);
  assert.equal(requestBody[1], `cofe:daypo:calificaciones:${ID_TEST}`);
  assert.equal(requestBody[2].startsWith(`cofe:daypo:calificaciones:${ID_TEST}:voto:`), true);
  assert.equal(JSON.stringify(requestBody).includes(ID_VOTANTE), false);
  assert.deepEqual(await response.json(), {
    calificaciones: {
      [ID_TEST]: { promedio: 4.5, cantidad: 2, miCalificacion: 4 },
      [ID_TEST_SECUNDARIO]: { promedio: 0, cantidad: 0, miCalificacion: null }
    }
  });
});

test('guarda o cambia el voto y devuelve el promedio actualizado', async (t) => {
  let requestBody;
  prepararConfiguracion(t, async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify({
      result: [3, 13, 5]
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  const request = new Request('https://example.com/api/daypo-calificaciones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: ID_TEST, rating: 5, visitorId: ID_VOTANTE })
  });
  const response = await POST(request);

  assert.equal(response.status, 200);
  assert.equal(requestBody[0], 'EVAL');
  assert.equal(requestBody[2], 2);
  assert.equal(requestBody[3], `cofe:daypo:calificaciones:${ID_TEST}`);
  assert.equal(requestBody[4].startsWith(`cofe:daypo:calificaciones:${ID_TEST}:voto:`), true);
  assert.equal(JSON.stringify(requestBody).includes(ID_VOTANTE), false);
  assert.match(requestBody[1], /if previous then/);
  assert.deepEqual(await response.json(), {
    calificacion: { promedio: 4.3, cantidad: 3, miCalificacion: 5 }
  });
});

test('mantiene las calificaciones de simuladores internos separadas de Daypo', async (t) => {
  let requestBody;
  prepararConfiguracion(t, async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ result: [1, 5, 5] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  const response = await POST(new Request('https://example.com/api/daypo-calificaciones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: ID_TEST,
      rating: 5,
      visitorId: ID_VOTANTE,
      type: 'simulador'
    })
  }));

  assert.equal(response.status, 200);
  assert.equal(requestBody[3], `cofe:simulador:calificaciones:${ID_TEST}`);
  assert.equal(requestBody[4].startsWith(`cofe:simulador:calificaciones:${ID_TEST}:voto:`), true);
  assert.deepEqual(await response.json(), {
    calificacion: { promedio: 5, cantidad: 1, miCalificacion: 5 }
  });
});

test('lee las calificaciones globales del simulador con un espacio de claves independiente', async (t) => {
  let requestBody;
  prepararConfiguracion(t, async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ result: ['{"sum":4,"count":1}', '4'] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  });

  const parametros = new URLSearchParams({
    visitorId: ID_VOTANTE,
    ids: ID_TEST,
    type: 'simulador'
  });
  const response = await GET(new Request(`https://example.com/api/daypo-calificaciones?${parametros}`));

  assert.equal(response.status, 200);
  assert.equal(requestBody[1], `cofe:simulador:calificaciones:${ID_TEST}`);
  assert.equal(requestBody[2].startsWith(`cofe:simulador:calificaciones:${ID_TEST}:voto:`), true);
  assert.deepEqual(await response.json(), {
    calificaciones: {
      [ID_TEST]: { promedio: 4, cantidad: 1, miCalificacion: 4 }
    }
  });
});

test('rechaza tipos de calificación desconocidos antes de consultar Redis', async (t) => {
  let fetchInvocado = false;
  prepararConfiguracion(t, async () => {
    fetchInvocado = true;
    throw new Error('No debe ejecutarse');
  });

  const response = await POST(new Request('https://example.com/api/daypo-calificaciones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: ID_TEST,
      rating: 5,
      visitorId: ID_VOTANTE,
      type: 'toString'
    })
  }));

  assert.equal(response.status, 400);
  assert.equal(fetchInvocado, false);
});

test('rechaza calificaciones fuera del catálogo o del rango de estrellas', async (t) => {
  let fetchInvocado = false;
  prepararConfiguracion(t, async () => {
    fetchInvocado = true;
    throw new Error('No debe ejecutarse');
  });

  const request = new Request('https://example.com/api/daypo-calificaciones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 'otro-test', rating: 6, visitorId: ID_VOTANTE })
  });
  const response = await POST(request);

  assert.equal(response.status, 400);
  assert.equal(fetchInvocado, false);
});
