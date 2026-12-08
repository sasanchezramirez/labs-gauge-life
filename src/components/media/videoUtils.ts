export interface VideoChapter {
  time: number;
  label: string;
}

export function sanitizeSeconds(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 0;
  }
  return Math.floor(seconds);
}

export function buildYouTubeEmbedUrl(youtubeId: string, startSeconds = 0): string {
  const safeId = encodeURIComponent(youtubeId.trim());
  const safeStart = sanitizeSeconds(startSeconds);
  return `https://www.youtube-nocookie.com/embed/${safeId}?autoplay=1&rel=0&modestbranding=1&start=${safeStart}`;
}

export function buildYouTubeWatchUrl(youtubeId: string, startSeconds = 0): string {
  const safeId = encodeURIComponent(youtubeId.trim());
  const safeStart = sanitizeSeconds(startSeconds);
  const base = `https://www.youtube.com/watch?v=${safeId}`;
  return safeStart > 0 ? `${base}&t=${safeStart}s` : base;
}

export function buildYouTubeThumbnailUrl(youtubeId: string): string {
  const safeId = encodeURIComponent(youtubeId.trim());
  return `https://i.ytimg.com/vi/${safeId}/hqdefault.jpg`;
}

export function formatTimestamp(seconds: number): string {
  const safe = sanitizeSeconds(seconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
