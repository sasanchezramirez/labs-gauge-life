import { Animator, easeOutCubic } from '@/engine/Animator';
import {
  CanvasSurface,
  type CanvasPoint,
  type CanvasRenderContext,
} from '@/engine/CanvasSurface';
import type { CanvasTheme } from '@/engine/themeTokens';
import {
  evaluateAdvancedOperation,
  type AdvancedArithmeticResult,
  type AdvancedOpId,
} from '@/math/advancedArithmetic';
import {
  clampOperand,
  computeNumberLineRange,
  formatNumber,
  type NumberLineRange,
} from '@/math/arithmetic';

export interface AdvancedOperationsLabOptions {
  canvas: HTMLCanvasElement;
  initialA?: number;
  initialB?: number;
  initialOp?: AdvancedOpId;
  onChangeA?: (nextA: number) => void;
  onStateChange?: (result: AdvancedArithmeticResult) => void;
}

interface AxisMetrics {
  padX: number;
  usableW: number;
  axisY: number;
  hoverY: number;
  range: NumberLineRange;
  compact: boolean;
}

const TWO_PI = Math.PI * 2;
const EPS = 1e-6;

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

export class AdvancedOperationsLab {
  private readonly surface: CanvasSurface;
  private readonly stageAnimator = new Animator();
  private readonly valueAnimator = new Animator();
  private readonly onChangeA?: (nextA: number) => void;
  private readonly onStateChange?: (result: AdvancedArithmeticResult) => void;

  private a: number;
  private b: number;
  private displayA: number;
  private displayB: number;
  private op: AdvancedOpId;
  private stageProgress = 1;

  private metrics: AxisMetrics | null = null;
  private hoveringA = false;
  private draggingA = false;
  private activePointerId: number | null = null;

  constructor(options: AdvancedOperationsLabOptions) {
    this.a = clampOperand(options.initialA ?? 2);
    this.b = clampOperand(options.initialB ?? 3);
    this.displayA = this.a;
    this.displayB = this.b;
    this.op = options.initialOp ?? 'POW';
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
    this.playAnimation();
  }

  getResult(): AdvancedArithmeticResult {
    return evaluateAdvancedOperation(this.op, this.a, this.b);
  }

  setA(value: number): void {
    const next = clampOperand(value);
    if (next === this.a) return;
    this.a = next;
    this.emitState();
    this.animateValuesFluidly();
  }

  setB(value: number): void {
    const next = clampOperand(value);
    if (next === this.b) return;
    this.b = next;
    this.emitState();
    this.animateValuesFluidly();
  }

  setOperator(op: AdvancedOpId): void {
    if (op === this.op) return;
    this.op = op;
    this.valueAnimator.cancel();
    this.displayA = this.a;
    this.displayB = this.b;
    this.emitState();
    this.playAnimation();
  }

  playAnimation(): void {
    const evaluated = this.getResult();
    this.valueAnimator.cancel();
    this.displayA = this.a;
    this.displayB = this.b;

    if (!evaluated.defined) {
      this.stageAnimator.cancel();
      this.stageProgress = 1;
      this.surface.requestRender();
      return;
    }

    const duration = this.op === 'ABS' ? 760 : 940;

    this.stageAnimator.animate({
      from: 0,
      to: 1,
      durationMs: duration,
      ease: (t) => t,
      onUpdate: (value) => {
        this.stageProgress = value;
        this.surface.requestRender();
      },
      onComplete: () => {
        this.stageProgress = 1;
        this.surface.requestRender();
      },
    });
  }

  destroy(): void {
    this.stageAnimator.cancel();
    this.valueAnimator.cancel();

    const canvas = this.surface.canvas;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointercancel', this.handlePointerUp);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    this.surface.destroy();
  }

