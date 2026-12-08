import type { BookManifest } from './types';

export const LIBRO_1: BookManifest = {
  slug: 'libro-1',
  vol: 'VOL. 01',
  title: 'Libro 1',
  subtitle: 'Plantilla base de escritura',
  summary: 'Esqueleto genérico de partes, capítulos y secciones listo para empezar a escribir.',
  status: 'published',
  emblemType: 'reals',
  parts: [
    {
      code: 'I',
      title: 'Parte 1',
      emblemType: 'reals',
      chapters: [
        {
          slug: '01-capitulo-1',
          code: '01',
          title: 'Capítulo 1',
          symbol: '01',
          sections: [
            {
              slug: '01-capitulo-1/seccion-1',
              code: '1.1',
              title: 'Sección 1.1',
            },
            {
              slug: '01-capitulo-1/seccion-2',
              code: '1.2',
              title: 'Sección 1.2',
            },
            {
              slug: '01-capitulo-1/seccion-3',
              code: '1.3',
              title: 'Sección 1.3',
            },
          ],
        },
        {
          slug: '02-capitulo-2',
          code: '02',
          title: 'Capítulo 2',
          symbol: '02',
          sections: [
            {
              slug: '02-capitulo-2/seccion-1',
              code: '2.1',
              title: 'Sección 2.1',
            },
            {
              slug: '02-capitulo-2/seccion-2',
              code: '2.2',
              title: 'Sección 2.2',
            },
            {
              slug: '02-capitulo-2/seccion-3',
              code: '2.3',
              title: 'Sección 2.3',
            },
          ],
        },
      ],
    },
    {
      code: 'II',
      title: 'Parte 2',
      emblemType: 'calculus',
      chapters: [
        {
          slug: '03-capitulo-3',
          code: '03',
          title: 'Capítulo 3',
          symbol: '03',
          sections: [
            {
              slug: '03-capitulo-3/seccion-1',
              code: '3.1',
              title: 'Sección 3.1',
            },
            {
              slug: '03-capitulo-3/seccion-2',
              code: '3.2',
              title: 'Sección 3.2',
            },
            {
              slug: '03-capitulo-3/seccion-3',
              code: '3.3',
              title: 'Sección 3.3',
            },
          ],
        },
      ],
    },
  ],
};
