import process from 'node:process';
import enlacesBase from '../src/data/daypo.json' with { type: 'json' };
import bancosSimuladores from '../src/data/bancos.json' with { type: 'json' };

const PERFIL_DAYPO_BASE = 'https://www.daypo.com/autores.php?t=373507';
const REDIS_KEY_DAYPO = 'daypo:enlaces:v1';

const SLUGS_EXCLUIDOS = new Set([
  'crear-test',
  'videotutoriales',
  'condiciones-de-uso',
  'proteccion-de-datos',
  'contacto',
  'ayuda',
  'faq',
  'privacidad',
  'aviso-legal',
  'cookies',
  'index',
  'registro',
  'login',
  'recuperar'
]);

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

const decodificarHtmlBuffer = (buffer) => {
  const utf8 = new TextDecoder('utf-8').decode(buffer);
  if (!utf8.includes('\uFFFD')) return utf8;
  return new TextDecoder('iso-8859-1').decode(buffer);
};

const limpiarHtml = (texto) =>
  String(texto || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&aacute;/gi, 'á')
    .replace(/&eacute;/gi, 'é')
    .replace(/&iacute;/gi, 'í')
    .replace(/&oacute;/gi, 'ó')
    .replace(/&uacute;/gi, 'ú')
    .replace(/&ntilde;/gi, 'ñ')
    .replace(/&Aacute;/gi, 'Á')
    .replace(/&Eacute;/gi, 'É')
    .replace(/&Iacute;/gi, 'Í')
    .replace(/&Oacute;/gi, 'Ó')
    .replace(/&Uacute;/gi, 'Ú')
    .replace(/&Ntilde;/gi, 'Ñ')
    .replace(/\s+/g, ' ')
    .trim();

