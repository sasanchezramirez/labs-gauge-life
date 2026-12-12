export type ContentStatus = 'published' | 'draft';

export type BookStatus = ContentStatus;

export interface VisibilityOptions {
  includeDrafts?: boolean;
}

export type EmblemType = 'reals' | 'calculus' | 'fields' | 'quantum';

export type HomeMode = 'empty' | 'single' | 'catalog';

export interface ChapterMotivationMeta {
  title?: string;
  subtitle?: string;
}

export interface SectionMeta {
  /** Ruta relativa al libro, ej. "02-funciones/derivada" */
  slug: string;
  /** Código visible, ej. "2.1" */
  code: string;
  title: string;
  subtitle?: string;
  symbol?: string;
  hasSimulator?: boolean;
  hasVideo?: boolean;
  /** Estado de publicación de la sección (por defecto 'published') */
  status?: ContentStatus;
}

export interface ChapterMeta {
  /** Segmento de capítulo, ej. "02-funciones" */
  slug: string;
  /** Código visible, ej. "02" */
  code: string;
  title: string;
  symbol: string;
  /** Habilita la página dedicada de motivación en /<book>/<chapter.slug> */
  motivation?: boolean | ChapterMotivationMeta;
  /** Estado de publicación del capítulo completo (por defecto 'published') */
  status?: ContentStatus;
  sections: readonly SectionMeta[];
}

export interface PartMeta {
  /** Código romano o numérico, ej. "I" */
  code: string;
  title: string;
  emblemType: EmblemType;
  /** Estado de publicación de la parte completa (por defecto 'published') */
  status?: ContentStatus;
  chapters: readonly ChapterMeta[];
}

export interface BookManifest {
  slug: string;
  vol: string;
  title: string;
  subtitle: string;
  summary: string;
  status: BookStatus;
  emblemType: EmblemType;
  parts: readonly PartMeta[];
}

export interface SectionNavLink {
  code: string;
  title: string;
  href: string;
}

export interface FlatSection {
  /** Índice 1-based dentro del libro */
  index: number;
  total: number;
  href: string;
  part: PartMeta;
  chapter: ChapterMeta;
  section: SectionMeta;
  prev: SectionNavLink | null;
  next: SectionNavLink | null;
}

export interface ReadingNavLink {
  code?: string;
  title: string;
  href: string;
}

export interface BookReadingNode {
  kind: 'motivation' | 'section';
  /** Índice 1-based dentro del recorrido lineal del libro */
  index: number;
  total: number;
  /** Slug relativo al libro (chapter.slug o section.slug) */
  slug: string;
  /** ID de entrada en Content Layer (<bookSlug>/<slug>) */
  entryId: string;
  href: string;
  title: string;
  subtitle?: string;
  code?: string;
  part: PartMeta;
  chapter: ChapterMeta;
  section?: SectionMeta;
  prev: ReadingNavLink | null;
  next: ReadingNavLink | null;
}

export interface BookStats {
  partsCount: number;
  chaptersCount: number;
  sectionsCount: number;
  simulatorsCount: number;
  videosCount: number;
}
