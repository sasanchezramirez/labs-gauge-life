import type {
  BookManifest,
  BookReadingNode,
  BookStats,
  ChapterMeta,
  ContentStatus,
  FlatSection,
  HomeMode,
  PartMeta,
  SectionMeta,
  VisibilityOptions,
} from './types';

function normalizeSegment(segment: string): string {
  return segment.replace(/^\/+|\/+$/g, '');
}

function isPublishedStatus(status?: ContentStatus): boolean {
  return status !== 'draft';
}

export function getPublishedBookTree(book: BookManifest): BookManifest {
  const parts: PartMeta[] = [];

  for (const part of book.parts) {
    if (!isPublishedStatus(part.status)) continue;

    const chapters: ChapterMeta[] = [];
    for (const chapter of part.chapters) {
      if (!isPublishedStatus(chapter.status)) continue;

      const sections = chapter.sections.filter((section) => isPublishedStatus(section.status));
      if (!hasChapterMotivation(chapter) && sections.length === 0) continue;

      chapters.push({
        ...chapter,
        sections,
      });
    }

    if (chapters.length === 0) continue;

    parts.push({
      ...part,
      chapters,
    });
  }

  return {
    ...book,
    parts,
  };
}

function resolveBookTree(book: BookManifest, options?: VisibilityOptions): BookManifest {
  return options?.includeDrafts ? book : getPublishedBookTree(book);
}

export function getPublishedBooks(books: readonly BookManifest[]): BookManifest[] {
  return books
    .filter((book) => book.status === 'published')
    .map((book) => getPublishedBookTree(book));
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

export function formatChapterHref(bookSlug: string, chapterSlug: string): string {
  const cleanBook = normalizeSegment(bookSlug);
  const cleanChapter = normalizeSegment(chapterSlug);
  return `/${cleanBook}/${cleanChapter}`;
}

export function formatSectionHref(bookSlug: string, sectionSlug: string): string {
  const cleanBook = normalizeSegment(bookSlug);
  const cleanSection = normalizeSegment(sectionSlug);
  return `/${cleanBook}/${cleanSection}`;
}

export function hasChapterMotivation(chapter: ChapterMeta): boolean {
  return Boolean(chapter.motivation);
}

export function getChapterMotivationLabel(chapter: ChapterMeta): string {
  if (typeof chapter.motivation === 'object' && chapter.motivation.title) {
    return chapter.motivation.title;
  }
  return 'Motivación';
}

export function getChapterMotivationSubtitle(chapter: ChapterMeta): string | undefined {
  if (typeof chapter.motivation === 'object') {
    return chapter.motivation.subtitle;
  }
  return undefined;
}

export function formatProgressCounter(currentIndex: number, total: number): string {
  const width = Math.max(2, String(Math.max(0, total)).length);
  const clampedCurrent = Math.max(0, currentIndex);
  const clampedTotal = Math.max(0, total);
  return `${String(clampedCurrent).padStart(width, '0')} / ${String(clampedTotal).padStart(width, '0')}`;
}

export function flattenBookSections(
  book: BookManifest,
  options?: VisibilityOptions,
): FlatSection[] {
  const source = resolveBookTree(book, options);
  const entries: Array<{
    part: PartMeta;
    chapter: ChapterMeta;
    section: SectionMeta;
    href: string;
  }> = [];

  for (const part of source.parts) {
    for (const chapter of part.chapters) {
      for (const section of chapter.sections) {
        entries.push({
          part,
          chapter,
          section,
          href: formatSectionHref(source.slug, section.slug),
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

export function flattenBookReadingNodes(
  book: BookManifest,
  options?: VisibilityOptions,
): BookReadingNode[] {
  const source = resolveBookTree(book, options);
  const cleanBook = normalizeSegment(source.slug);
  const rawNodes: Array<Omit<BookReadingNode, 'index' | 'total' | 'prev' | 'next'>> = [];

  for (const part of source.parts) {
    for (const chapter of part.chapters) {
      if (hasChapterMotivation(chapter)) {
        const cleanChapter = normalizeSegment(chapter.slug);
        const motivationLabel = getChapterMotivationLabel(chapter);
        rawNodes.push({
          kind: 'motivation',
          slug: cleanChapter,
          entryId: `${cleanBook}/${cleanChapter}`,
          href: formatChapterHref(cleanBook, cleanChapter),
          title: `${motivationLabel} · ${chapter.title}`,
          subtitle: getChapterMotivationSubtitle(chapter),
          code: `Cap. ${chapter.code}`,
          part,
          chapter,
        });
      }

      for (const section of chapter.sections) {
        const cleanSection = normalizeSegment(section.slug);
        rawNodes.push({
          kind: 'section',
          slug: cleanSection,
          entryId: `${cleanBook}/${cleanSection}`,
          href: formatSectionHref(cleanBook, cleanSection),
          title: section.title,
          subtitle: section.subtitle,
          code: section.code,
          part,
          chapter,
          section,
        });
      }
    }
  }

  const total = rawNodes.length;

  return rawNodes.map((node, idx) => {
    const prevNode = idx > 0 ? rawNodes[idx - 1] : undefined;
    const nextNode = idx < total - 1 ? rawNodes[idx + 1] : undefined;

    return {
      ...node,
      index: idx + 1,
      total,
      prev: prevNode
        ? {
            code: prevNode.code,
            title: prevNode.title,
            href: prevNode.href,
          }
        : null,
      next: nextNode
        ? {
            code: nextNode.code,
            title: nextNode.title,
            href: nextNode.href,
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

export function findReadingNode(
  book: BookManifest,
  nodeSlug: string,
): BookReadingNode | undefined {
  const target = normalizeSegment(nodeSlug);
  return flattenBookReadingNodes(book).find((item) => item.slug === target);
}

export function getFirstSectionHref(book: BookManifest): string | null {
  const first = flattenBookSections(book)[0];
  return first ? first.href : null;
}

export function getFirstReadingHref(book: BookManifest): string | null {
  const first = flattenBookReadingNodes(book)[0];
  return first ? first.href : null;
}

export function getBookStats(book: BookManifest, options?: VisibilityOptions): BookStats {
  const source = resolveBookTree(book, options);
  let chaptersCount = 0;
  let sectionsCount = 0;
  let simulatorsCount = 0;
  let videosCount = 0;

  for (const part of source.parts) {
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
    partsCount: source.parts.length,
    chaptersCount,
    sectionsCount,
    simulatorsCount,
    videosCount,
  };
}
