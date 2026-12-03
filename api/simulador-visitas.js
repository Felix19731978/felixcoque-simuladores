import { ejecutarComandoUpstash, obtenerConfiguracionUpstash } from '../server/upstash.js';

const CLAVE_VISITAS_HASH = 'cofe:simuladores:visitas';
const PATRON_ID_SIMULADOR = /^[a-z0-9-]{1,120}$/i;

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    }
  });

const parsearMapaVisitas = (resultadoHgetall) => {
  const visitas = {};
  if (!Array.isArray(resultadoHgetall)) return visitas;

  for (let i = 0; i < resultadoHgetall.length; i += 2) {
    const id = resultadoHgetall[i];
    const cantidad = Number(resultadoHgetall[i + 1]);
    if (typeof id === 'string' && Number.isSafeInteger(cantidad) && cantidad >= 0) {
      visitas[id] = cantidad;
    }
  }
  return visitas;
};

export async function GET() {
  const configuracion = obtenerConfiguracionUpstash();
  if (!configuracion) {
    return jsonResponse({
      error: 'Configura UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN en Vercel.'
    }, 503);
  }

  try {
    const respuesta = await ejecutarComandoUpstash(configuracion, '', ['HGETALL', CLAVE_VISITAS_HASH]);
    return jsonResponse({ visitas: parsearMapaVisitas(respuesta.result) });
  } catch (error) {
    console.error('No se pudieron leer las visitas por simulador.', error);
    return jsonResponse({ error: 'No se pudieron cargar las visitas por simulador.' }, 502);
  }
}

export async function POST(request) {
  const configuracion = obtenerConfiguracionUpstash();
  if (!configuracion) {
    return jsonResponse({
      error: 'Configura UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN en Vercel.'
    }, 503);
  }

  let datos;
  try {
    datos = await request.json();
  } catch {
    return jsonResponse({ error: 'El cuerpo enviado no es JSON válido.' }, 400);
  }

  const id = typeof datos?.id === 'string' ? datos.id.trim() : '';
  if (!PATRON_ID_SIMULADOR.test(id)) {
    return jsonResponse({ error: 'Identificador de simulador inválido.' }, 400);
  }

  try {
    const respuesta = await ejecutarComandoUpstash(configuracion, '', ['HINCRBY', CLAVE_VISITAS_HASH, id, 1]);
    const total = Number(respuesta.result);
    if (!Number.isSafeInteger(total) || total < 1) {
      throw new Error('Upstash devolvió un contador de visita inválido.');
    }

    return jsonResponse({ id, visitas: total });
  } catch (error) {
    console.error('No se pudo registrar la visita del simulador.', error);
    return jsonResponse({ error: 'No se pudo registrar la visita del simulador.' }, 502);
  }
}