const clasificarGrupoYCategoria = (titulo, descripcion = '') => {
  const texto = `${titulo} ${descripcion}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  const semestres = [
    ['DECIMO', 'Décimo semestre'],
    ['10MO', 'Décimo semestre'],
    ['NOVENO', 'Noveno semestre'],
    ['9NO', 'Noveno semestre'],
    ['OCTAVO', 'Octavo semestre'],
    ['8VO', 'Octavo semestre'],
    ['SEPTIMO', 'Séptimo semestre'],
    ['7MO', 'Séptimo semestre'],
    ['SEXTO', 'Sexto semestre'],
    ['6TO', 'Sexto semestre'],
    ['QUINTO', 'Quinto semestre'],
    ['5TO', 'Quinto semestre'],
    ['CUARTO', 'Cuarto semestre'],
    ['4TO', 'Cuarto semestre'],
    ['TERCER', 'Tercer semestre'],
    ['3ER', 'Tercer semestre'],
    ['SEGUNDO', 'Segundo semestre'],
    ['2DO', 'Segundo semestre'],
    ['PRIMER', 'Primer semestre'],
    ['1ER', 'Primer semestre'],
    ['PROPEDEUTICO', 'Propedéutico']
  ];

  for (const [clave, nombreGrupo] of semestres) {
    if (texto.includes(clave)) {
      return { categoria: 'UNEMI', grupo: nombreGrupo };
    }
  }

  if (texto.includes('INSPECTORIA') || texto.includes('INSPECCION')) {
    return { categoria: 'MILITAR', grupo: 'Inspectoría' };
  }
  if (texto.includes('CAM XXIII')) return { categoria: 'MILITAR', grupo: 'CAM XXIII' };
  if (texto.includes('CAM XXII')) return { categoria: 'MILITAR', grupo: 'CAM XXII' };
  if (texto.includes('CAM XXI')) return { categoria: 'MILITAR', grupo: 'CAM XXI' };
  if (texto.includes('COMPRAS PUBLICAS')) return { categoria: 'MILITAR', grupo: 'Compras públicas' };
  if (texto.includes('LEY') || texto.includes('REGLAMENTO')) return { categoria: 'MILITAR', grupo: 'Leyes y reglamentos' };

  return { categoria: 'UNEMI', grupo: 'Primer semestre' };
};

const formatearMateria = (titulo) =>
  limpiarHtml(titulo)
    .replace(/^\d+[_\-\s]+/, '')
    .replace(/\s*-?\s*COFE\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

const parsearFechaDaypo = (textoFecha) => {
  const limpia = limpiarHtml(textoFecha);
  const iso = limpia.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const dmy = limpia.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }

  const meses = {
    ene: '01', feb: '02', mar: '03', abr: '04', may: '05', jun: '06',
    jul: '07', ago: '08', sep: '09', oct: '10', nov: '11', dic: '12'
  };
  const textoMes = limpia.toLowerCase().match(/(\d{1,2})\s+([a-z]{3})[a-z]*\s+(\d{4})/);
  if (textoMes && meses[textoMes[2]]) {
    return `${textoMes[3]}-${meses[textoMes[2]]}-${textoMes[1].padStart(2, '0')}`;
  }

  return new Date().toISOString().slice(0, 10);
};

async function obtenerDetalleTestDaypo(url) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FelixCoqueBot/1.0; +https://felixcoque.dev)'
      },
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const html = decodificarHtmlBuffer(buffer);

    const matchDesc = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
    const descripcion = limpiarHtml(matchDesc?.[1] || '');

    const matchPreg = html.match(/(\d+)\s*preguntas/i);
    const preguntas = matchPreg ? Number(matchPreg[1]) : 0;

    const matchCat = html.match(/Categor[ií]a\s*:?\s*<[^>]+>([^<]+)</i);
    const categoriaDaypo = limpiarHtml(matchCat?.[1] || 'Otros') || 'Otros';

    const matchFecha = html.match(/(\d{1,2}\s+[a-zA-Z]{3,10}\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{4})/);
    const fechaCreacion = parsearFechaDaypo(matchFecha?.[1] || '');

    return { descripcion, preguntas, categoriaDaypo, fechaCreacion };
  } catch {
    return null;
  }
}

async function extraerTestsDesdePerfilDaypo() {
  const encontrados = new Map();

  for (let pagina = 1; pagina <= 4; pagina += 1) {
    const urlPagina = pagina === 1 ? PERFIL_DAYPO_BASE : `${PERFIL_DAYPO_BASE}&p=${pagina}`;
    const res = await fetch(urlPagina, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FelixCoqueBot/1.0; +https://felixcoque.dev)'
      },
      cache: 'no-store'
    });

    if (!res.ok) {
      if (pagina === 1) break;
      break;
    }

    const buffer = await res.arrayBuffer();
    const html = decodificarHtmlBuffer(buffer);

    const regexEnlaces = /<a[^>]+href=["'](https?:\/\/www\.daypo\.com\/([a-z0-9-]+)\.html|\/?([a-z0-9-]+)\.html)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let nuevosEnEstaPagina = 0;
    let match;

    while ((match = regexEnlaces.exec(html)) !== null) {
      const slug = (match[2] || match[3] || '').toLowerCase();
      const textoEnlace = limpiarHtml(match[4]);
      if (
        !slug
        || !textoEnlace
        || SLUGS_EXCLUIDOS.has(slug)
        || slug.startsWith('autores')
        || slug.startsWith('buscar')
      ) {
        continue;
      }
      if (!encontrados.has(slug)) {
        encontrados.set(slug, {
          id: slug,
          tituloCrudo: textoEnlace,
          url: `https://www.daypo.com/${slug}.html`
        });
        nuevosEnEstaPagina += 1;
      }
    }

    if (nuevosEnEstaPagina === 0) break;
  }

  return Array.from(encontrados.values());
}