  private animateValuesFluidly(): void {
    this.stageAnimator.cancel();
    this.stageProgress = 1;

    const startA = this.displayA;
    const startB = this.displayB;
    const targetA = this.a;
    const targetB = this.b;

    this.valueAnimator.animate({
      from: 0,
      to: 1,
      durationMs: 220,
      ease: easeOutCubic,
      onUpdate: (t) => {
        this.displayA = startA + (targetA - startA) * t;
        this.displayB = startB + (targetB - startB) * t;
        this.surface.requestRender();
      },
      onComplete: () => {
        this.displayA = targetA;
        this.displayB = targetB;
        this.surface.requestRender();
      },
    });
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
    const ax = this.xOf(this.displayA, this.metrics);
    return Math.hypot(pt.x - ax, pt.y - this.metrics.axisY) <= 18;
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const pt = this.surface.toLocalPoint(event);
    if (!this.isNearA(pt)) return;

    this.stageAnimator.cancel();
    this.valueAnimator.cancel();
    this.stageProgress = 1;
    this.draggingA = true;
    this.hoveringA = true;
    this.activePointerId = event.pointerId;
    this.surface.canvas.style.cursor = 'grabbing';
    event.preventDefault();

    try {
      this.surface.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Ignorar si no soporta captura.
    }
    this.surface.requestRender();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const pt = this.surface.toLocalPoint(event);

    if (this.draggingA && this.activePointerId === event.pointerId && this.metrics) {
      const nextA = this.valueFromX(pt.x, this.metrics);
      if (nextA !== this.a) {
        this.a = nextA;
        this.displayA = nextA;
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
    const targetEval = this.getResult();
    const compact = width < 520;
    const padX = clamp(width * 0.055, 18, 40);
    const usableW = Math.max(160, width - padX * 2);
    const axisY = height * 0.68;
    const hoverY = axisY - clamp(height * 0.27, 42, 58);

    const extremes = [0, 1, this.a];
    if (targetEval.result !== null) extremes.push(targetEval.result);
    for (const h of targetEval.hopPoints) {
      if (Number.isFinite(h)) extremes.push(h);
    }

    const minVal = Math.min(...extremes);
    const maxVal = Math.max(...extremes);
    const range = computeNumberLineRange(minVal, maxVal, compact ? 6 : 10);

    const metrics: AxisMetrics = { padX, usableW, axisY, hoverY, range, compact };
    this.metrics = metrics;

    ctx.clearRect(0, 0, width, height);

    this.drawNumberLine(ctx, width, metrics, theme);
    this.drawInitialSegmentA(ctx, metrics, theme);

    if (!targetEval.defined || targetEval.result === null) {
      this.drawStatusBadge(ctx, metrics, theme, targetEval.reason ?? targetEval.transformLabel);
      return;
    }

    const liveEval =
      this.stageProgress >= 1
        ? evaluateAdvancedOperation(this.op, this.displayA, this.displayB)
        : targetEval;

    if (!liveEval.defined || liveEval.result === null) {
      this.drawStatusBadge(ctx, metrics, theme, targetEval.reason ?? targetEval.transformLabel);
      return;
    }

    if (this.op === 'POW') {
      this.drawPowChoreography(ctx, metrics, theme, liveEval);
    } else if (this.op === 'ROOT') {
      this.drawRootChoreography(ctx, metrics, theme, liveEval);
    } else if (this.op === 'LOG') {
      this.drawLogChoreography(ctx, metrics, theme, liveEval);
    } else {
      this.drawAbsChoreography(ctx, metrics, theme, liveEval);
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

    ctx.save();
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leftEdge, axisY);
    ctx.lineTo(rightEdge, axisY);
    ctx.stroke();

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

    const step = range.step;
    const totalSteps = Math.round((range.max - range.min) / step);
    const minLabelSpacing = compact ? 38 : 44;
    let lastLabelX = -Infinity;

    for (let i = 0; i <= totalSteps; i += 1) {
      const value = range.min + i * step;
      const isOrigin = Math.abs(value) < EPS;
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

  private drawInitialSegmentA(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const x0 = this.xOf(0, metrics);
    const xA = this.xOf(this.displayA, metrics);
    const { axisY, compact } = metrics;

    ctx.save();

    const segLeft = Math.min(x0, xA);
    const segW = Math.abs(xA - x0);
    if (segW > 1) {
      const barH = 6;
      traceRoundedRect(ctx, segLeft, axisY - barH / 2, segW, barH, 3);
      ctx.fillStyle = theme.input;
      ctx.fill();
    }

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

    ctx.font = `600 ${compact ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = theme.input;
    ctx.fillText(`a = ${formatNumber(this.a)}`, xA, axisY + 32);

    ctx.restore();
  }

  private drawRigidRod(
    ctx: CanvasRenderingContext2D,
    xStart: number,
    xEnd: number,
    y: number,
    theme: CanvasTheme,
    height = 6,
  ): void {
    const left = Math.min(xStart, xEnd);
    const width = Math.abs(xEnd - xStart);

    ctx.save();
    if (width > 1) {
      traceRoundedRect(ctx, left, y - height / 2, width, height, height / 2);
      ctx.fillStyle = theme.output;
      ctx.fill();
    }

    ctx.fillStyle = theme.output;
    ctx.beginPath();
    ctx.arc(xStart, y, 3.6, 0, TWO_PI);
    ctx.arc(xEnd, y, 4.8, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  private drawHopArc(
    ctx: CanvasRenderingContext2D,
    fromX: number,
    toX: number,
    baseY: number,
    theme: CanvasTheme,
    label: string | null,
    alpha = 0.72,
    archScale = 1,
  ): void {
    const dist = toX - fromX;
    if (Math.abs(dist) < 8) return;

    const archH = clamp(Math.abs(dist) * 0.24 * archScale, 14, 42);
    const ctrlX = (fromX + toX) / 2;
    const ctrlY = baseY - archH;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.35;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(fromX, baseY - 5);
    ctx.quadraticCurveTo(ctrlX, ctrlY, toX, baseY - 5);
    ctx.stroke();
    ctx.setLineDash([]);

    const tanX = toX - ctrlX;
    const tanY = baseY - 5 - ctrlY;
    const angle = Math.atan2(tanY, tanX);
    const head = 5.5;
    ctx.fillStyle = theme.output;
    ctx.beginPath();
    ctx.moveTo(toX, baseY - 5);
    ctx.lineTo(toX - head * Math.cos(angle - 0.5), baseY - 5 - head * Math.sin(angle - 0.5));
    ctx.lineTo(toX - head * Math.cos(angle + 0.5), baseY - 5 - head * Math.sin(angle + 0.5));
    ctx.closePath();
    ctx.fill();

    if (label && Math.abs(dist) >= 24) {
      ctx.font = `600 9.5px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = theme.output;
      ctx.fillText(label, ctrlX, baseY - archH * 0.52 - 5);
    }
    ctx.restore();
  }

  private drawDropArrow(
    ctx: CanvasRenderingContext2D,
    x: number,
    fromY: number,
    toY: number,
    theme: CanvasTheme,
    alpha: number,
  ): void {
    if (alpha <= 0.05 || toY - fromY < 14) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.moveTo(x, fromY + 6);
    ctx.lineTo(x, toY - 8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = theme.output;
    ctx.beginPath();
    ctx.moveTo(x, toY - 6);
    ctx.lineTo(x - 3.2, toY - 11);
    ctx.lineTo(x + 3.2, toY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Marca sutil en el neutro multiplicativo 1 */
  private drawUnitAnchor(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const x1 = this.xOf(1, metrics);
    ctx.save();
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, metrics.axisY - 8);
    ctx.lineTo(x1, metrics.hoverY + 3);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = theme.tickText;
    ctx.beginPath();
    ctx.arc(x1, metrics.hoverY, 2.6, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  /**
   * POTENCIACIÓN (a^b): saltos multiplicativos sucesivos desde 1 (1 -> a -> a² -> ... -> a^b)
   * y descenso final de [0, a^b] sobre la recta.
   */
  private drawPowChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    ev: AdvancedArithmeticResult,
  ): void {
    const result = ev.result ?? 0;
    const t = this.stageProgress;
    const hopT = easeOutCubic(clamp(t / 0.74, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.74) / 0.26, 0, 1));

    const x0 = this.xOf(0, metrics);
    this.drawUnitAnchor(ctx, metrics, theme);

    const hops = ev.hopPoints;
    let currentVal = 1 + (result - 1) * hopT;

    if (hops.length >= 2) {
      const segCount = hops.length - 1;
      const progressIdx = hopT * segCount;
      const completed = Math.min(segCount, Math.floor(progressIdx));
      const frac = progressIdx - completed;

      const stepLabel = this.b < 0 ? `÷${formatNumber(this.a)}` : `×${formatNumber(this.a)}`;

      for (let i = 0; i < completed; i += 1) {
        const fromX = this.xOf(hops[i], metrics);
        const toX = this.xOf(hops[i + 1], metrics);
        this.drawHopArc(ctx, fromX, toX, metrics.hoverY, theme, i === completed - 1 ? stepLabel : null, 0.62);
      }

      if (completed < segCount) {
        const startV = hops[completed];
        const endV = hops[completed + 1];
        currentVal = startV + (endV - startV) * frac;
        this.drawHopArc(
          ctx,
          this.xOf(startV, metrics),
          this.xOf(currentVal, metrics),
          metrics.hoverY,
          theme,
          stepLabel,
          0.8,
        );
      } else {
        currentVal = hops[hops.length - 1];
      }
    } else {
      // Exponente fraccionario o caso general: arco continuo desde 1 hasta resultado
      this.drawHopArc(
        ctx,
        this.xOf(1, metrics),
        this.xOf(currentVal, metrics),
        metrics.hoverY,
        theme,
        `^${formatNumber(this.b)}`,
        0.7,
      );
    }

    const xCurr = this.xOf(currentVal, metrics);
    const rodY = metrics.hoverY + (metrics.axisY - metrics.hoverY) * dropT;

    if (t > 0.7) {
      this.drawDropArrow(ctx, xCurr, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    this.drawRigidRod(ctx, x0, xCurr, rodY, theme, 6.5);

    if (dropT > 0.15) {
      this.drawResultMarker(ctx, this.xOf(result, metrics), metrics.axisY, result, theme, metrics.compact, dropT);
    }
  }

  /**
   * RAÍZ (ᵇ√a): revela los b saltos multiplicativos iguales desde 1 hasta a,
   * y contrae/aísla el factor base [0, r] bajándolo a la recta numérica.
   */
  private drawRootChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    ev: AdvancedArithmeticResult,
  ): void {
    const result = ev.result ?? 0;
    const t = this.stageProgress;
    const isolateT = easeOutCubic(clamp(t / 0.72, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.72) / 0.28, 0, 1));

    const x0 = this.xOf(0, metrics);
    this.drawUnitAnchor(ctx, metrics, theme);

    // Mostrar los b saltos multiplicativos iguales que reconstruyen a desde 1
    const hops = ev.hopPoints;
    if (hops.length >= 2) {
      const factorLabel = `×${formatNumber(result)}`;
      for (let i = 0; i < hops.length - 1; i += 1) {
        const alpha = i === 0 ? 0.78 : 0.34;
        this.drawHopArc(
          ctx,
          this.xOf(hops[i], metrics),
          this.xOf(hops[i + 1], metrics),
          metrics.hoverY,
          theme,
          i === 0 ? factorLabel : null,
          alpha,
        );
      }
    }

    const currentVal = this.displayA + (result - this.displayA) * isolateT;
    const xCurr = this.xOf(currentVal, metrics);
    const rodY = metrics.hoverY + (metrics.axisY - metrics.hoverY) * dropT;

    if (t > 0.68) {
      this.drawDropArrow(ctx, xCurr, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    this.drawRigidRod(ctx, x0, xCurr, rodY, theme, 6.5);

    if (dropT > 0.15) {
      this.drawResultMarker(ctx, this.xOf(result, metrics), metrics.axisY, result, theme, metrics.compact, dropT);
    }
  }

  /**
   * LOGARITMO (log_b(a)): cuenta los saltos multiplicativos de base b desde 1 hasta a
   * (#1, #2, #3...) y proyecta ese conteo [0, log_b(a)] sobre la recta numérica.
   */
  private drawLogChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    ev: AdvancedArithmeticResult,
  ): void {
    const result = ev.result ?? 0;
    const t = this.stageProgress;
    const countT = easeOutCubic(clamp(t / 0.72, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.72) / 0.28, 0, 1));

    const x0 = this.xOf(0, metrics);
    this.drawUnitAnchor(ctx, metrics, theme);

    // Contar los saltos multiplicativos de base b desde 1 hasta a
    const hops = ev.hopPoints;
    if (hops.length >= 2) {
      const segCount = hops.length - 1;
      const shown = Math.max(1, Math.ceil(countT * segCount));
      for (let i = 0; i < Math.min(shown, segCount); i += 1) {
        const stepNum = result >= 0 ? `#${i + 1}` : `#-${i + 1}`;
        this.drawHopArc(
          ctx,
          this.xOf(hops[i], metrics),
          this.xOf(hops[i + 1], metrics),
          metrics.hoverY,
          theme,
          stepNum,
          0.62,
          0.95,
        );
      }
    }

    // Segmento del conteo log_b(a) que crece desde 0 y baja sobre la recta
    const currentCount = result * countT;
    const xCount = this.xOf(currentCount, metrics);
    const rodY = metrics.hoverY + (metrics.axisY - metrics.hoverY) * dropT;

    if (t > 0.68) {
      this.drawDropArrow(ctx, xCount, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    this.drawRigidRod(ctx, x0, xCount, rodY, theme, 6.5);

    if (dropT > 0.15) {
      this.drawResultMarker(ctx, this.xOf(result, metrics), metrics.axisY, result, theme, metrics.compact, dropT);
    }
  }

  /**
   * VALOR ABSOLUTO (|a|): si a < 0, pliega el segmento 180° alrededor del origen 0
   * hacia el semieje positivo y lo baja sobre la recta.
   */
  private drawAbsChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    ev: AdvancedArithmeticResult,
  ): void {
    const a = this.displayA;
    const result = ev.result ?? Math.abs(a);
    const t = this.stageProgress;
    const foldT = easeOutCubic(clamp(t / 0.72, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.72) / 0.28, 0, 1));

    const x0 = this.xOf(0, metrics);
    const needsFold = a < -EPS;

    const currentEnd = needsFold ? a * Math.cos(Math.PI * foldT) : a;
    const foldLift = needsFold ? -10 * Math.sin(Math.PI * foldT) : 0;
    const rodY = metrics.hoverY + foldLift + (metrics.axisY - metrics.hoverY) * dropT;

    if (needsFold) {
      this.drawHopArc(
        ctx,
        this.xOf(a / 2, metrics),
        this.xOf(Math.abs(a) / 2, metrics),
        metrics.hoverY,
        theme,
        '|a|',
        0.65,
      );
    }

    const xEnd = this.xOf(currentEnd, metrics);

    if (t > 0.68) {
      this.drawDropArrow(ctx, xEnd, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    this.drawRigidRod(ctx, x0, xEnd, rodY, theme, 6.5);

    if (dropT > 0.15) {
      this.drawResultMarker(ctx, this.xOf(result, metrics), metrics.axisY, result, theme, metrics.compact, dropT);
    }
  }

  private drawResultMarker(
    ctx: CanvasRenderingContext2D,
    x: number,
    axisY: number,
    value: number,
    theme: CanvasTheme,
    compact: boolean,
    alpha = 1,
  ): void {
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);

    ctx.beginPath();
    ctx.arc(x, axisY, 6, 0, TWO_PI);
    ctx.fillStyle = theme.output;
    ctx.fill();

    const text = formatNumber(value);
    ctx.font = `700 ${compact ? 11 : 12}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = theme.output;
    ctx.fillText(text, x, axisY - 12);
    ctx.restore();
  }

  private drawStatusBadge(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    text: string,
  ): void {
    const x0 = this.xOf(0, metrics);
    const y = metrics.hoverY;

    ctx.save();
    ctx.font = `600 ${metrics.compact ? 10 : 11}px "JetBrains Mono", monospace`;
    const textW = ctx.measureText(text).width;
    const boxW = textW + 22;
    const boxH = 26;
    const cx = clamp(x0, metrics.padX + boxW / 2, metrics.padX + metrics.usableW - boxW / 2);

    traceRoundedRect(ctx, cx - boxW / 2, y - boxH / 2, boxW, boxH, 13);
    ctx.fillStyle = theme.mode === 'dark' ? 'rgba(236, 107, 130, 0.16)' : 'rgba(181, 41, 69, 0.10)';
    ctx.fill();
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = theme.output;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, y + 0.5);
    ctx.restore();
  }
}
