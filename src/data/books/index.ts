import type { BookManifest } from './types';
import {
  findFlatSection,
  flattenBookSections,
  formatBookHref,
  formatProgressCounter,
  formatSectionHref,
  getBookBySlug,
  getBookStats,
  getFirstSectionHref,
  getHomeMode,
  getPublishedBooks,
} from './navigation';

/**
 * Registro maestro de libros de labs.gaugelife.me.
 * Se mantiene vacío en la base navegable hasta definir el primer volumen.
 */
export const BOOKS: readonly BookManifest[] = [];

export function getAllPublishedBooks(): BookManifest[] {
  return getPublishedBooks(BOOKS);
}

export function getCurrentHomeMode() {
  return getHomeMode(BOOKS);
}

export function findRegisteredBook(slug: string): BookManifest | undefined {
  return getBookBySlug(slug, BOOKS);
}

export type {
  BookManifest,
  BookStats,
  BookStatus,
  ChapterMeta,
  EmblemType,
  FlatSection,
  HomeMode,
  PartMeta,
  SectionMeta,
  SectionNavLink,
} from './types';

export {
  findFlatSection,
  flattenBookSections,
  formatBookHref,
  formatProgressCounter,
  formatSectionHref,
  getBookBySlug,
  getBookStats,
  getFirstSectionHref,
  getHomeMode,
  getPublishedBooks,
};
