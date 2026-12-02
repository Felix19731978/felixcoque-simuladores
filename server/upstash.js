import process from 'node:process';

export const obtenerConfiguracionUpstash = () => {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  try {
    const urlConfigurada = new URL(url);
    if (urlConfigurada.protocol !== 'https:') return null;
    return {
      url: urlConfigurada.href.replace(/\/+$/, ''),
      token
    };
  } catch {
    return null;
  }
};

export const ejecutarComandoUpstash = async (configuracion, ruta, comando) => {
  const response = await fetch(`${configuracion.url}${ruta}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${configuracion.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(comando),
    cache: 'no-store'
  });

  let resultado;
  try {
    resultado = await response.json();
  } catch (error) {
    console.error('Upstash devolvió una respuesta que no es JSON.', error);
    throw new Error('El servicio de estadísticas devolvió una respuesta inválida.', { cause: error });
  }

  if (!response.ok || resultado.error) {
    console.error(`Upstash respondió con estado ${response.status}.`);
    throw new Error('No se pudo actualizar el almacenamiento global.');
  }

  return resultado;
};
