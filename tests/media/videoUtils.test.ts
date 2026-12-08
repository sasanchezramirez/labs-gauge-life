import { describe, expect, it } from 'vitest';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeThumbnailUrl,
  buildYouTubeWatchUrl,
  formatTimestamp,
  sanitizeSeconds,
} from '@/components/media/videoUtils';

describe('videoUtils (YouTube Lite Embed)', () => {
  it('sanitiza tiempos negativos, NaN, infinitos y decimales', () => {
    expect(sanitizeSeconds(-15)).toBe(0);
    expect(sanitizeSeconds(Number.NaN)).toBe(0);
    expect(sanitizeSeconds(Number.POSITIVE_INFINITY)).toBe(0);
    expect(sanitizeSeconds(75.9)).toBe(75);
  });

  it('genera URLs de embed sobre youtube-nocookie.com con parámetros seguros', () => {
    expect(buildYouTubeEmbedUrl('M7lc1UVf-VE', 75)).toBe(
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?autoplay=1&rel=0&modestbranding=1&start=75',
    );
    expect(buildYouTubeEmbedUrl(' M7lc1UVf-VE ', -10)).toBe(
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?autoplay=1&rel=0&modestbranding=1&start=0',
    );
  });

  it('genera URLs de watch y miniatura correctamente', () => {
    expect(buildYouTubeWatchUrl('M7lc1UVf-VE')).toBe(
      'https://www.youtube.com/watch?v=M7lc1UVf-VE',
    );
    expect(buildYouTubeWatchUrl('M7lc1UVf-VE', 120)).toBe(
      'https://www.youtube.com/watch?v=M7lc1UVf-VE&t=120s',
    );
    expect(buildYouTubeThumbnailUrl('M7lc1UVf-VE')).toBe(
      'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',
    );
  });

  it('formatea timestamps en MM:SS y H:MM:SS', () => {
    expect(formatTimestamp(0)).toBe('00:00');
    expect(formatTimestamp(75)).toBe('01:15');
    expect(formatTimestamp(3665)).toBe('1:01:05');
    expect(formatTimestamp(-5)).toBe('00:00');
  });
});
