import type { BookManifest } from './types';
import { AIDLC_BOOK } from './aidlc';
import { VIENDO_OPERADORES } from './viendo-operadores';
import {
  findFlatSection,
  findReadingNode,
  flattenBookReadingNodes,
  flattenBookSections,
  formatBookHref,
  formatChapterHref,
  formatProgressCounter,
  formatSectionHref,
  getBookBySlug,
  getBookStats,
  getChapterMotivationLabel,
  getChapterMotivationSubtitle,
  getFirstReadingHref,
  getFirstSectionHref,
  getHomeMode,
  getPublishedBooks,
  hasChapterMotivation,
} from './navigation';

/**
 * Registro maestro de libros de labs.gaugelife.me.
 */
export const BOOKS: readonly BookManifest[] = [VIENDO_OPERADORES, AIDLC_BOOK];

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
  BookReadingNode,
  BookStats,
  BookStatus,
  ChapterMeta,
  ChapterMotivationMeta,
  EmblemType,
  FlatSection,
  HomeMode,
  PartMeta,
  ReadingNavLink,
  SectionMeta,
  SectionNavLink,
} from './types';

export {
  findFlatSection,
  findReadingNode,
  flattenBookReadingNodes,
  flattenBookSections,
  formatBookHref,
  formatChapterHref,
  formatProgressCounter,
  formatSectionHref,
  getBookBySlug,
  getBookStats,
  getChapterMotivationLabel,
  getChapterMotivationSubtitle,
  getFirstReadingHref,
  getFirstSectionHref,
  getHomeMode,
  getPublishedBooks,
  hasChapterMotivation,
};
