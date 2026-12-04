import process from 'node:process';
import enlacesBase from '../src/data/daypo.json' with { type: 'json' };
import bancosSimuladores from '../src/data/bancos.json' with { type: 'json' };

const REDIS_KEY_DAYPO = 'daypo:enlaces:v4';

const ORDEN_GRUPOS = [
  'Décimo semestre',
  'Noveno semestre',
  'Octavo semestre',
  'Séptimo semestre',
  'Sexto semestre',
  'Quinto semestre',
  'Cuarto semestre',
  'Tercer semestre',
  'Segundo semestre',
  'Primer semestre',
  'Examen de módulos',
  'Propedéutico',
  'Inspectoría',
  'Leyes y reglamentos',
  'Compras públicas',
  'CAM XXIII',
  'CAM XXII',
  'Cultura general militar',
  'CAM XXI'
];

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    }
  });

const getRedisConfig = () => {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return { url, token };
};

async function redisGet(key) {
  const { url, token } = getRedisConfig();
  if (!url || !token) return null;
  const res = await fetch(`${url}/get/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store'
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data?.result) return null;
  try {
    return typeof data.result === 'string' ? JSON.parse(data.result) : data.result;
  } catch {
    return null;
  }
}

async function redisSet(key, value) {
  const { url, token } = getRedisConfig();
  if (!url || !token) return false;
  const res = await fetch(`${url}/set/${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(JSON.stringify(value)),
    cache: 'no-store'
  });
  return res.ok;
}

