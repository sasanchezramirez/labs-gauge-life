import { describe, expect, it } from 'vitest';
import {
  BOOKS,
  findFlatSection,
  flattenBookSections,
  formatBookHref,
  formatProgressCounter,
  formatSectionHref,
  getAllPublishedBooks,
  getBookBySlug,
  getBookStats,
  getCurrentHomeMode,
  getFirstSectionHref,
  getHomeMode,
  getPublishedBooks,
  type BookManifest,
} from '@/data/books';

const sampleBookA: BookManifest = {
  slug: 'vol-alpha',
  vol: 'VOL. 01',
  title: 'Volumen Alpha',
  subtitle: 'Subtítulo de prueba',
  summary: 'Resumen de prueba para validar la estructura multi-libro.',
  status: 'published',
  emblemType: 'calculus',
  parts: [
    {
      code: 'I',
      title: 'Fundamentos',
      emblemType: 'reals',
      chapters: [
        {
          slug: '01-base',
          code: '01',
          title: 'Capítulo Uno',
          symbol: 'ℝ',
          sections: [
            {
              slug: '01-base/intro',
              code: '1.1',
              title: 'Introducción',
              hasSimulator: true,
            },
            {
              slug: '01-base/composicion',
              code: '1.2',
              title: 'Composición',
              hasVideo: true,
            },
          ],
        },
      ],
    },
    {
      code: 'II',
      title: 'Cálculo',
      emblemType: 'calculus',
      chapters: [
        {
          slug: '02-derivada',
          code: '02',
          title: 'Operadores diferenciales',
          symbol: 'D',
          sections: [
            {
              slug: '02-derivada/limite',
              code: '2.1',
              title: 'Límite secante',
              hasSimulator: true,
              hasVideo: true,
            },
          ],
        },
      ],
    },
  ],
};

const sampleBookB: BookManifest = {
  slug: 'vol-beta',
  vol: 'VOL. 02',
  title: 'Volumen Beta',
  subtitle: 'Segundo volumen',
  summary: 'Segundo libro publicado.',
  status: 'published',
  emblemType: 'quantum',
  parts: [],
};

const draftBook: BookManifest = {
  ...sampleBookB,
  slug: 'vol-draft',
  vol: 'VOL. 03',
  title: 'Volumen Borrador',
  status: 'draft',
};

describe('Registro maestro actual de libros publicados', () => {
  it('expone ambos volúmenes iniciales (viendo-operadores y aidlc) activando el modo catálogo', () => {
    const published = getAllPublishedBooks();
    expect(published.map((book) => book.slug)).toEqual(['viendo-operadores', 'aidlc']);
    expect(getCurrentHomeMode()).toBe('catalog');
  });

  it('mantiene integridad exacta entre manifiestos y archivos MDX en disco', () => {
    const mdxModules = import.meta.glob('/src/content/books/**/*.mdx');
    const availablePaths = new Set(Object.keys(mdxModules));
    const bookSlugs = new Set<string>();

    for (const book of BOOKS) {
      expect(bookSlugs.has(book.slug)).toBe(false);
      bookSlugs.add(book.slug);

      const flat = flattenBookSections(book);
      expect(flat.length).toBeGreaterThan(0);

      const sectionSlugs = new Set<string>();
      for (const item of flat) {
        expect(sectionSlugs.has(item.section.slug)).toBe(false);
        sectionSlugs.add(item.section.slug);

        const expectedPath = `/src/content/books/${book.slug}/${item.section.slug}.mdx`;
        expect(availablePaths.has(expectedPath), `Falta archivo MDX: ${expectedPath}`).toBe(true);
      }
    }
  });

  it('registra exactamente 27 secciones en viendo-operadores y 6 secciones (2 con video) en aidlc', () => {
    const operadores = getBookBySlug('viendo-operadores', BOOKS);
    const aidlc = getBookBySlug('aidlc', BOOKS);

    expect(operadores).toBeDefined();
    expect(aidlc).toBeDefined();

    if (operadores) {
      expect(getBookStats(operadores)).toEqual({
        partsCount: 4,
        chaptersCount: 7,
        sectionsCount: 27,
        simulatorsCount: 0,
        videosCount: 0,
      });

      const flat = flattenBookSections(operadores);
      expect(flat[0]?.href).toBe('/viendo-operadores/00-operando-bits/operar-con-bits');
      expect(flat[0]?.next?.href).toBe('/viendo-operadores/01-numeros/cuatro-operaciones-basicas');
      expect(flat[26]?.href).toBe('/viendo-operadores/06-qubits/operar-con-qubits');
      expect(flat[26]?.prev?.href).toBe('/viendo-operadores/05-estados-fisicos/conmutador');
    }

    if (aidlc) {
      expect(getBookStats(aidlc)).toEqual({
        partsCount: 2,
        chaptersCount: 3,
        sectionsCount: 6,
        simulatorsCount: 0,
        videosCount: 2,
      });
    }
  });
});

