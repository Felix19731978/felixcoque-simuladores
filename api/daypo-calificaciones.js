import { createHash } from 'node:crypto';
import enlacesDaypo from '../src/data/daypo.json' with { type: 'json' };
import bancosGenerados from '../src/data/bancos.json' with { type: 'json' };
import { ejecutarComandoUpstash, obtenerConfiguracionUpstash } from '../server/upstash.js';

const CATALOGOS_CALIFICABLES = {
  daypo: {
    ids: new Set(enlacesDaypo.map((enlace) => enlace.id)),
    prefijo: 'cofe:daypo:calificaciones'
  },
  simulador: {
    ids: new Set(bancosGenerados.map((simulador) => simulador.id)),
    prefijo: 'cofe:simulador:calificaciones'
  }
};
const SCRIPT_CALIFICAR = `
local rating = tonumber(ARGV[1])
local raw = redis.call('GET', KEYS[1])
local stats = {count = 0, sum = 0}
if raw then
  stats = cjson.decode(raw)
end
local previous = redis.call('GET', KEYS[2])
if previous then
  stats.sum = tonumber(stats.sum) - tonumber(previous) + rating
else
  stats.count = tonumber(stats.count) + 1
  stats.sum = tonumber(stats.sum) + rating
end
redis.call('SET', KEYS[1], cjson.encode(stats))
redis.call('SET', KEYS[2], rating)
return {stats.count, stats.sum, rating}
`;

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    }
  });

const esIdentificadorVotanteValido = (identificador) => (
  typeof identificador === 'string'
  && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(identificador)
);

const obtenerHashVotante = (identificador) =>
  createHash('sha256').update(identificador).digest('hex');

const convertirEntero = (valor, minimo = 0) => {
  const numero = Number(valor);
  if (!Number.isSafeInteger(numero) || numero < minimo) {
    throw new Error('Upstash devolvió un valor de calificación inválido.');
  }
  return numero;
};

const crearResumenCalificacion = (suma, cantidad, miCalificacion) => {
  const total = convertirEntero(suma);
  const votos = convertirEntero(cantidad);
  const votoActual = miCalificacion === null ? null : convertirEntero(miCalificacion, 1);
  if (
    total > votos * 5
    || (votos === 0 && total !== 0)
    || (votos > 0 && total < votos)
    || (votoActual !== null && votoActual > 5)
  ) {
    throw new Error('Upstash devolvió un resumen de calificaciones inconsistente.');
  }

  return {
    promedio: votos === 0 ? 0 : Math.round((total / votos) * 10) / 10,
    cantidad: votos,
    miCalificacion: votoActual
  };
};

const obtenerCatalogo = (tipo) => (
  Object.prototype.hasOwnProperty.call(CATALOGOS_CALIFICABLES, tipo)
    ? CATALOGOS_CALIFICABLES[tipo]
    : null
);

const leerIdsSolicitados = (url, catalogo) => {
  const parametro = url.searchParams.get('ids');
  const ids = parametro ? parametro.split(',') : [...catalogo.ids];
  if (
    ids.length < 1
    || ids.length > catalogo.ids.size
    || new Set(ids).size !== ids.length
    || ids.some((id) => !catalogo.ids.has(id))
  ) {
    return null;
  }
  return ids;
};

export async function GET(request) {
  const configuracion = obtenerConfiguracionUpstash();
  if (!configuracion) {
    return jsonResponse({
      error: 'Configura UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN en las variables Production de Vercel.'
    }, 503);
  }

  const url = new URL(request.url);
  const tipo = url.searchParams.get('type') ?? 'daypo';
  const catalogo = obtenerCatalogo(tipo);
  const identificadorVotante = url.searchParams.get('visitorId');
  const ids = catalogo ? leerIdsSolicitados(url, catalogo) : null;
  if (!catalogo || !esIdentificadorVotanteValido(identificadorVotante) || !ids) {
    return jsonResponse({ error: 'La consulta de calificaciones contiene datos inválidos.' }, 400);
  }

  try {
    const hashVotante = obtenerHashVotante(identificadorVotante);
    const claves = ids.flatMap((id) => [
      `${catalogo.prefijo}:${id}`,
      `${catalogo.prefijo}:${id}:voto:${hashVotante}`
    ]);
    const resultado = await ejecutarComandoUpstash(configuracion, '', ['MGET', ...claves]);
    if (!Array.isArray(resultado.result) || resultado.result.length !== claves.length) {
      throw new Error('Upstash devolvió una lista de calificaciones inválida.');
    }

    const calificaciones = Object.fromEntries(ids.map((id, indice) => {
      const datosAgregados = resultado.result[indice * 2];
      const votoGuardado = resultado.result[(indice * 2) + 1];
      let suma = 0;
      let cantidad = 0;

      if (datosAgregados !== null) {
        const agregados = JSON.parse(datosAgregados);
        suma = agregados.sum;
        cantidad = agregados.count;
      }

      return [
        id,
        crearResumenCalificacion(suma, cantidad, votoGuardado)
      ];
    }));

    return jsonResponse({ calificaciones });
  } catch (error) {
    console.error(`No se pudieron leer las calificaciones de ${tipo}.`, error);
    return jsonResponse({ error: `No se pudieron cargar las calificaciones de ${tipo}.` }, 502);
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
    return jsonResponse({ error: 'La calificación enviada no es JSON válido.' }, 400);
  }

  const { id, rating, visitorId, type = 'daypo' } = datos ?? {};
  const catalogo = obtenerCatalogo(type);
  if (
    !catalogo?.ids.has(id)
    || !esIdentificadorVotanteValido(visitorId)
    || !Number.isSafeInteger(rating)
    || rating < 1
    || rating > 5
  ) {
    return jsonResponse({ error: 'La calificación debe ser de 1 a 5 estrellas para un test válido.' }, 400);
  }

  try {
    const hashVotante = obtenerHashVotante(visitorId);
    const resultado = await ejecutarComandoUpstash(configuracion, '', [
      'EVAL',
      SCRIPT_CALIFICAR,
      2,
      `${catalogo.prefijo}:${id}`,
      `${catalogo.prefijo}:${id}:voto:${hashVotante}`,
      rating
    ]);
    const valores = resultado.result;
    if (!Array.isArray(valores) || valores.length !== 3) {
      throw new Error('Upstash devolvió un resultado de calificación inválido.');
    }

    return jsonResponse({
      calificacion: crearResumenCalificacion(valores[1], valores[0], valores[2])
    });
  } catch (error) {
    console.error(`No se pudo guardar la calificación de ${type}.`, error);
    return jsonResponse({ error: `No se pudo guardar la calificación de ${type}.` }, 502);
  }
}
