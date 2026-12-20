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
  autoPlay?: boolean;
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
    if (options.autoPlay ?? true) {
      this.playAnimation();
    }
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

    let duration = this.op === 'ABS' ? 760 : 940;
    if (this.op === 'POW') {
      const flipsCount = this.buildPowFlips(evaluated).length;
      duration = clamp(460 + flipsCount * 300, 920, 1950);
    } else if (this.op === 'ROOT') {
      const flipsCount = this.buildRootReverseFlips(evaluated).length;
      duration = clamp(460 + flipsCount * 320, 920, 1950);
    } else if (this.op === 'LOG') {
      const flipsCount = this.buildLogFlips(evaluated).length;
      duration = clamp(500 + flipsCount * 280, 960, 2000);
    }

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
   * Construye la secuencia discreta de giros rotacionales sobre el ancla (extremo actual)
   * para visualizar la potenciación como reincorporación/despliegue del segmento base.
   */
  private buildPowFlips(
    ev: AdvancedArithmeticResult,
  ): Array<{ from: number; pivot: number; to: number; label: string }> {
    const hops = ev.hopPoints;
    if (hops.length < 2) return [];

    const flips: Array<{ from: number; pivot: number; to: number; label: string }> = [];
    const baseInt = Math.round(this.a);
    const isSmallPositiveIntBase =
      Math.abs(this.a - baseInt) < EPS && baseInt >= 2 && baseInt <= 5 && this.b > 0;

    for (let i = 0; i < hops.length - 1; i += 1) {
      const vStart = hops[i];
      const vEnd = hops[i + 1];

      if (isSmallPositiveIntBase) {
        // Desplegar (a - 1) copias rígidas de longitud vStart rotando 180° sobre el extremo actual
        for (let copy = 1; copy < baseInt; copy += 1) {
          const anchor = vStart * copy;
          flips.push({
            from: anchor - vStart,
            pivot: anchor,
            to: anchor + vStart,
            label: copy === baseInt - 1 ? `×${baseInt}` : '',
          });
        }
      } else {
        // Caso general (bases > 5, negativas o exponentes negativos): giro discreto por paso
        const stepLabel = this.b < 0 ? `÷${formatNumber(this.a)}` : `×${formatNumber(this.a)}`;
        flips.push({
          from: 0,
          pivot: vStart,
          to: vEnd,
          label: stepLabel,
        });
      }
    }

    return flips;
  }

  /**
   * POTENCIACIÓN (a^b): reincorporación discreta del segmento base mediante rotación
   * de 180° sobre su ancla (el extremo actual en ese instante) y descenso final sobre la recta.
   */
  private drawPowChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    ev: AdvancedArithmeticResult,
  ): void {
    const result = ev.result ?? 0;
    const t = this.stageProgress;
    const unfoldPhaseEnd = 0.78;
    const unfoldT = clamp(t / unfoldPhaseEnd, 0, 1);
    const dropT = easeOutCubic(clamp((t - unfoldPhaseEnd) / (1 - unfoldPhaseEnd), 0, 1));

    const x0 = this.xOf(0, metrics);
    this.drawUnitAnchor(ctx, metrics, theme);

    const flips = this.buildPowFlips(ev);
    const rodY = metrics.hoverY + (metrics.axisY - metrics.hoverY) * dropT;

    if (flips.length > 0) {
      const totalFlips = flips.length;
      const exactStep = unfoldT * totalFlips;
      const completed = Math.min(totalFlips, Math.floor(exactStep));
      const localT = easeOutCubic(exactStep - completed);

      // Valor acumulado ya consolidado antes del giro en curso
      const settledVal = completed > 0 ? flips[completed - 1].to : 1;
      const xSettled = this.xOf(settledVal, metrics);

      // Segmento acumulado consolidado [0, settledVal]
      this.drawRigidRod(ctx, x0, xSettled, rodY, theme, 6.5);

      // Juntas discretas en los anclajes ya desplegados
      ctx.save();
      ctx.strokeStyle = theme.bg;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < completed; i += 1) {
        const px = this.xOf(flips[i].pivot, metrics);
        if (Math.abs(px - x0) > 3 && Math.abs(px - xSettled) > 3) {
          ctx.beginPath();
          ctx.moveTo(px, rodY - 4);
          ctx.lineTo(px, rodY + 4);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Arcos sutiles de los giros ya completados (memoria visual de las reincorporaciones)
      for (let i = 0; i < completed; i += 1) {
        const f = flips[i];
        const fx = this.xOf(f.from, metrics);
        const px = this.xOf(f.pivot, metrics);
        const tx = this.xOf(f.to, metrics);
        const rx = Math.max(Math.abs(px - fx), Math.abs(tx - px));
        const ry = clamp(rx * 0.42, 12, Math.max(18, metrics.hoverY - 22));
        if (rx > 5) {
          ctx.save();
          ctx.globalAlpha = 0.24 * (1 - dropT * 0.4);
          ctx.strokeStyle = theme.output;
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.ellipse(px, metrics.hoverY, rx, ry, 0, Math.PI, 0, false);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Giro rotacional activo alrededor del ancla (extremo actual)
      if (completed < totalFlips) {
        const active = flips[completed];
        const xFrom = this.xOf(active.from, metrics);
        const xPivot = this.xOf(active.pivot, metrics);
        const xTo = this.xOf(active.to, metrics);

        const startVec = xFrom - xPivot;
        const endVec = xTo - xPivot;
        const lenStart = Math.abs(startVec);
        const lenEnd = Math.abs(endVec);
        const curLen = lenStart + (lenEnd - lenStart) * localT;
        const dir = endVec >= 0 ? 1 : -1;

        // Rotación de 180° (de π a 0) alrededor del ancla xPivot
        const theta = Math.PI * (1 - localT);
        const ry = clamp(Math.max(lenStart, lenEnd) * 0.45, 16, Math.max(22, metrics.hoverY - 18));

        const tipX = xPivot + dir * curLen * Math.cos(theta);
        const tipY = metrics.hoverY - ry * Math.sin(theta);

        // Trayectoria rotacional punteada sobre el ancla
        if (Math.max(lenStart, lenEnd) > 6) {
          ctx.save();
          ctx.globalAlpha = 0.55;
          ctx.strokeStyle = theme.output;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3.5, 3]);
          ctx.beginPath();
          ctx.ellipse(
            xPivot,
            metrics.hoverY,
            Math.max(lenStart, lenEnd),
            ry,
            0,
            Math.PI,
            0,
            false,
          );
          ctx.stroke();
          ctx.restore();
        }

        // Brazo rígido rotando desde el ancla hacia su nueva posición
        ctx.save();
        ctx.strokeStyle = theme.output;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xPivot, metrics.hoverY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        // Extremo móvil del brazo
        ctx.fillStyle = theme.output;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4.5, 0, TWO_PI);
        ctx.fill();

        // Ancla de rotación destacada (pivote)
        ctx.fillStyle = theme.bg;
        ctx.beginPath();
        ctx.arc(xPivot, metrics.hoverY, 5.2, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = theme.output;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (active.label) {
          ctx.font = `600 10px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = theme.output;
          ctx.fillText(active.label, xPivot, metrics.hoverY - ry - 6);
        }
        ctx.restore();
      }

      if (t > unfoldPhaseEnd - 0.04) {
        this.drawDropArrow(ctx, this.xOf(result, metrics), metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
      }
    } else {
      // Exponente fraccionario o b = 0: transición limpia desde 1 hasta el resultado
      const eased = easeOutCubic(unfoldT);
      const currentVal = 1 + (result - 1) * eased;
      const xCurr = this.xOf(currentVal, metrics);

      this.drawHopArc(
        ctx,
        this.xOf(1, metrics),
        xCurr,
        metrics.hoverY,
        theme,
        `^${formatNumber(this.b)}`,
        0.7,
      );

      if (t > unfoldPhaseEnd - 0.04) {
        this.drawDropArrow(ctx, xCurr, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
      }

      this.drawRigidRod(ctx, x0, xCurr, rodY, theme, 6.5);
    }

    if (dropT > 0.15) {
      this.drawResultMarker(ctx, this.xOf(result, metrics), metrics.axisY, result, theme, metrics.compact, dropT);
    }
  }

  /**
   * Construye la secuencia inversa de plegados rotacionales (0 → π sobre cada ancla)
   * devolviendo los mapeos de potenciación desde el radicando a hasta el factor base r.
   */
  private buildRootReverseFlips(
    ev: AdvancedArithmeticResult,
  ): Array<{ startTip: number; pivot: number; endTip: number; afterVal: number; label: string }> {
    const hops = ev.hopPoints;
    const rootVal = ev.result;
    if (hops.length < 3 || rootVal === null) return [];

    const flips: Array<{
      startTip: number;
      pivot: number;
      endTip: number;
      afterVal: number;
      label: string;
    }> = [];

    const rootInt = Math.round(rootVal);
    const isSmallPositiveIntRoot =
      Math.abs(rootVal - rootInt) < 1e-4 && rootInt >= 2 && rootInt <= 5;

    // Recorrer de atrás hacia adelante: a = r^b -> r^(b-1) -> ... -> r^1 = r
    for (let i = hops.length - 1; i >= 2; i -= 1) {
      const vHigh = hops[i];
      const vLow = hops[i - 1];

      if (isSmallPositiveIntRoot && vLow > 0) {
        // Reverso exacto de buildPowFlips: plegar (r - 1) copias desde afuera hacia adentro
        for (let copy = rootInt - 1; copy >= 1; copy -= 1) {
          const anchor = vLow * copy;
          flips.push({
            startTip: anchor + vLow,
            pivot: anchor,
            endTip: anchor - vLow,
            afterVal: anchor,
            label: copy === 1 ? `÷${rootInt}` : '',
          });
        }
      } else {
        // Caso general (raíces irracionales como √5, r > 5 o raíces impares negativas)
        flips.push({
          startTip: vHigh,
          pivot: vLow,
          endTip: 0,
          afterVal: vLow,
          label: `÷${formatNumber(rootVal)}`,
        });
      }
    }

    return flips;
  }

  /**
   * RAÍZ (ᵇ√a): devuelve los mapeos rotacionales de la potenciación en sentido inverso
   * (plegando 180° hacia atrás sobre cada ancla desde a hasta el factor base r)
   * y deposita [0, r] sobre la recta numérica.
   */
  private drawRootChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    ev: AdvancedArithmeticResult,
  ): void {
    const result = ev.result ?? 0;
    const t = this.stageProgress;
    const foldPhaseEnd = 0.78;
    const foldT = clamp(t / foldPhaseEnd, 0, 1);
    const dropT = easeOutCubic(clamp((t - foldPhaseEnd) / (1 - foldPhaseEnd), 0, 1));

    const x0 = this.xOf(0, metrics);
    const xA = this.xOf(this.displayA, metrics);
    this.drawUnitAnchor(ctx, metrics, theme);

    // Referencia punteada del radicando original [0, a] en hoverY para ver cuánto se replegó
    ctx.save();
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x0, metrics.hoverY);
    ctx.lineTo(xA, metrics.hoverY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const flips = this.buildRootReverseFlips(ev);
    const rodY = metrics.hoverY + (metrics.axisY - metrics.hoverY) * dropT;

    if (flips.length > 0) {
      const totalFlips = flips.length;
      const exactStep = foldT * totalFlips;
      const completed = Math.min(totalFlips, Math.floor(exactStep));
      const localT = easeOutCubic(exactStep - completed);

      // Base restante consolidada: mientras un brazo se pliega, ya queda visible su parte interior
      const remainingVal =
        completed < totalFlips ? flips[completed].afterVal : result;
      const xRemaining = this.xOf(remainingVal, metrics);

      this.drawRigidRod(ctx, x0, xRemaining, rodY, theme, 6.5);

      // Juntas aún por devolver (cuando todavía quedan pliegues pendientes)
      if (completed < totalFlips) {
        ctx.save();
        ctx.strokeStyle = theme.bg;
        ctx.lineWidth = 1.6;
        for (let i = completed + 1; i < totalFlips; i += 1) {
          const px = this.xOf(flips[i].pivot, metrics);
          if (Math.abs(px - x0) > 3 && Math.abs(px - xRemaining) > 3) {
            ctx.beginPath();
            ctx.moveTo(px, rodY - 4);
            ctx.lineTo(px, rodY + 4);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Memoria visual sutil de los pliegues ya devueltos
      for (let i = 0; i < completed; i += 1) {
        const f = flips[i];
        const sx = this.xOf(f.startTip, metrics);
        const px = this.xOf(f.pivot, metrics);
        const ex = this.xOf(f.endTip, metrics);
        const rx = Math.max(Math.abs(sx - px), Math.abs(ex - px));
        const ry = clamp(rx * 0.42, 12, Math.max(18, metrics.hoverY - 22));
        if (rx > 5) {
          ctx.save();
          ctx.globalAlpha = 0.24 * (1 - dropT * 0.4);
          ctx.strokeStyle = theme.output;
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.ellipse(px, metrics.hoverY, rx, ry, 0, Math.PI, 0, false);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Pliegue inverso activo: el brazo exterior gira 180° hacia atrás (0 -> π) sobre su ancla
      if (completed < totalFlips) {
        const active = flips[completed];
        const xStart = this.xOf(active.startTip, metrics);
        const xPivot = this.xOf(active.pivot, metrics);
        const xEnd = this.xOf(active.endTip, metrics);

        const startVec = xStart - xPivot;
        const endVec = xEnd - xPivot;
        const lenStart = Math.abs(startVec);
        const lenEnd = Math.abs(endVec);
        const curLen = lenStart + (lenEnd - lenStart) * localT;
        const dir = startVec >= 0 ? 1 : -1;

        // Rotación inversa: θ va de 0 (extendido afuera) hacia π (plegado de vuelta)
        const theta = Math.PI * localT;
        const ry = clamp(Math.max(lenStart, lenEnd) * 0.45, 16, Math.max(22, metrics.hoverY - 18));

        const tipX = xPivot + dir * curLen * Math.cos(theta);
        const tipY = metrics.hoverY - ry * Math.sin(theta);

        // Trayectoria rotacional punteada de retorno
        if (Math.max(lenStart, lenEnd) > 6) {
          ctx.save();
          ctx.globalAlpha = 0.55;
          ctx.strokeStyle = theme.output;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3.5, 3]);
          ctx.beginPath();
          ctx.ellipse(
            xPivot,
            metrics.hoverY,
            Math.max(lenStart, lenEnd),
            ry,
            0,
            Math.PI,
            0,
            false,
          );
          ctx.stroke();
          ctx.restore();
        }

        // Brazo rígido plegándose de vuelta hacia su ancla
        ctx.save();
        ctx.strokeStyle = theme.output;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xPivot, metrics.hoverY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = theme.output;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4.5, 0, TWO_PI);
        ctx.fill();

        // Ancla de rotación destacada
        ctx.fillStyle = theme.bg;
        ctx.beginPath();
        ctx.arc(xPivot, metrics.hoverY, 5.2, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = theme.output;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (active.label) {
          ctx.font = `600 10px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = theme.output;
          ctx.fillText(active.label, xPivot, metrics.hoverY - ry - 6);
        }
        ctx.restore();
      }

      if (t > foldPhaseEnd - 0.04) {
        this.drawDropArrow(ctx, this.xOf(result, metrics), metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
      }
    } else {
      // Índice fraccionario o b = 1: transición directa hacia el factor base
      const eased = easeOutCubic(foldT);
      const currentVal = this.displayA + (result - this.displayA) * eased;
      const xCurr = this.xOf(currentVal, metrics);

      this.drawHopArc(
        ctx,
        xA,
        xCurr,
        metrics.hoverY,
        theme,
        `√`,
        0.7,
      );

      if (t > foldPhaseEnd - 0.04) {
        this.drawDropArrow(ctx, xCurr, metrics.hoverY, metrics.axisY, theme, 0.45 * dropT);
      }

      this.drawRigidRod(ctx, x0, xCurr, rodY, theme, 6.5);
    }

    if (dropT > 0.15) {
      this.drawResultMarker(ctx, this.xOf(result, metrics), metrics.axisY, result, theme, metrics.compact, dropT);
    }
  }

  /**
   * Construye la secuencia de giros rotacionales por rondas desde 1 hasta la meta a
   * para visualizar log_b(a) como el conteo de rondas de reincorporación de factor b.
   */
  private buildLogFlips(ev: AdvancedArithmeticResult): Array<{
    from: number;
    pivot: number;
    to: number;
    countBefore: number;
    countAfter: number;
    roundBadge: string;
  }> {
    const hops = ev.hopPoints;
    const result = ev.result;
    if (hops.length < 2 || result === null || Math.abs(result) < EPS) return [];

    const flips: Array<{
      from: number;
      pivot: number;
      to: number;
      countBefore: number;
      countAfter: number;
      roundBadge: string;
    }> = [];

    const baseInt = Math.round(this.b);
    const isSmallPositiveIntBase =
      Math.abs(this.b - baseInt) < 1e-4 && baseInt >= 2 && baseInt <= 5 && result > 0;
    const sign = result >= 0 ? 1 : -1;
    let countAcc = 0;

    for (let i = 0; i < hops.length - 1; i += 1) {
      const vStart = hops[i];
      const vEnd = hops[i + 1];
      const isLast = i === hops.length - 2;
      const expectedStep = sign;
      const remaining = result - countAcc;
      const isFullRound = !isLast || Math.abs(remaining - expectedStep) < 1e-3;
      const nextCount = isFullRound ? countAcc + expectedStep : result;

      if (isSmallPositiveIntBase && isFullRound && vStart > 0) {
        const copies = baseInt - 1;
        for (let copy = 1; copy <= copies; copy += 1) {
          const anchor = vStart * copy;
          const fracBefore = (copy - 1) / copies;
          const fracAfter = copy / copies;
          flips.push({
            from: anchor - vStart,
            pivot: anchor,
            to: anchor + vStart,
            countBefore: countAcc + (nextCount - countAcc) * fracBefore,
            countAfter: countAcc + (nextCount - countAcc) * fracAfter,
            roundBadge: copy === copies ? `#${i + 1}` : '',
          });
        }
      } else {
        const badge = isFullRound
          ? sign > 0
            ? `#${i + 1}`
            : `#-${i + 1}`
          : `#${formatNumber(result)}`;
        flips.push({
          from: 0,
          pivot: vStart,
          to: vEnd,
          countBefore: countAcc,
          countAfter: nextCount,
          roundBadge: badge,
        });
      }

      countAcc = nextCount;
    }

    return flips;
  }

  /**
   * LOGARITMO (log_b(a)): ejecuta las mismas rondas rotacionales desde 1 hasta alcanzar
   * la meta a, acumulando +1 por ronda en una barra contadora que desciende a [0, log_b(a)].
   */
  private drawLogChoreography(
    ctx: CanvasRenderingContext2D,
    metrics: AxisMetrics,
    theme: CanvasTheme,
    ev: AdvancedArithmeticResult,
  ): void {
    const result = ev.result ?? 0;
    const t = this.stageProgress;
    const countPhaseEnd = 0.78;
    const countT = clamp(t / countPhaseEnd, 0, 1);
    const dropT = easeOutCubic(clamp((t - countPhaseEnd) / (1 - countPhaseEnd), 0, 1));

    const x0 = this.xOf(0, metrics);
    const xA = this.xOf(this.displayA, metrics);
    this.drawUnitAnchor(ctx, metrics, theme);

    // Guía vertical sutil en la meta a (hasta donde deben llegar las rondas)
    ctx.save();
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(xA, metrics.axisY - 8);
    ctx.lineTo(xA, metrics.hoverY - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const flips = this.buildLogFlips(ev);
    const counterHoverY = (metrics.hoverY + metrics.axisY) / 2;
    const counterY = counterHoverY + (metrics.axisY - counterHoverY) * dropT;
    let currentCount = result * easeOutCubic(countT);

    if (flips.length > 0) {
      const totalFlips = flips.length;
      const exactStep = countT * totalFlips;
      const completed = Math.min(totalFlips, Math.floor(exactStep));
      const localT = easeOutCubic(exactStep - completed);

      // Barra de exploración superior (muestra el avance rotacional hacia la meta a)
      const exploredVal = completed > 0 ? flips[completed - 1].to : 1;
      const xExplored = this.xOf(exploredVal, metrics);

      ctx.save();
      ctx.globalAlpha = 0.42 * (1 - dropT * 0.35);
      this.drawRigidRod(ctx, x0, xExplored, metrics.hoverY, theme, 4.5);
      ctx.restore();

      // Memoria visual de los giros completados y etiquetas de ronda (#1, #2, #3...)
      for (let i = 0; i < completed; i += 1) {
        const f = flips[i];
        const fx = this.xOf(f.from, metrics);
        const px = this.xOf(f.pivot, metrics);
        const tx = this.xOf(f.to, metrics);
        const rx = Math.max(Math.abs(px - fx), Math.abs(tx - px));
        const ry = clamp(rx * 0.42, 12, Math.max(18, metrics.hoverY - 22));
        if (rx > 5) {
          ctx.save();
          ctx.globalAlpha = 0.28 * (1 - dropT * 0.35);
          ctx.strokeStyle = theme.output;
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.ellipse(px, metrics.hoverY, rx, ry, 0, Math.PI, 0, false);
          ctx.stroke();
          ctx.restore();
        }
        if (f.roundBadge && rx > 8) {
          ctx.save();
          ctx.globalAlpha = 0.72 * (1 - dropT * 0.3);
          ctx.font = `600 9.5px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = theme.output;
          ctx.fillText(f.roundBadge, tx, metrics.hoverY - 8);
          ctx.restore();
        }
      }

      // Giro rotacional activo avanzando hacia la meta a
      if (completed < totalFlips) {
        const active = flips[completed];
        currentCount =
          active.countBefore + (active.countAfter - active.countBefore) * localT;

        const xFrom = this.xOf(active.from, metrics);
        const xPivot = this.xOf(active.pivot, metrics);
        const xTo = this.xOf(active.to, metrics);

        const startVec = xFrom - xPivot;
        const endVec = xTo - xPivot;
        const lenStart = Math.abs(startVec);
        const lenEnd = Math.abs(endVec);
        const curLen = lenStart + (lenEnd - lenStart) * localT;
        const dir = endVec >= 0 ? 1 : -1;

        const theta = Math.PI * (1 - localT);
        const ry = clamp(Math.max(lenStart, lenEnd) * 0.45, 16, Math.max(22, metrics.hoverY - 18));

        const tipX = xPivot + dir * curLen * Math.cos(theta);
        const tipY = metrics.hoverY - ry * Math.sin(theta);

        if (Math.max(lenStart, lenEnd) > 6) {
          ctx.save();
          ctx.globalAlpha = 0.5;
          ctx.strokeStyle = theme.output;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3.5, 3]);
          ctx.beginPath();
          ctx.ellipse(
            xPivot,
            metrics.hoverY,
            Math.max(lenStart, lenEnd),
            ry,
            0,
            Math.PI,
            0,
            false,
          );
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = 0.75;
        ctx.strokeStyle = theme.output;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xPivot, metrics.hoverY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.fillStyle = theme.output;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4, 0, TWO_PI);
        ctx.fill();

        ctx.fillStyle = theme.bg;
        ctx.beginPath();
        ctx.arc(xPivot, metrics.hoverY, 4.8, 0, TWO_PI);
        ctx.fill();
        ctx.strokeStyle = theme.output;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      } else {
        currentCount = result;
      }
    }

    // Barra contadora en Carmesí sólido: acumula +1 por cada ronda y baja a la recta en [0, log_b(a)]
    const xCount = this.xOf(currentCount, metrics);

    if (t > countPhaseEnd - 0.04) {
      this.drawDropArrow(ctx, xCount, counterHoverY, metrics.axisY, theme, 0.5 * dropT);
    }

    this.drawRigidRod(ctx, x0, xCount, counterY, theme, 6.5);

    // Marcas unitarias en la barra contadora (1, 2, 3...) cuando |resultado| <= 10
    const absRes = Math.floor(Math.abs(currentCount) + 1e-6);
    if (absRes >= 2 && absRes <= 10) {
      const stepSign = currentCount >= 0 ? 1 : -1;
      ctx.save();
      ctx.strokeStyle = theme.bg;
      ctx.lineWidth = 1.6;
      for (let u = 1; u < absRes; u += 1) {
        const ux = this.xOf(stepSign * u, metrics);
        if (Math.abs(ux - x0) > 2 && Math.abs(ux - xCount) > 2) {
          ctx.beginPath();
          ctx.moveTo(ux, counterY - 4);
          ctx.lineTo(ux, counterY + 4);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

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
