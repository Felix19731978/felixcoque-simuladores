import process from 'node:process';

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    }
  });

export async function POST() {
  const workspace = process.env.COUNTERAPI_WORKSPACE;
  const accessToken = process.env.COUNTERAPI_API_KEY;
  const counterSlug = process.env.COUNTERAPI_COUNTER_SLUG;

  if (!workspace || !accessToken || !counterSlug) {
    return jsonResponse({
      error: 'Configura COUNTERAPI_WORKSPACE, COUNTERAPI_API_KEY y COUNTERAPI_COUNTER_SLUG en las variables Production de Vercel.'
    }, 503);
  }

  try {
    const response = await fetch(
      `https://api.counterapi.dev/v2/${encodeURIComponent(workspace)}/${encodeURIComponent(counterSlug)}/up`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store'
      }
    );

    if (!response.ok) {
      console.error(`CounterAPI respondió con estado ${response.status}.`);
      return jsonResponse({ error: 'No se pudo actualizar el contador global.' }, 502);
    }

    const result = await response.json();
    const visitas = result.data?.up_count;
    if (!Number.isSafeInteger(visitas) || visitas < 0) {
      console.error('CounterAPI devolvió un total de visitas inválido.');
      return jsonResponse({ error: 'El contador global devolvió un valor inválido.' }, 502);
    }

    return jsonResponse({ visitas });
  } catch (error) {
    console.error('No se pudo conectar con CounterAPI.', error);
    return jsonResponse({ error: 'No se pudo conectar con el contador global.' }, 502);
  }
}
