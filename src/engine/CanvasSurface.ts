import { readCanvasTheme, type CanvasTheme } from './themeTokens';

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface CanvasRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  theme: CanvasTheme;
}

export type CanvasRenderFn = (frame: CanvasRenderContext) => void;

export interface CanvasSurfaceOptions {
  canvas: HTMLCanvasElement;
  onRender: CanvasRenderFn;
  maxDpr?: number;
}

export class CanvasSurface {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly onRender: CanvasRenderFn;
  private readonly maxDpr: number;
  private readonly resizeObserver: ResizeObserver | null;

  private width = 0;
  private height = 0;
  private dpr = 1;
  private theme: CanvasTheme;
  private rafId: number | null = null;
  private destroyed = false;

  constructor(options: CanvasSurfaceOptions) {
    const context = options.canvas.getContext('2d');
    if (!context) {
      throw new Error('No se pudo inicializar el contexto Canvas 2D.');
    }

    this.canvas = options.canvas;
    this.ctx = context;
    this.onRender = options.onRender;
    this.maxDpr = options.maxDpr ?? 3;
    this.theme = readCanvasTheme();

    this.syncSize();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        if (this.syncSize()) {
          this.requestRender();
        }
      });
      this.resizeObserver.observe(this.canvas);
    } else {
      this.resizeObserver = null;
    }

    window.addEventListener('labs:theme-change', this.handleThemeChange);
    window.addEventListener('resize', this.handleWindowResize);
  }

  getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  getTheme(): CanvasTheme {
    return this.theme;
  }

  toLocalPoint(event: Pick<MouseEvent, 'clientX' | 'clientY'>): CanvasPoint {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  requestRender(): void {
    if (this.destroyed || this.rafId !== null) return;
    this.rafId = window.requestAnimationFrame(() => {
      this.rafId = null;
      this.renderNow();
    });
  }

  renderNow(): void {
    if (this.destroyed) return;
    this.syncSize();
    if (this.width <= 0 || this.height <= 0) return;

    this.ctx.save();
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.onRender({
      ctx: this.ctx,
      width: this.width,
      height: this.height,
      dpr: this.dpr,
      theme: this.theme,
    });
    this.ctx.restore();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.resizeObserver?.disconnect();
    window.removeEventListener('labs:theme-change', this.handleThemeChange);
    window.removeEventListener('resize', this.handleWindowResize);
  }

  private readonly handleThemeChange = (): void => {
    this.theme = readCanvasTheme();
    this.requestRender();
  };

  private readonly handleWindowResize = (): void => {
    if (this.syncSize()) {
      this.requestRender();
    }
  };

  private syncSize(): boolean {
    const rect = this.canvas.getBoundingClientRect();
    const nextWidth = Math.max(0, Math.round(rect.width));
    const nextHeight = Math.max(0, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);

    const backingWidth = Math.round(nextWidth * nextDpr);
    const backingHeight = Math.round(nextHeight * nextDpr);

    const changed =
      nextWidth !== this.width ||
      nextHeight !== this.height ||
      nextDpr !== this.dpr ||
      this.canvas.width !== backingWidth ||
      this.canvas.height !== backingHeight;

    if (!changed) return false;

    this.width = nextWidth;
    this.height = nextHeight;
    this.dpr = nextDpr;

    if (backingWidth > 0 && backingHeight > 0) {
      this.canvas.width = backingWidth;
      this.canvas.height = backingHeight;
    }

    return true;
  }
}
