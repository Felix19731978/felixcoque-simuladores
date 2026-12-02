import { ejecutarComandoUpstash, obtenerConfiguracionUpstash } from '../server/upstash.js';

const CLAVES_ESTADISTICAS = [
  'cofe:estadisticas:completados',
  'cofe:estadisticas:evaluadas',
  'cofe:estadisticas:aciertos'
];

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    }
  });

const convertirContador = (valor) => {
  const contador = valor === null ? 0 : Number(valor);
  if (!Number.isSafeInteger(contador) || contador < 0) {
    throw new Error('Upstash devolvió un contador inválido.');
  }
  return contador;
};

const crearEstadisticas = (valores) => {
  if (!Array.isArray(valores) || valores.length !== CLAVES_ESTADISTICAS.length) {
    throw new Error('Upstash devolvió una cantidad de estadísticas inválida.');
  }

  const [completados, evaluadas, aciertos] = valores.map(convertirContador);
  if (aciertos > evaluadas) {
    throw new Error('Upstash devolvió una puntuación global inválida.');
  }

  return { completados, evaluadas, aciertos };
};

export async function GET() {
  const configuracion = obtenerConfiguracionUpstash();
  if (!configuracion) {
    return jsonResponse({
      error: 'Configura UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN en las variables Production de Vercel.'
    }, 503);
  }

  try {
    const resultado = await ejecutarComandoUpstash(configuracion, '', ['MGET', ...CLAVES_ESTADISTICAS]);
    return jsonResponse({ stats: crearEstadisticas(resultado.result) });
  } catch (error) {
    console.error('No se pudieron leer las estadísticas globales.', error);
    return jsonResponse({ error: 'No se pudieron cargar las estadísticas globales.' }, 502);
  }
}

export async function POST(request) {
  const configuracion = obtenerConfiguracionUpstash();
  if (!configuracion) {
    return jsonResponse({
      error: 'Configura UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN en las variables Production de Vercel.'
    }, 503);
  }

  let datos;
  try {
    datos = await request.json();
  } catch {
    return jsonResponse({ error: 'El resultado enviado no es JSON válido.' }, 400);
  }

  const { preguntasEvaluadas, aciertos } = datos ?? {};
  if (
    !Number.isSafeInteger(preguntasEvaluadas)
    || preguntasEvaluadas < 1
    || preguntasEvaluadas > 1000
    || !Number.isSafeInteger(aciertos)
    || aciertos < 0
    || aciertos > preguntasEvaluadas
  ) {
    return jsonResponse({ error: 'El resultado del simulador contiene cantidades inválidas.' }, 400);
  }

  try {
    const comandos = [
      ['INCRBY', CLAVES_ESTADISTICAS[0], 1],
      ['INCRBY', CLAVES_ESTADISTICAS[1], preguntasEvaluadas],
      ['INCRBY', CLAVES_ESTADISTICAS[2], aciertos]
    ];
    const resultados = await ejecutarComandoUpstash(configuracion, '/multi-exec', comandos);
    if (!Array.isArray(resultados) || resultados.length !== comandos.length) {
      throw new Error('Upstash devolvió un resultado de transacción inválido.');
    }

    return jsonResponse({
      stats: crearEstadisticas(resultados.map((resultado) => resultado?.result))
    });
  } catch (error) {
    console.error('No se pudo registrar el resultado global.', error);
    return jsonResponse({ error: 'No se pudo registrar el resultado global.' }, 502);
  }
}