describe('Comportamiento condicional multi-libro', () => {
  it('devuelve empty cuando no hay libros o solo existen libros en draft', () => {
    expect(getPublishedBooks([])).toEqual([]);
    expect(getHomeMode([])).toBe('empty');
    expect(getPublishedBooks([draftBook])).toEqual([]);
    expect(getHomeMode([draftBook])).toBe('empty');
  });

  it('devuelve single cuando hay exactamente un libro publicado', () => {
    expect(getPublishedBooks([sampleBookA, draftBook])).toHaveLength(1);
    expect(getHomeMode([sampleBookA, draftBook])).toBe('single');
  });

  it('devuelve catalog cuando hay más de un libro publicado', () => {
    expect(getPublishedBooks([sampleBookA, sampleBookB, draftBook])).toHaveLength(2);
    expect(getHomeMode([sampleBookA, sampleBookB, draftBook])).toBe('catalog');
  });

  it('encuentra libros por slug normalizando barras laterales', () => {
    expect(getBookBySlug('/vol-alpha/', [sampleBookA, sampleBookB])?.vol).toBe('VOL. 01');
    expect(getBookBySlug('inexistente', [sampleBookA])).toBeUndefined();
  });
});

describe('Navegación, aplanado y estadísticas de BookManifest', () => {
  it('aplana secciones en orden con índices, rutas y enlaces prev/next correctos', () => {
    const flat = flattenBookSections(sampleBookA);
    expect(flat).toHaveLength(3);

    expect(flat[0]?.index).toBe(1);
    expect(flat[0]?.total).toBe(3);
    expect(flat[0]?.href).toBe('/vol-alpha/01-base/intro');
    expect(flat[0]?.prev).toBeNull();
    expect(flat[0]?.next).toEqual({
      code: '1.2',
      title: 'Composición',
      href: '/vol-alpha/01-base/composicion',
    });

    expect(flat[1]?.prev?.href).toBe('/vol-alpha/01-base/intro');
    expect(flat[1]?.next?.href).toBe('/vol-alpha/02-derivada/limite');

    expect(flat[2]?.index).toBe(3);
    expect(flat[2]?.prev?.href).toBe('/vol-alpha/01-base/composicion');
    expect(flat[2]?.next).toBeNull();
  });

  it('resuelve una sección específica y la primera ruta de entrada del libro', () => {
    const found = findFlatSection(sampleBookA, '/02-derivada/limite/');
    expect(found?.section.code).toBe('2.1');
    expect(found?.chapter.symbol).toBe('D');
    expect(getFirstSectionHref(sampleBookA)).toBe('/vol-alpha/01-base/intro');
    expect(getFirstSectionHref(sampleBookB)).toBeNull();
  });

  it('calcula estadísticas agregadas de partes, capítulos, secciones, simuladores y videos', () => {
    expect(getBookStats(sampleBookA)).toEqual({
      partsCount: 2,
      chaptersCount: 2,
      sectionsCount: 3,
      simulatorsCount: 2,
      videosCount: 2,
    });
    expect(getBookStats(sampleBookB)).toEqual({
      partsCount: 0,
      chaptersCount: 0,
      sectionsCount: 0,
      simulatorsCount: 0,
      videosCount: 0,
    });
  });

  it('formatea URLs y contadores de progreso con padding tabular', () => {
    expect(formatBookHref('/vol-alpha/')).toBe('/vol-alpha/');
    expect(formatSectionHref('/vol-alpha/', '/01-base/intro/')).toBe('/vol-alpha/01-base/intro');
    expect(formatProgressCounter(4, 20)).toBe('04 / 20');
    expect(formatProgressCounter(1, 105)).toBe('001 / 105');
    expect(formatProgressCounter(0, 0)).toBe('00 / 00');
  });
});
