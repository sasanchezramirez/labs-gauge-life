import { describe, expect, it } from 'vitest';
import {
  BOOKS,
  findFlatSection,
  findReadingNode,
  flattenBookReadingNodes,
  flattenBookSections,
  formatBookHref,
  formatChapterHref,
  formatProgressCounter,
  formatSectionHref,
  getAllPublishedBooks,
  getBookBySlug,
  getBookStats,
  getCurrentHomeMode,
  getFirstReadingHref,
  getFirstSectionHref,
  getHomeMode,
  getPublishedBookTree,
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
          motivation: true,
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

  it('mantiene integridad exacta entre manifiestos y archivos MDX (portada, motivaciones y secciones)', () => {
    const mdxModules = import.meta.glob('/src/content/books/**/*.mdx');
    const availablePaths = new Set(Object.keys(mdxModules));
    const bookSlugs = new Set<string>();

    for (const book of BOOKS) {
      expect(bookSlugs.has(book.slug)).toBe(false);
      bookSlugs.add(book.slug);

      const bookOverviewPath = `/src/content/books/${book.slug}/index.mdx`;
      expect(availablePaths.has(bookOverviewPath), `Falta portada MDX: ${bookOverviewPath}`).toBe(
        true,
      );

      const nodes = flattenBookReadingNodes(book, { includeDrafts: true });
      expect(nodes.length).toBeGreaterThan(0);

      const nodeSlugs = new Set<string>();
      for (const node of nodes) {
        expect(nodeSlugs.has(node.slug)).toBe(false);
        nodeSlugs.add(node.slug);

        const expectedPath =
          node.kind === 'motivation'
            ? `/src/content/books/${node.entryId}/index.mdx`
            : `/src/content/books/${node.entryId}.mdx`;
        expect(availablePaths.has(expectedPath), `Falta archivo MDX: ${expectedPath}`).toBe(true);
      }
    }
  });

  it('publica Cap. 00 completo y Cap. 01 hasta 1.2 (5 nodos) en viendo-operadores conservando 34 nodos totales en borrador, y mantiene 9 nodos en aidlc', () => {
    const operadores = getBookBySlug('viendo-operadores', BOOKS);
    const aidlc = getBookBySlug('aidlc', BOOKS);

    expect(operadores).toBeDefined();
    expect(aidlc).toBeDefined();

    if (operadores) {
      // Vista publicada: Cap. 00 (Motivación + 0.1) y Cap. 01 (Motivación + 1.1 + 1.2)
      expect(getBookStats(operadores)).toEqual({
        partsCount: 1,
        chaptersCount: 2,
        sectionsCount: 3,
        simulatorsCount: 3,
        videosCount: 0,
      });

      const publishedNodes = flattenBookReadingNodes(operadores);
      expect(publishedNodes).toHaveLength(5);
      expect(publishedNodes[0]?.href).toBe('/viendo-operadores/00-operando-bits');
      expect(publishedNodes[0]?.kind).toBe('motivation');
      expect(publishedNodes[1]?.href).toBe('/viendo-operadores/00-operando-bits/operar-con-bits');
      expect(publishedNodes[1]?.next?.href).toBe('/viendo-operadores/01-numeros');
      expect(publishedNodes[2]?.href).toBe('/viendo-operadores/01-numeros');
      expect(publishedNodes[2]?.kind).toBe('motivation');
      expect(publishedNodes[2]?.next?.href).toBe(
        '/viendo-operadores/01-numeros/cuatro-operaciones-basicas',
      );
      expect(publishedNodes[3]?.href).toBe(
        '/viendo-operadores/01-numeros/cuatro-operaciones-basicas',
      );
      expect(publishedNodes[3]?.next?.href).toBe(
        '/viendo-operadores/01-numeros/otras-operaciones-basicas',
      );
      expect(publishedNodes[4]?.href).toBe(
        '/viendo-operadores/01-numeros/otras-operaciones-basicas',
      );
      expect(publishedNodes[4]?.next).toBeNull();

      // Árbol completo incluyendo borradores: conserva intactos los 7 capítulos / 27 secciones
      expect(getBookStats(operadores, { includeDrafts: true })).toEqual({
        partsCount: 4,
        chaptersCount: 7,
        sectionsCount: 27,
        simulatorsCount: 3,
        videosCount: 0,
      });
      expect(flattenBookReadingNodes(operadores, { includeDrafts: true })).toHaveLength(34);
    }

    if (aidlc) {
      expect(getBookStats(aidlc)).toEqual({
        partsCount: 2,
        chaptersCount: 3,
        sectionsCount: 6,
        simulatorsCount: 0,
        videosCount: 2,
      });

      const nodes = flattenBookReadingNodes(aidlc);
      expect(nodes).toHaveLength(9);
      expect(getFirstReadingHref(aidlc)).toBe('/aidlc/01-fundamentos');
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

describe('Navegación, motivaciones opcionales y estadísticas de BookManifest', () => {
  it('incluye motivaciones opcionales en el flujo lineal Anterior/Siguiente sin romper capítulos sin motivación', () => {
    const nodes = flattenBookReadingNodes(sampleBookA);
    expect(nodes).toHaveLength(4);

    // Cap. 01 sí tiene motivación
    expect(nodes[0]?.kind).toBe('motivation');
    expect(nodes[0]?.index).toBe(1);
    expect(nodes[0]?.href).toBe('/vol-alpha/01-base');
    expect(nodes[0]?.entryId).toBe('vol-alpha/01-base');
    expect(nodes[0]?.prev).toBeNull();
    expect(nodes[0]?.next?.href).toBe('/vol-alpha/01-base/intro');

    // Sec 1.2 enlaza directamente a Sec 2.1 porque Cap. 02 NO tiene motivación
    expect(nodes[2]?.href).toBe('/vol-alpha/01-base/composicion');
    expect(nodes[2]?.next?.href).toBe('/vol-alpha/02-derivada/limite');

    expect(nodes[3]?.kind).toBe('section');
    expect(nodes[3]?.prev?.href).toBe('/vol-alpha/01-base/composicion');
    expect(nodes[3]?.next).toBeNull();

    expect(findReadingNode(sampleBookA, '/01-base/')?.kind).toBe('motivation');
    expect(getFirstReadingHref(sampleBookA)).toBe('/vol-alpha/01-base');
    expect(getFirstReadingHref(sampleBookB)).toBeNull();
  });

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
    expect(formatChapterHref('/vol-alpha/', '/01-base/')).toBe('/vol-alpha/01-base');
    expect(formatSectionHref('/vol-alpha/', '/01-base/intro/')).toBe('/vol-alpha/01-base/intro');
    expect(formatProgressCounter(4, 20)).toBe('04 / 20');
    expect(formatProgressCounter(1, 105)).toBe('001 / 105');
    expect(formatProgressCounter(0, 0)).toBe('00 / 00');
  });

  it('oculta partes, capítulos y secciones en borrador y poda contenedores vacíos', () => {
    const partialBook: BookManifest = {
      ...sampleBookA,
      parts: [
        {
          ...sampleBookA.parts[0],
          chapters: [
            {
              ...sampleBookA.parts[0].chapters[0],
              sections: [
                sampleBookA.parts[0].chapters[0].sections[0],
                {
                  ...sampleBookA.parts[0].chapters[0].sections[1],
                  status: 'draft',
                },
              ],
            },
          ],
        },
        {
          ...sampleBookA.parts[1],
          chapters: [
            {
              ...sampleBookA.parts[1].chapters[0],
              status: 'draft',
            },
          ],
        },
      ],
    };

    const publishedTree = getPublishedBookTree(partialBook);
    // Parte II se poda al quedar sin capítulos publicados
    expect(publishedTree.parts).toHaveLength(1);
    expect(publishedTree.parts[0]?.chapters).toHaveLength(1);
    expect(publishedTree.parts[0]?.chapters[0]?.sections.map((s) => s.code)).toEqual(['1.1']);

    const nodes = flattenBookReadingNodes(partialBook);
    expect(nodes.map((n) => n.href)).toEqual(['/vol-alpha/01-base', '/vol-alpha/01-base/intro']);
    expect(nodes[1]?.next).toBeNull();
    expect(getBookStats(partialBook)).toEqual({
      partsCount: 1,
      chaptersCount: 1,
      sectionsCount: 1,
      simulatorsCount: 1,
      videosCount: 0,
    });
  });
});
