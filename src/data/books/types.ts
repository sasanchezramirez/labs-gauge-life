export type BookStatus = 'published' | 'draft';

export type EmblemType = 'reals' | 'calculus' | 'fields' | 'quantum';

export type HomeMode = 'empty' | 'single' | 'catalog';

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
}

export interface ChapterMeta {
  /** Segmento de capítulo, ej. "02-funciones" */
  slug: string;
  /** Código visible, ej. "02" */
  code: string;
  title: string;
  symbol: string;
  sections: readonly SectionMeta[];
}

export interface PartMeta {
  /** Código romano o numérico, ej. "I" */
  code: string;
  title: string;
  emblemType: EmblemType;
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

export interface BookStats {
  partsCount: number;
  chaptersCount: number;
  sectionsCount: number;
  simulatorsCount: number;
  videosCount: number;
}
