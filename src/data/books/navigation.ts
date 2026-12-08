import type {
  BookManifest,
  BookStats,
  ChapterMeta,
  FlatSection,
  HomeMode,
  PartMeta,
  SectionMeta,
} from './types';

function normalizeSegment(segment: string): string {
  return segment.replace(/^\/+|\/+$/g, '');
}

export function getPublishedBooks(books: readonly BookManifest[]): BookManifest[] {
  return books.filter((book) => book.status === 'published');
}

export function getBookBySlug(
  slug: string,
  books: readonly BookManifest[],
): BookManifest | undefined {
  const normalized = normalizeSegment(slug);
  return books.find((book) => normalizeSegment(book.slug) === normalized);
}

export function getHomeMode(books: readonly BookManifest[]): HomeMode {
  const published = getPublishedBooks(books);
  if (published.length === 0) return 'empty';
  if (published.length === 1) return 'single';
  return 'catalog';
}

export function formatBookHref(bookSlug: string): string {
  return `/${normalizeSegment(bookSlug)}/`;
}

export function formatSectionHref(bookSlug: string, sectionSlug: string): string {
  const cleanBook = normalizeSegment(bookSlug);
  const cleanSection = normalizeSegment(sectionSlug);
  return `/${cleanBook}/${cleanSection}`;
}

export function formatProgressCounter(currentIndex: number, total: number): string {
  const width = Math.max(2, String(Math.max(0, total)).length);
  const clampedCurrent = Math.max(0, currentIndex);
  const clampedTotal = Math.max(0, total);
  return `${String(clampedCurrent).padStart(width, '0')} / ${String(clampedTotal).padStart(width, '0')}`;
}

export function flattenBookSections(book: BookManifest): FlatSection[] {
  const entries: Array<{
    part: PartMeta;
    chapter: ChapterMeta;
    section: SectionMeta;
    href: string;
  }> = [];

  for (const part of book.parts) {
    for (const chapter of part.chapters) {
      for (const section of chapter.sections) {
        entries.push({
          part,
          chapter,
          section,
          href: formatSectionHref(book.slug, section.slug),
        });
      }
    }
  }

  const total = entries.length;

  return entries.map((entry, idx) => {
    const prevEntry = idx > 0 ? entries[idx - 1] : undefined;
    const nextEntry = idx < total - 1 ? entries[idx + 1] : undefined;

    return {
      index: idx + 1,
      total,
      href: entry.href,
      part: entry.part,
      chapter: entry.chapter,
      section: entry.section,
      prev: prevEntry
        ? {
            code: prevEntry.section.code,
            title: prevEntry.section.title,
            href: prevEntry.href,
          }
        : null,
      next: nextEntry
        ? {
            code: nextEntry.section.code,
            title: nextEntry.section.title,
            href: nextEntry.href,
          }
        : null,
    };
  });
}

export function findFlatSection(
  book: BookManifest,
  sectionSlug: string,
): FlatSection | undefined {
  const target = normalizeSegment(sectionSlug);
  return flattenBookSections(book).find(
    (item) => normalizeSegment(item.section.slug) === target,
  );
}

export function getFirstSectionHref(book: BookManifest): string | null {
  const first = flattenBookSections(book)[0];
  return first ? first.href : null;
}

export function getBookStats(book: BookManifest): BookStats {
  let chaptersCount = 0;
  let sectionsCount = 0;
  let simulatorsCount = 0;
  let videosCount = 0;

  for (const part of book.parts) {
    chaptersCount += part.chapters.length;
    for (const chapter of part.chapters) {
      sectionsCount += chapter.sections.length;
      for (const section of chapter.sections) {
        if (section.hasSimulator) simulatorsCount += 1;
        if (section.hasVideo) videosCount += 1;
      }
    }
  }

  return {
    partsCount: book.parts.length,
    chaptersCount,
    sectionsCount,
    simulatorsCount,
    videosCount,
  };
}
