import assert from 'node:assert/strict';
import test from 'node:test';
import enlacesDaypo from '../src/data/daypo.json' with { type: 'json' };

test('cada enlace Daypo contiene los metadatos necesarios para su ficha', () => {
  const incompletos = enlacesDaypo
    .filter((enlace) => (
      !enlace.descripcion
      || !enlace.autor
      || !/^\d{4}-\d{2}-\d{2}$/.test(enlace.fechaCreacion)
      || !enlace.categoriaDaypo
      || !Number.isSafeInteger(enlace.preguntas)
      || enlace.preguntas < 1
      || !enlace.url.startsWith('https://www.daypo.com/')
    ))
    .map((enlace) => enlace.id);

  assert.deepEqual(incompletos, []);
});
