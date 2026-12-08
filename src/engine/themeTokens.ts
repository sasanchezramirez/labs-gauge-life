export type ThemeMode = 'light' | 'dark';

export interface CanvasTheme {
  mode: ThemeMode;
  canvasBg: string;
  input: string;
  output: string;
  aux: string;
  grid: string;
  panelBorder: string;
  tickText: string;
  bgStroke: string;
  bgStrokeFaint: string;
  emblemAccentSoft: string;
}

const LIGHT_FALLBACK: CanvasTheme = {
  mode: 'light',
  canvasBg: '#FAFAF8',
  input: '#1C2026',
  output: '#E84C1E',
  aux: '#1E5AA8',
  grid: '#E2E2DC',
  panelBorder: '#A5A6A0',
  tickText: '#565B64',
  bgStroke: 'rgba(28, 32, 38, 0.12)',
  bgStrokeFaint: 'rgba(28, 32, 38, 0.055)',
  emblemAccentSoft: 'rgba(232, 76, 30, 0.34)',
};

const DARK_FALLBACK: CanvasTheme = {
  mode: 'dark',
  canvasBg: '#151618',
  input: '#E6E4DF',
  output: '#F26430',
  aux: '#6E9EF2',
  grid: '#232529',
  panelBorder: '#464952',
  tickText: '#9B9C9A',
  bgStroke: 'rgba(230, 228, 223, 0.14)',
  bgStrokeFaint: 'rgba(230, 228, 223, 0.055)',
  emblemAccentSoft: 'rgba(242, 100, 48, 0.40)',
};

function readVar(styles: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = styles.getPropertyValue(name).trim();
  return value || fallback;
}

export function getDocumentThemeMode(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light';
}

export function readCanvasTheme(): CanvasTheme {
  const mode = getDocumentThemeMode();
  const base = mode === 'dark' ? DARK_FALLBACK : LIGHT_FALLBACK;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return base;
  }

  const styles = window.getComputedStyle(document.documentElement);

  return {
    mode,
    canvasBg: readVar(styles, '--canvas-bg', base.canvasBg),
    input: readVar(styles, '--input', base.input),
    output: readVar(styles, '--output', base.output),
    aux: readVar(styles, '--aux', base.aux),
    grid: readVar(styles, '--hairline', base.grid),
    panelBorder: readVar(styles, '--border-strong', base.panelBorder),
    tickText: readVar(styles, '--text-muted', base.tickText),
    bgStroke: base.bgStroke,
    bgStrokeFaint: base.bgStrokeFaint,
    emblemAccentSoft: base.emblemAccentSoft,
  };
}
