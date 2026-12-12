export type ThemeMode = 'light' | 'dark';

export interface CanvasTheme {
  mode: ThemeMode;
  bg: string;
  plotBg: string;
  input: string;
  output: string;
  aux: string;
  secant: string;
  axis: string;
  tickText: string;
  emblemSoft: string;
  outputSoft: string;
}

const LIGHT_FALLBACK: CanvasTheme = {
  mode: 'light',
  bg: '#F7F6F2',
  plotBg: '#FFFFFF',
  input: '#23252A',
  output: '#B52945',
  aux: '#2B7059',
  secant: '#7D828D',
  axis: 'rgba(24, 25, 28, 0.14)',
  tickText: '#6C707A',
  emblemSoft: 'rgba(24, 25, 28, 0.11)',
  outputSoft: 'rgba(181, 41, 69, 0.44)',
};

const DARK_FALLBACK: CanvasTheme = {
  mode: 'dark',
  bg: '#121315',
  plotBg: '#17191D',
  input: '#E5E3DD',
  output: '#EC6B82',
  aux: '#6AC2A3',
  secant: '#9499A4',
  axis: 'rgba(255, 255, 255, 0.13)',
  tickText: '#8E929C',
  emblemSoft: 'rgba(255, 255, 255, 0.12)',
  outputSoft: 'rgba(236, 107, 130, 0.44)',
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
    bg: readVar(styles, '--bg', base.bg),
    plotBg: readVar(styles, '--plot-bg', base.plotBg),
    input: readVar(styles, '--input', base.input),
    output: readVar(styles, '--output', base.output),
    aux: readVar(styles, '--aux', base.aux),
    secant: readVar(styles, '--secant', base.secant),
    axis: readVar(styles, '--rule-strong', base.axis),
    tickText: readVar(styles, '--text-muted', base.tickText),
    emblemSoft: base.emblemSoft,
    outputSoft: base.outputSoft,
  };
}
