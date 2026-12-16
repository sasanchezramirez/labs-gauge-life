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

export class BasicOperationsLab {
  private readonly surface: CanvasSurface;
  private readonly stageAnimator = new Animator();
  private readonly valueAnimator = new Animator();
  private readonly onChangeA?: (nextA: number) => void;
  private readonly onStateChange?: (result: ArithmeticResult) => void;

  private a: number;
  private b: number;
  private displayA: number;
  private displayB: number;
  private op: BasicOpId;
  private stageProgress = 1;

  private metrics: AxisMetrics | null = null;
  private hoveringA = false;
  private draggingA = false;
  private activePointerId: number | null = null;

  constructor(options: BasicOperationsLabOptions) {
    this.a = clampOperand(options.initialA ?? 1);
    this.b = clampOperand(options.initialB ?? 4);
    this.displayA = this.a;
    this.displayB = this.b;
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
    this.playAnimation();
  }

  getResult(): ArithmeticResult {
    return evaluateBasicOperation(this.op, this.a, this.b);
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

  setOperator(op: BasicOpId): void {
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

    const duration = this.op === 'SUB' ? 1020 : this.op === 'ADD' ? 880 : 760;

    this.stageAnimator.animate({
      from: 0,
      to: 1,
      durationMs: duration,
      ease: (t) => t, // Cada subfase aplica su propia curva easeOutCubic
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

    // Rango estable que siempre incluye 0, a, b (porque b nace en 0), -b (en resta) y el resultado
    const extremes = [0, this.a, this.b];
    if (this.op === 'SUB') extremes.push(-this.b);
    if (targetEval.result !== null) extremes.push(targetEval.result);

    const minVal = Math.min(...extremes);
    const maxVal = Math.max(...extremes);
    const baseRange = computeNumberLineRange(minVal, maxVal, compact ? 6 : 10);

    const metrics: AxisMetrics = { padX, usableW, axisY, hoverY, range: baseRange, compact };
    this.metrics = metrics;

    ctx.clearRect(0, 0, width, height);

    this.drawNumberLine(ctx, width, metrics, theme);
    this.drawInitialSegmentA(ctx, metrics, theme);

    if (!targetEval.defined) {
      this.drawUndefinedBadge(ctx, metrics, theme);
      return;
    }

    if (this.op === 'ADD') {
      this.drawAddChoreography(ctx, metrics, theme);
    } else if (this.op === 'SUB') {
      this.drawSubChoreography(ctx, metrics, theme);
    } else if (this.op === 'MUL') {
      this.drawMulChoreography(ctx, metrics, theme);
    } else {
      this.drawDivChoreography(ctx, metrics, theme);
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

  /** Dibuja la referencia del segmento [0, val] medido desde el origen, antes de trasladarlo */
  private drawOriginGhostRod(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    val: number,
    label: string,
  ): void {
    const x0 = this.xOf(0, metrics);
    const xV = this.xOf(val, metrics);
    const y = metrics.hoverY;

    ctx.save();
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(xV, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = theme.tickText;
    ctx.beginPath();
    ctx.arc(x0, y, 2.8, 0, TWO_PI);
    ctx.arc(xV, y, 2.8, 0, TWO_PI);
    ctx.fill();

    // Guía vertical sutil en el origen conectando 0 con el segmento b
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(x0, metrics.axisY - 10);
    ctx.lineTo(x0, y + 4);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = `500 ${metrics.compact ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = theme.tickText;
    ctx.fillText(label, (x0 + xV) / 2, y - 8);
    ctx.restore();
  }

  /** Dibuja un segmento rígido plano en Carmesí con sus dos extremos marcados */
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
    ctx.arc(xStart, y, 3.8, 0, TWO_PI);
    ctx.arc(xEnd, y, 4.8, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  /** Arco curvo limpio de traslado desde el segmento en el origen hasta su destino */
  private drawTransportArc(
    ctx: CanvasRenderingContext2D,
    fromX: number,
    toX: number,
    baseY: number,
    theme: CanvasTheme,
    alpha = 0.72,
  ): void {
    const dist = toX - fromX;
    if (Math.abs(dist) < 14) return;

    const archH = clamp(Math.abs(dist) * 0.22, 16, 44);
    const ctrlX = (fromX + toX) / 2;
    const ctrlY = baseY - archH;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.35;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(fromX, baseY - 6);
    ctx.quadraticCurveTo(ctrlX, ctrlY, toX, baseY - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Punta de flecha tangente al final de la curva cuadrática
    const tanX = toX - ctrlX;
    const tanY = baseY - 6 - ctrlY;
    const angle = Math.atan2(tanY, tanX);
    const head = 6;
    ctx.fillStyle = theme.output;
    ctx.beginPath();
    ctx.moveTo(toX, baseY - 6);
    ctx.lineTo(toX - head * Math.cos(angle - 0.5), baseY - 6 - head * Math.sin(angle - 0.5));
    ctx.lineTo(toX - head * Math.cos(angle + 0.5), baseY - 6 - head * Math.sin(angle + 0.5));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Pequeña flecha vertical discreta mostrando el asentamiento sobre la recta */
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

  /**
   * SUMA (+): ambas cantidades [0, a] y [0, b] nacen en 0;
   * el segmento rígido b se traslada hasta la punta de a y desciende sobre la recta.
   */
  private drawAddChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const a = this.displayA;
    const b = this.displayB;
    const t = this.stageProgress;

    const moveT = easeOutCubic(clamp(t / 0.72, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.72) / 0.28, 0, 1));

    // Fantasma de b medido desde el origen [0, b]
    this.drawOriginGhostRod(ctx, metrics, theme, b, `b = ${formatNumber(this.b)}`);

    const startVal = a * moveT;
    const endVal = startVal + b;
    const xStart = this.xOf(startVal, metrics);
    const xEnd = this.xOf(endVal, metrics);

    // Arco de traslado desde el origen hasta la posición actual/final
    const midOrigin = this.xOf(b / 2, metrics);
    const midCurrent = (xStart + xEnd) / 2;
    if (moveT > 0.08) {
      this.drawTransportArc(
        ctx,
        midOrigin,
        midCurrent,
        metrics.hoverY,
        theme,
        0.55 + 0.25 * (1 - dropT),
      );
    }

    // Posición vertical: vuela con ligera elevación y luego baja a la recta numérica
    const flightLift = Math.abs(a) > EPS ? -9 * Math.sin(Math.PI * moveT) : 0;
    const rodY = metrics.hoverY + flightLift + (metrics.axisY - metrics.hoverY) * dropT;

    // Indicador vertical de descenso al asentarse
    if (t > 0.68) {
      this.drawDropArrow(ctx, xEnd, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    // Segmento rígido b en vuelo o ya acoplado en la recta
    this.drawRigidRod(ctx, xStart, xEnd, rodY, theme, 6);

    // Resultado sobre la recta cuando desciende
    if (dropT > 0.15) {
      const resultVal = a + b;
      this.drawResultMarker(ctx, this.xOf(resultVal, metrics), metrics.axisY, resultVal, theme, metrics.compact, dropT);
    }
  }

  /**
   * RESTA (−): ambas cantidades [0, a] y [0, b] nacen en 0;
   * b gira 180° alrededor de 0 (-b), se traslada a la punta de a y baja a la recta.
   */
  private drawSubChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const a = this.displayA;
    const b = this.displayB;
    const t = this.stageProgress;

    const flipT = easeOutCubic(clamp(t / 0.34, 0, 1));
    const moveT = easeOutCubic(clamp((t - 0.34) / 0.42, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.76) / 0.24, 0, 1));

    // Fantasma original [0, b] desde el origen
    this.drawOriginGhostRod(ctx, metrics, theme, b, `b = ${formatNumber(this.b)}`);

    // Fase 1: giro de [0, b] -> [0, -b] sobre el origen
    const flippedEnd = b * Math.cos(Math.PI * flipT);
    const startVal = a * moveT;
    const endVal = moveT > 0 ? startVal - b : flippedEnd;

    const xStart = this.xOf(startVal, metrics);
    const xEnd = this.xOf(endVal, metrics);

    // Arco de inversión alrededor de 0 si b != 0
    if (Math.abs(b) > EPS) {
      const x0 = this.xOf(0, metrics);
      ctx.save();
      ctx.strokeStyle = theme.output;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x0, metrics.hoverY, 13, Math.PI, 0, false);
      ctx.stroke();
      ctx.restore();
    }

    // Arco de traslado del segmento invertido (-b) hacia la punta de a
    if (moveT > 0.08) {
      const midNeg = this.xOf(-b / 2, metrics);
      const midCurr = (xStart + xEnd) / 2;
      this.drawTransportArc(
        ctx,
        midNeg,
        midCurr,
        metrics.hoverY,
        theme,
        0.55 + 0.25 * (1 - dropT),
      );
    }

    const flipLift = -8 * Math.sin(Math.PI * flipT);
    const flightLift = Math.abs(a) > EPS ? -8 * Math.sin(Math.PI * moveT) : 0;
    const rodY = metrics.hoverY + flipLift + flightLift + (metrics.axisY - metrics.hoverY) * dropT;

    if (t > 0.72) {
      this.drawDropArrow(ctx, xEnd, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    this.drawRigidRod(ctx, xStart, xEnd, rodY, theme, 6);

    if (dropT > 0.15) {
      const resultVal = a - b;
      this.drawResultMarker(ctx, this.xOf(resultVal, metrics), metrics.axisY, resultVal, theme, metrics.compact, dropT);
    }
  }

  /**
   * MULTIPLICACIÓN (×): una copia de [0, a] se eleva, se alarga/acorta (o refleja sobre 0)
   * según el factor b y desciende sobre la recta numérica.
   */
  private drawMulChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const a = this.displayA;
    const b = this.displayB;
    const t = this.stageProgress;

    const scaleT = easeOutCubic(clamp(t / 0.74, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.74) / 0.26, 0, 1));

    // Referencia original [0, a] en hoverY para percibir el alargamiento/acortamiento
    this.drawOriginGhostRod(ctx, metrics, theme, a, `×${formatNumber(this.b)}`);

    const currentFactor = 1 + (b - 1) * scaleT;
    const currentVal = a * currentFactor;
    const x0 = this.xOf(0, metrics);
    const xCurr = this.xOf(currentVal, metrics);
    const rodY = metrics.hoverY + (metrics.axisY - metrics.hoverY) * dropT;

    // Arco de reflexión sobre el origen cuando b < 0
    if (b < 0 && Math.abs(a) > EPS) {
      ctx.save();
      ctx.strokeStyle = theme.output;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x0, metrics.hoverY - 2, 15, Math.PI, 0, false);
      ctx.stroke();
      ctx.restore();
    }

    if (t > 0.7) {
      this.drawDropArrow(ctx, xCurr, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    this.drawRigidRod(ctx, x0, xCurr, rodY, theme, 7);

    // Subdivisiones limpias de copias de [0, a] cuando |b| es entero pequeño (2..12)
    const absB = Math.abs(this.b);
    if (Number.isInteger(absB) && absB >= 2 && absB <= 12 && Math.abs(a) > EPS) {
      const unitSigned = b < 0 ? -a : a;
      ctx.save();
      ctx.strokeStyle = theme.bg;
      ctx.lineWidth = 1.6;
      for (let k = 1; k < absB; k += 1) {
        const tickVal = unitSigned * k;
        if (Math.abs(tickVal) < Math.abs(currentVal) - EPS) {
          const tx = this.xOf(tickVal, metrics);
          ctx.beginPath();
          ctx.moveTo(tx, rodY - 4);
          ctx.lineTo(tx, rodY + 4);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (dropT > 0.15) {
      const resultVal = a * b;
      this.drawResultMarker(ctx, this.xOf(resultVal, metrics), metrics.axisY, resultVal, theme, metrics.compact, dropT);
    }
  }

  /**
   * DIVISIÓN (÷): el segmento [0, a] se parte en |b| tramos iguales (o se alarga si 0 < |b| < 1),
   * y la fracción resultante [0, a / b] baja a posicionarse sobre la recta.
   */
  private drawDivChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const a = this.displayA;
    const b = this.displayB;
    if (Math.abs(b) < EPS) return;

    const t = this.stageProgress;
    const sliceT = easeOutCubic(clamp(t / 0.72, 0, 1));
    const dropT = easeOutCubic(clamp((t - 0.72) / 0.28, 0, 1));

    const x0 = this.xOf(0, metrics);
    const xA = this.xOf(a, metrics);

    // Referencia de [0, a] partida en |b| tramos cuando es entero pequeño
    this.drawOriginGhostRod(ctx, metrics, theme, a, `÷${formatNumber(this.b)}`);

    const absB = Math.abs(this.b);
    if (Number.isInteger(absB) && absB >= 2 && absB <= 12 && Math.abs(a) > EPS) {
      ctx.save();
      ctx.strokeStyle = theme.axis;
      ctx.lineWidth = 1.25;
      for (let k = 1; k < absB; k += 1) {
        const px = this.xOf((a * k) / absB, metrics);
        ctx.beginPath();
        ctx.moveTo(px, metrics.hoverY - 5);
        ctx.lineTo(px, metrics.hoverY + 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (b < 0 && Math.abs(a) > EPS) {
      ctx.save();
      ctx.strokeStyle = theme.output;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.3;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(x0, metrics.hoverY - 2, 15, Math.PI, 0, false);
      ctx.stroke();
      ctx.restore();
    }

    const currentFactor = 1 + (1 / b - 1) * sliceT;
    const currentVal = a * currentFactor;
    const xCurr = this.xOf(currentVal, metrics);
    const rodY = metrics.hoverY + (metrics.axisY - metrics.hoverY) * dropT;

    // Marca de referencia de a para visualizar el acortamiento/alargamiento
    ctx.save();
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(xA, metrics.hoverY - 5);
    ctx.lineTo(xA, metrics.hoverY + 5);
    ctx.stroke();
    ctx.restore();

    if (t > 0.68) {
      this.drawDropArrow(ctx, xCurr, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
    }

    this.drawRigidRod(ctx, x0, xCurr, rodY, theme, 7);

    if (dropT > 0.15) {
      const resultVal = a / b;
      this.drawResultMarker(ctx, this.xOf(resultVal, metrics), metrics.axisY, resultVal, theme, metrics.compact, dropT);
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

  private drawUndefinedBadge(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
  ): void {
    const x0 = this.xOf(0, metrics);
    const y = metrics.hoverY;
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