const normalizarTexto = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/^\d+[_\-\s]+/, '')
    .replace(/\bCOFE\b/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();

const formatearMateria = (titulo) =>
  String(titulo || '')
    .replace(/^\d+[_\-\s]+/, '')
    .replace(/_/g, ' ')
    .replace(/\s*-?\s*COFE\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

const mapearGrupoDesdeCarpeta = (banco) => {
  const cat = String(banco.categoria || '').toUpperCase();
  const sub = normalizarTexto(banco.subcategoria || banco.semestre || '');

  if (cat.startsWith('MILITAR')) {
    if (sub.includes('INSPECTORIA')) return { categoria: 'MILITAR', grupo: 'Inspectoría' };
    if (sub.includes('LEYES') || sub.includes('REGLAMENTO')) return { categoria: 'MILITAR', grupo: 'Leyes y reglamentos' };
    if (sub.includes('COMPRAS')) return { categoria: 'MILITAR', grupo: 'Compras públicas' };
    if (sub.includes('CAM XXIII')) return { categoria: 'MILITAR', grupo: 'CAM XXIII' };
    if (sub.includes('CAM XXII')) return { categoria: 'MILITAR', grupo: 'CAM XXII' };
    if (sub.includes('CAM XXI')) return { categoria: 'MILITAR', grupo: 'CAM XXI' };
    if (sub.includes('CULTURA')) return { categoria: 'MILITAR', grupo: 'Cultura general militar' };
    return { categoria: 'MILITAR', grupo: banco.subcategoria || 'Militar' };
  }

  if (sub.includes('DECIMO') || sub.includes('10')) return { categoria: 'UNEMI', grupo: 'Décimo semestre' };
  if (sub.includes('NOVENO') || sub.includes('9')) return { categoria: 'UNEMI', grupo: 'Noveno semestre' };
  if (sub.includes('OCTAVO') || sub.includes('8')) return { categoria: 'UNEMI', grupo: 'Octavo semestre' };
  if (sub.includes('SEPTIMO') || sub.includes('7')) return { categoria: 'UNEMI', grupo: 'Séptimo semestre' };
  if (sub.includes('SEXTO') || sub.includes('6')) return { categoria: 'UNEMI', grupo: 'Sexto semestre' };
  if (sub.includes('QUINTO') || sub.includes('5')) return { categoria: 'UNEMI', grupo: 'Quinto semestre' };
  if (sub.includes('CUARTO') || sub.includes('4')) return { categoria: 'UNEMI', grupo: 'Cuarto semestre' };
  if (sub.includes('TERCER') || sub.includes('3')) return { categoria: 'UNEMI', grupo: 'Tercer semestre' };
  if (sub.includes('SEGUNDO') || sub.includes('2')) return { categoria: 'UNEMI', grupo: 'Segundo semestre' };
  if (sub.includes('PRIMER') || sub.includes('1')) return { categoria: 'UNEMI', grupo: 'Primer semestre' };
  if (sub.includes('MODULO') || sub.includes('COMPLEXIVO')) return { categoria: 'UNEMI', grupo: 'Examen de módulos' };
  if (sub.includes('PROPED')) return { categoria: 'UNEMI', grupo: 'Propedéutico' };

  return { categoria: 'UNEMI', grupo: 'Primer semestre' };
};

const ordenarEnlaces = (lista) =>
  [...lista].sort((a, b) => {
    const idxA = ORDEN_GRUPOS.indexOf(a.grupo);
    const idxB = ORDEN_GRUPOS.indexOf(b.grupo);
    const posA = idxA === -1 ? 999 : idxA;
    const posB = idxB === -1 ? 999 : idxB;
    if (posA !== posB) return posA - posB;
    return String(a.materia || '').localeCompare(String(b.materia || ''), 'es');
  });

const construirCatalogoExacto = () => {
  const basePorId = new Map();
  const basePorNombre = new Map();

  for (const item of enlacesBase) {
    basePorId.set(item.id, item);
    basePorNombre.set(normalizarTexto(item.materia), item);
  }

  // Generar exactamente 1 tarjeta por cada uno de los 72 bancos de tus carpetas
  const listaExacta = bancosSimuladores.map((banco) => {
    const coincidencia =
      basePorId.get(banco.id)
      || basePorNombre.get(normalizarTexto(banco.titulo || banco.id));

    const { categoria, grupo } = mapearGrupoDesdeCarpeta(banco);

    if (coincidencia) {
      return {
        ...coincidencia,
        categoria,
        grupo
      };
    }

    return {
      id: banco.id,
      materia: formatearMateria(banco.titulo || banco.id),
      categoria,
      grupo,
      url: `https://www.daypo.com/${banco.id}.html`,
      descripcion: `${categoria} ${grupo}`.toUpperCase(),
      autor: 'COQUE FÉLIX',
      fechaCreacion: banco.fechaCreacion || new Date().toISOString().slice(0, 10),
      categoriaDaypo: 'Otros',
      preguntas: Array.isArray(banco.preguntas) ? banco.preguntas.length : 0
    };
  });

  return ordenarEnlaces(listaExacta);
};

export async function sincronizarDaypo() {
  const listaFinal = construirCatalogoExacto();
  await redisSet(REDIS_KEY_DAYPO, listaFinal);

  return {
    enlaces: listaFinal,
    agregados: 0,
    total: listaFinal.length,
    ultimaSincronizacion: new Date().toISOString()
  };
}

export async function GET(request) {
  const url = new URL(request.url);
  const forzarSync = url.searchParams.get('sync') === '1';

  if (forzarSync) {
    try {
      const resultado = await sincronizarDaypo();
      return jsonResponse(resultado);
    } catch (error) {
      return jsonResponse({
        error: error instanceof Error ? error.message : 'No se pudo sincronizar.'
      }, 502);
    }
  }

  try {
    const guardados = await redisGet(REDIS_KEY_DAYPO);
    if (Array.isArray(guardados) && guardados.length === bancosSimuladores.length) {
      return jsonResponse({ enlaces: ordenarEnlaces(guardados), origen: 'redis' });
    }
    const actualizado = await sincronizarDaypo();
    return jsonResponse({ enlaces: actualizado.enlaces, origen: 'sync-1a1' });
  } catch (error) {
    console.error('Error sincronizando Daypo 1:1:', error);
  }

  return jsonResponse({ enlaces: construirCatalogoExacto(), origen: 'local' });
}