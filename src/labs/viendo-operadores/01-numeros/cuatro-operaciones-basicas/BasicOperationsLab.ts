import { Animator, easeOutCubic } from '@/engine/Animator';
import {
  CanvasSurface,
  type CanvasPoint,
  type CanvasRenderContext,
} from '@/engine/CanvasSurface';
import type { CanvasTheme } from '@/engine/themeTokens';
import {
  clampOperand,
  computeNumberLineRange,
  evaluateBasicOperation,
  formatNumber,
  interpolateTransformValue,
  type ArithmeticResult,
  type BasicOpId,
  type NumberLineRange,
} from '@/math/arithmetic';

export interface BasicOperationsLabOptions {
  canvas: HTMLCanvasElement;
  initialA?: number;
  initialB?: number;
  initialOp?: BasicOpId;
  onChangeA?: (nextA: number) => void;
  onStateChange?: (result: ArithmeticResult) => void;
}

interface AxisMetrics {
  padX: number;
  usableW: number;
  axisY: number;
  range: NumberLineRange;
  compact: boolean;
}

const TWO_PI = Math.PI * 2;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export class BasicOperationsLab {
  private readonly surface: CanvasSurface;
  private readonly animator = new Animator();
  private readonly onChangeA?: (nextA: number) => void;
  private readonly onStateChange?: (result: ArithmeticResult) => void;

  private a: number;
  private b: number;
  private op: BasicOpId;
  private progress = 1;

  private metrics: AxisMetrics | null = null;
  private hoveringA = false;
  private draggingA = false;
  private activePointerId: number | null = null;

  constructor(options: BasicOperationsLabOptions) {
    this.a = clampOperand(options.initialA ?? 1);
    this.b = clampOperand(options.initialB ?? 4);
    this.op = options.initialOp ?? 'ADD';
    this.onChangeA = options.onChangeA;
    this.onStateChange = options.onStateChange;

    this.surface = new CanvasSurface({
      canvas: options.canvas,
      onRender: (frame) => this.render(frame),
    });

    const canvas = this.surface.canvas;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);

    this.emitState();
    this.surface.renderNow();
  }

  getResult(): ArithmeticResult {
    return evaluateBasicOperation(this.op, this.a, this.b);
  }

  setA(value: number): void {
    const next = clampOperand(value);
    if (next === this.a) return;
    this.animator.cancel();
    this.a = next;
    this.progress = 1;
    this.emitState();
    this.surface.requestRender();
  }

  setB(value: number): void {
    const next = clampOperand(value);
    if (next === this.b) return;
    this.animator.cancel();
    this.b = next;
    this.progress = 1;
    this.emitState();
    this.surface.requestRender();
  }

  setOperator(op: BasicOpId): void {
    if (op === this.op) return;
    this.animator.cancel();
    this.op = op;
    this.progress = 1;
    this.emitState();
    this.surface.requestRender();
  }

  setState(op: BasicOpId, a: number, b: number): void {
    const nextA = clampOperand(a);
    const nextB = clampOperand(b);
    if (op === this.op && nextA === this.a && nextB === this.b) return;
    this.animator.cancel();
    this.op = op;
    this.a = nextA;
    this.b = nextB;
    this.progress = 1;
    this.emitState();
    this.surface.requestRender();
  }

  playAnimation(): void {
    const evaluated = this.getResult();
    if (!evaluated.defined) {
      this.progress = 1;
      this.surface.requestRender();
      return;
    }

    this.animator.animate({
      from: 0,
      to: 1,
      durationMs: 720,
      ease: easeOutCubic,
      onUpdate: (value) => {
        this.progress = value;
        this.surface.requestRender();
      },
      onComplete: () => {
        this.progress = 1;
        this.surface.requestRender();
      },
    });
  }

  destroy(): void {
    this.animator.cancel();
    const canvas = this.surface.canvas;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointercancel', this.handlePointerUp);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.surface.destroy();
  }

  private emitState(): void {
    this.onStateChange?.(this.getResult());
  }

  private xOf(value: number, metrics: AxisMetrics): number {
    const span = Math.max(1e-6, metrics.range.max - metrics.range.min);
    return metrics.padX + ((value - metrics.range.min) / span) * metrics.usableW;
  }

  private valueFromX(x: number, metrics: AxisMetrics): number {
    const ratio = (x - metrics.padX) / Math.max(1, metrics.usableW);
    const raw = metrics.range.min + ratio * (metrics.range.max - metrics.range.min);
    const snap = metrics.range.step >= 5 ? 1 : 0.5;
    return clampOperand(Math.round(raw / snap) * snap);
  }

  private isNearA(pt: CanvasPoint): boolean {
    if (!this.metrics) return false;
    const ax = this.xOf(this.a, this.metrics);
    return Math.hypot(pt.x - ax, pt.y - this.metrics.axisY) <= 18;
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const pt = this.surface.toLocalPoint(event);
    if (!this.isNearA(pt)) return;

    this.animator.cancel();
    this.progress = 1;
    this.draggingA = true;
    this.hoveringA = true;
    this.activePointerId = event.pointerId;
    this.surface.canvas.style.cursor = 'grabbing';
    event.preventDefault();

    try {
      this.surface.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Ignorar si el navegador no soporta captura.
    }
    this.surface.requestRender();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const pt = this.surface.toLocalPoint(event);

    if (this.draggingA && this.activePointerId === event.pointerId && this.metrics) {
      const nextA = this.valueFromX(pt.x, this.metrics);
      if (nextA !== this.a) {
        this.a = nextA;
        this.onChangeA?.(nextA);
        this.emitState();
        this.surface.requestRender();
      }
      return;
    }

    const near = this.isNearA(pt);
    if (near !== this.hoveringA) {
      this.hoveringA = near;
      this.surface.canvas.style.cursor = near ? 'ew-resize' : 'default';
      this.surface.requestRender();
    }
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (this.activePointerId !== event.pointerId) return;

    this.draggingA = false;
    this.activePointerId = null;

    try {
      if (this.surface.canvas.hasPointerCapture(event.pointerId)) {
        this.surface.canvas.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Sin efecto si ya fue liberada.
    }

    const pt = this.surface.toLocalPoint(event);
    this.hoveringA = this.isNearA(pt);
    this.surface.canvas.style.cursor = this.hoveringA ? 'ew-resize' : 'default';
    this.surface.requestRender();
  };

  private readonly handlePointerLeave = (): void => {
    if (this.draggingA) return;
    if (this.hoveringA) {
      this.hoveringA = false;
      this.surface.canvas.style.cursor = 'default';
      this.surface.requestRender();
    }
  };

  private render(frame: CanvasRenderContext): void {
    const { ctx, width, height, theme } = frame;
    const evaluated = this.getResult();
    const compact = width < 520;
    const padX = clamp(width * 0.055, 18, 40);
    const usableW = Math.max(160, width - padX * 2);
    const axisY = height * 0.62;
    const range = computeNumberLineRange(this.a, evaluated.result, compact ? 6 : 10);

    const metrics: AxisMetrics = { padX, usableW, axisY, range, compact };
    this.metrics = metrics;

    ctx.clearRect(0, 0, width, height);

    this.drawNumberLine(ctx, width, metrics, theme);
    this.drawInitialSegment(ctx, metrics, theme);

    if (!evaluated.defined) {
      this.drawUndefinedBadge(ctx, metrics, theme);
      return;
    }

    const currentVal =
      interpolateTransformValue(this.op, this.a, this.b, this.progress) ?? evaluated.result ?? 0;

    if (this.op === 'ADD' || this.op === 'SUB') {
      this.drawTranslation(ctx, metrics, theme, evaluated, currentVal);
    } else if (this.op === 'MUL') {
      this.drawScaling(ctx, metrics, theme, evaluated, currentVal);
    } else {
      this.drawDivision(ctx, metrics, theme, evaluated, currentVal);
    }
  }

  private drawNumberLine(
    ctx: CanvasRenderingContext2D,
    width: number,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const { axisY, padX, range, compact } = metrics;
    const leftEdge = Math.max(8, padX - 10);
    const rightEdge = Math.min(width - 8, width - padX + 10);

    // Eje horizontal plano
    ctx.save();
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leftEdge, axisY);
    ctx.lineTo(rightEdge, axisY);
    ctx.stroke();

    // Flechas discretas en los extremos de la recta
    ctx.fillStyle = theme.axis;
    ctx.beginPath();
    ctx.moveTo(leftEdge - 4, axisY);
    ctx.lineTo(leftEdge + 2, axisY - 3.5);
    ctx.lineTo(leftEdge + 2, axisY + 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rightEdge + 4, axisY);
    ctx.lineTo(rightEdge - 2, axisY - 3.5);
    ctx.lineTo(rightEdge - 2, axisY + 3.5);
    ctx.closePath();
    ctx.fill();

    // Ticks y etiquetas calibradas
    const step = range.step;
    const totalSteps = Math.round((range.max - range.min) / step);
    const minLabelSpacing = compact ? 38 : 44;
    let lastLabelX = -Infinity;

    for (let i = 0; i <= totalSteps; i += 1) {
      const value = range.min + i * step;
      const isOrigin = Math.abs(value) < 1e-6;
      const x = this.xOf(value, metrics);

      ctx.strokeStyle = isOrigin ? theme.input : theme.axis;
      ctx.lineWidth = isOrigin ? 2 : 1.2;
      const tickHalf = isOrigin ? 10 : 5;

      ctx.beginPath();
      ctx.moveTo(x, axisY - tickHalf);
      ctx.lineTo(x, axisY + tickHalf);
      ctx.stroke();

      if (isOrigin || x - lastLabelX >= minLabelSpacing) {
        ctx.font = `${isOrigin ? 700 : 500} ${compact ? 10 : 11}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = isOrigin ? theme.input : theme.tickText;
        ctx.fillText(formatNumber(value), x, axisY + 14);
        lastLabelX = x;
      }
    }

    ctx.restore();
  }

  private drawInitialSegment(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const x0 = this.xOf(0, metrics);
    const xA = this.xOf(this.a, metrics);
    const { axisY, compact } = metrics;

    ctx.save();

    // Segmento plano [0, a] en Tinta (--input)
    const segLeft = Math.min(x0, xA);
    const segW = Math.abs(xA - x0);
    if (segW > 1) {
      const barH = 6;
      traceRoundedRect(ctx, segLeft, axisY - barH / 2, segW, barH, 3);
      ctx.fillStyle = theme.input;
      ctx.fill();
    }

    // Punto ancla en a (arrastrable)
    ctx.beginPath();
    ctx.arc(xA, axisY, this.hoveringA || this.draggingA ? 7 : 5.5, 0, TWO_PI);
    ctx.fillStyle = theme.input;
    ctx.fill();

    if (this.hoveringA || this.draggingA) {
      ctx.beginPath();
      ctx.arc(xA, axisY, 10.5, 0, TWO_PI);
      ctx.strokeStyle = theme.output;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Etiqueta discreta del valor inicial bajo el eje
    ctx.font = `600 ${compact ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.input;
    ctx.fillText(`a = ${formatNumber(this.a)}`, xA, axisY + 32);

    ctx.restore();
  }

  private drawTranslation(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    evaluated: ArithmeticResult,
    currentVal: number,
  ): void {
    const xA = this.xOf(this.a, metrics);
    const xCurr = this.xOf(currentVal, metrics);
    const { axisY, compact } = metrics;
    const vecY = axisY - 40;
    const delta = evaluated.delta ?? 0;

    ctx.save();

    // Guías verticales punteadas desde a y desde el punto actual
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xA, axisY - 7);
    ctx.lineTo(xA, vecY);
    ctx.moveTo(xCurr, vecY);
    ctx.lineTo(xCurr, axisY - 7);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vector horizontal plano de desplazamiento en Carmesí
    const dist = xCurr - xA;
    if (Math.abs(dist) > 2) {
      const dir = Math.sign(dist);
      const headLen = Math.min(8, Math.abs(dist) * 0.45);

      ctx.strokeStyle = theme.output;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xA, vecY);
      ctx.lineTo(xCurr - dir * headLen, vecY);
      ctx.stroke();

      // Punta de flecha plana
      ctx.fillStyle = theme.output;
      ctx.beginPath();
      ctx.moveTo(xCurr, vecY);
      ctx.lineTo(xCurr - dir * headLen, vecY - 4.5);
      ctx.lineTo(xCurr - dir * headLen, vecY + 4.5);
      ctx.closePath();
      ctx.fill();

      // Marcas unitarias sutiles sobre el desplazamiento si es entero pequeño
      const absDelta = Math.abs(delta);
      if (Number.isInteger(absDelta) && absDelta >= 2 && absDelta <= 12) {
        const shownSteps = Math.floor(absDelta * this.progress);
        ctx.strokeStyle = theme.output;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.55;
        for (let s = 1; s < shownSteps; s += 1) {
          const sx = this.xOf(this.a + Math.sign(delta) * s, metrics);
          ctx.beginPath();
          ctx.moveTo(sx, vecY - 3.5);
          ctx.lineTo(sx, vecY + 3.5);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }

    // Etiqueta del desplazamiento arriba del vector
    const signStr = delta >= 0 ? `+${formatNumber(delta)}` : formatNumber(delta);
    const midX = (xA + xCurr) / 2;
    ctx.font = `600 ${compact ? 10.5 : 11.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = theme.output;
    ctx.fillText(signStr, midX, vecY - 9);

    // Marcador resultado en Carmesí sobre la recta
    this.drawResultMarker(ctx, xCurr, axisY, currentVal, theme, compact);

    ctx.restore();
  }

  private drawScaling(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    evaluated: ArithmeticResult,
    currentVal: number,
  ): void {
    const x0 = this.xOf(0, metrics);
    const xA = this.xOf(this.a, metrics);
    const xCurr = this.xOf(currentVal, metrics);
    const { axisY, compact } = metrics;
    const barY = axisY - 34;
    const barH = 8;

    ctx.save();

    // Arco plano de reflexión sobre el origen cuando b < 0 y a != 0
    if (this.b < 0 && Math.abs(this.a) > 1e-6) {
      const arcR = 14;
      ctx.strokeStyle = theme.output;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x0, barY - 2, arcR, Math.PI, 0, false);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Guía vertical punteada desde el extremo transformado al eje
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.65;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xCurr, barY + barH / 2);
    ctx.lineTo(xCurr, axisY - 7);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Barra transformada plana [0, currentVal] en Carmesí
    const left = Math.min(x0, xCurr);
    const width = Math.abs(xCurr - x0);
    if (width > 1) {
      traceRoundedRect(ctx, left, barY - barH / 2, width, barH, 3);
      ctx.fillStyle = theme.output;
      ctx.fill();

      // Subdivisiones de copias de [0, a] cuando |b| es entero pequeño (2..12)
      const absB = Math.abs(this.b);
      if (Number.isInteger(absB) && absB >= 2 && absB <= 12 && Math.abs(this.a) > 1e-6) {
        const unitSigned = this.b < 0 ? -this.a : this.a;
        ctx.strokeStyle = theme.bg;
        ctx.lineWidth = 1.6;
        for (let k = 1; k < absB; k += 1) {
          const tickVal = unitSigned * k;
          if (Math.abs(tickVal) < Math.abs(currentVal) - 1e-6) {
            const tx = this.xOf(tickVal, metrics);
            ctx.beginPath();
            ctx.moveTo(tx, barY - barH / 2);
            ctx.lineTo(tx, barY + barH / 2);
            ctx.stroke();
          }
        }
      }
    }

    // Marca de referencia de a en el nivel de la barra (para comparar alargamiento/acortamiento)
    ctx.strokeStyle = theme.input;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(xA, barY - 7);
    ctx.lineTo(xA, barY + 7);
    ctx.stroke();

    // Etiqueta del factor
    const labelX = width > 28 ? (x0 + xCurr) / 2 : xCurr;
    ctx.font = `600 ${compact ? 10.5 : 11.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = theme.output;
    ctx.fillText(`×${formatNumber(evaluated.b)}`, labelX, barY - 12);

    this.drawResultMarker(ctx, xCurr, axisY, currentVal, theme, compact);

    ctx.restore();
  }

  private drawDivision(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    evaluated: ArithmeticResult,
    currentVal: number,
  ): void {
    const x0 = this.xOf(0, metrics);
    const xA = this.xOf(this.a, metrics);
    const xCurr = this.xOf(currentVal, metrics);
    const { axisY, compact } = metrics;
    const barY = axisY - 34;
    const barH = 8;

    ctx.save();

    // Arco de reflexión sobre el origen cuando b < 0 y a != 0
    if (this.b < 0 && Math.abs(this.a) > 1e-6) {
      ctx.strokeStyle = theme.output;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x0, barY - 2, 14, Math.PI, 0, false);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Si |b| es un entero pequeño (2..12), mostrar la partición del segmento original [0, a] en |b| partes
    const absB = Math.abs(this.b);
    if (Number.isInteger(absB) && absB >= 2 && absB <= 12 && Math.abs(this.a) > 1e-6) {
      const refLeft = Math.min(x0, xA);
      const refW = Math.abs(xA - x0);
      traceRoundedRect(ctx, refLeft, barY - barH / 2, refW, barH, 3);
      ctx.strokeStyle = theme.axis;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let k = 1; k < absB; k += 1) {
        const px = this.xOf((this.a * k) / absB, metrics);
        ctx.beginPath();
        ctx.moveTo(px, barY - barH / 2);
        ctx.lineTo(px, barY + barH / 2);
        ctx.stroke();
      }
    }

    // Guía vertical punteada desde el resultado al eje
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.65;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xCurr, barY + barH / 2);
    ctx.lineTo(xCurr, axisY - 7);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Barra resultante plana [0, currentVal] en Carmesí
    const left = Math.min(x0, xCurr);
    const width = Math.abs(xCurr - x0);
    if (width > 1) {
      traceRoundedRect(ctx, left, barY - barH / 2, width, barH, 3);
      ctx.fillStyle = theme.output;
      ctx.fill();
    }

    const labelX = width > 28 ? (x0 + xCurr) / 2 : xCurr;
    ctx.font = `600 ${compact ? 10.5 : 11.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = theme.output;
    ctx.fillText(`÷${formatNumber(evaluated.b)}`, labelX, barY - 12);

    this.drawResultMarker(ctx, xCurr, axisY, currentVal, theme, compact);

    ctx.restore();
  }

  private drawResultMarker(
    ctx: CanvasRenderingContext2D,
    x: number,
    axisY: number,
    value: number,
    theme: CanvasTheme,
    compact: boolean,
  ): void {
    ctx.beginPath();
    ctx.arc(x, axisY, 6, 0, TWO_PI);
    ctx.fillStyle = theme.output;
    ctx.fill();

    // Etiqueta limpia del valor resultante
    const text = `= ${formatNumber(value)}`;
    ctx.font = `700 ${compact ? 10.5 : 11.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = theme.output;
    ctx.fillText(text, x, axisY - 12);
  }

  private drawUndefinedBadge(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const x0 = this.xOf(0, metrics);
    const y = metrics.axisY - 36;
    const text = '÷ 0 · indefinido';

    ctx.save();
    ctx.font = `600 ${metrics.compact ? 10.5 : 11.5}px "JetBrains Mono", monospace`;
    const textW = ctx.measureText(text).width;
    const boxW = textW + 22;
    const boxH = 26;

    traceRoundedRect(ctx, x0 - boxW / 2, y - boxH / 2, boxW, boxH, 13);
    ctx.fillStyle = theme.mode === 'dark' ? 'rgba(236, 107, 130, 0.16)' : 'rgba(181, 41, 69, 0.10)';
    ctx.fill();
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = theme.output;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x0, y + 0.5);
    ctx.restore();
  }
}
