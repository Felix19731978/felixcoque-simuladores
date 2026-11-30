import { list, put } from '@vercel/blob';
import { Buffer } from 'node:buffer';
import { timingSafeEqual } from 'node:crypto';
import process from 'node:process';

const MAX_PHOTO_SIZE = 4 * 1024 * 1024;
const PROFILE_PHOTO_PATH = 'profile-photo/profile';
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json'
    }
  });

const hasValidPassword = (request, expectedPassword) => {
  const authorization = request.headers.get('authorization') ?? '';
  const receivedPassword = authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : '';
  const received = Buffer.from(receivedPassword);
  const expected = Buffer.from(expectedPassword);

  return received.length === expected.length && timingSafeEqual(received, expected);
};

const matchesImageSignature = (bytes, contentType) => {
  if (contentType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (contentType === 'image/png') {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
      .every((byte, index) => bytes[index] === byte);
  }

  return contentType === 'image/webp'
    && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
};

export async function GET() {
  try {
    const { blobs } = await list({ prefix: PROFILE_PHOTO_PATH, limit: 1 });
    const photo = blobs.find((blob) => blob.pathname === PROFILE_PHOTO_PATH);

    return jsonResponse({ url: photo?.url ?? null });
  } catch (error) {
    console.error('No se pudo consultar la foto de perfil en Vercel Blob.', error);
    return jsonResponse({ error: 'No se pudo cargar la foto de perfil.' }, 503);
  }
}

export async function PUT(request) {
  const expectedPassword = process.env.PROFILE_UPLOAD_PASSWORD;

  if (!expectedPassword || expectedPassword.length < 24) {
    return jsonResponse({ error: 'La carga de fotos aún no está configurada.' }, 503);
  }

  if (!hasValidPassword(request, expectedPassword)) {
    return jsonResponse({ error: 'La contraseña de administración no es válida.' }, 401);
  }

  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > MAX_PHOTO_SIZE + 65536) {
    return jsonResponse({ error: 'La imagen supera el límite de 4 MB.' }, 413);
  }

  if (!request.headers.get('content-type')?.includes('multipart/form-data')) {
    return jsonResponse({ error: 'Envía una imagen usando el formulario de carga.' }, 400);
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (typeof File === 'undefined' || !(file instanceof File)) {
      return jsonResponse({ error: 'Selecciona una imagen para continuar.' }, 400);
    }

    if (file.size === 0 || file.size > MAX_PHOTO_SIZE) {
      return jsonResponse({ error: 'La imagen debe pesar entre 1 byte y 4 MB.' }, 413);
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return jsonResponse({ error: 'Usa una imagen JPG, PNG o WebP.' }, 415);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesImageSignature(bytes, file.type)) {
      return jsonResponse({ error: 'El archivo no coincide con un formato de imagen válido.' }, 400);
    }

    const photo = await put(PROFILE_PHOTO_PATH, file, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: file.type
    });

    return jsonResponse({ url: photo.url });
  } catch (error) {
    console.error('No se pudo actualizar la foto de perfil en Vercel Blob.', error);
    return jsonResponse({ error: 'No se pudo guardar la foto. Inténtalo nuevamente.' }, 500);
  }
}