export async function sincronizarDaypo() {
  const guardados = await redisGet(REDIS_KEY_DAYPO);
  const listaActual = Array.isArray(guardados) && guardados.length > 0 ? guardados : [...enlacesBase];
  const mapaPorId = new Map();

  for (const item of listaActual) {
    if (SLUGS_EXCLUIDOS.has(item.id)) continue;
    mapaPorId.set(item.id, item);
  }

  for (const baseItem of enlacesBase) {
    if (!mapaPorId.has(baseItem.id)) {
      mapaPorId.set(baseItem.id, baseItem);
    }
  }

  let agregados = 0;

  // 1. Cruzar con los 72 bancos locales de simuladores (garantiza Primer Semestre completo)
  for (const banco of bancosSimuladores) {
    if (!banco?.id || mapaPorId.has(banco.id) || SLUGS_EXCLUIDOS.has(banco.id)) continue;

    const urlDaypo = `https://www.daypo.com/${banco.id}.html`;
    const detalle = await obtenerDetalleTestDaypo(urlDaypo);
    const { categoria, grupo } = clasificarGrupoYCategoria(
      banco.titulo || banco.id,
      `${banco.subcategoria || ''} ${banco.semestre || ''} ${detalle?.descripcion || ''}`
    );

    mapaPorId.set(banco.id, {
      id: banco.id,
      materia: formatearMateria(banco.titulo || banco.id),
      categoria: banco.categoria || categoria,
      grupo,
      url: urlDaypo,
      descripcion: (detalle?.descripcion || banco.subtitulo || 'UNEMI PRIMER SEMESTRE').toUpperCase(),
      autor: 'COQUE FÉLIX',
      fechaCreacion: detalle?.fechaCreacion || banco.fechaCreacion || new Date().toISOString().slice(0, 10),
      categoriaDaypo: detalle?.categoriaDaypo || 'Otros',
      preguntas: detalle?.preguntas || (Array.isArray(banco.preguntas) ? banco.preguntas.length : 0)
    });
    agregados += 1;
  }

  // 2. Revisar perfil público de Daypo para detectar futuros tests externos
  const enPerfil = await extraerTestsDesdePerfilDaypo();
  for (const item of enPerfil) {
    if (mapaPorId.has(item.id) || SLUGS_EXCLUIDOS.has(item.id)) continue;

    const detalle = await obtenerDetalleTestDaypo(item.url);
    if (!detalle || detalle.preguntas <= 0) continue;

    const descripcion = detalle.descripcion || 'UNEMI';
    const { categoria, grupo } = clasificarGrupoYCategoria(item.tituloCrudo, descripcion);

    mapaPorId.set(item.id, {
      id: item.id,
      materia: formatearMateria(item.tituloCrudo),
      categoria,
      grupo,
      url: item.url,
      descripcion: descripcion.toUpperCase(),
      autor: 'COQUE FÉLIX',
      fechaCreacion: detalle.fechaCreacion || new Date().toISOString().slice(0, 10),
      categoriaDaypo: detalle.categoriaDaypo || 'Otros',
      preguntas: detalle.preguntas
    });
    agregados += 1;
  }

  const listaFinal = Array.from(mapaPorId.values());
  await redisSet(REDIS_KEY_DAYPO, listaFinal);

  return {
    enlaces: listaFinal,
    agregados,
    total: listaFinal.length,
    ultimaSincronizacion: new Date().toISOString()
  };
}

export async function GET(request) {
  const url = new URL(request.url);
  const forzarSync = url.searchParams.get('sync') === '1';

  if (forzarSync) {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return jsonResponse({ error: 'No autorizado para sincronizar.' }, 401);
    }

    try {
      const resultado = await sincronizarDaypo();
      return jsonResponse(resultado);
    } catch (error) {
      console.error('Error sincronizando Daypo:', error);
      return jsonResponse({
        error: error instanceof Error ? error.message : 'No se pudo sincronizar con Daypo.'
      }, 502);
    }
  }

  try {
    const guardados = await redisGet(REDIS_KEY_DAYPO);
    if (Array.isArray(guardados) && guardados.length > 0) {
      const limpios = guardados.filter((item) => !SLUGS_EXCLUIDOS.has(item.id));
      return jsonResponse({ enlaces: limpios, origen: 'redis' });
    }
  } catch (error) {
    console.error('Error leyendo Daypo desde Redis:', error);
  }

  return jsonResponse({ enlaces: enlacesBase, origen: 'local' });
}