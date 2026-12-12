import { Animator, easeOutCubic } from '@/engine/Animator';
import {
  CanvasSurface,
  type CanvasPoint,
  type CanvasRenderContext,
} from '@/engine/CanvasSurface';
import type { CanvasTheme } from '@/engine/themeTokens';
import {
  VerticalSelectorBand,
  type SelectorBandRect,
} from '@/engine/VerticalSelectorBand';
import {
  DEFAULT_FLOW_THRESHOLD,
  LOGIC_OPERATORS,
  binarizeFlow,
  clampFlow,
  evaluateLogicOperator,
  formatLogicExpression,
  getLogicOperator,
  type Bit,
  type LogicOperatorDef,
  type LogicOperatorId,
} from '@/math/logic';

export interface BitLogicSnapshot {
  a: Bit;
  b: Bit;
  flowA: number;
  flowB: number;
  threshold: number;
  operator: LogicOperatorDef;
  output: Bit;
  bLocked: boolean;
  expression: string;
}

export interface BitLogicLabOptions {
  canvas: HTMLCanvasElement;
  initialFlowA?: number;
  initialFlowB?: number;
  threshold?: number;
  initialOperator?: LogicOperatorId;
  onStateChange?: (snapshot: BitLogicSnapshot) => void;
}

interface PipeGeometry extends SelectorBandRect {
  cx: number;
  innerTop: number;
  innerBottom: number;
  innerH: number;
  threshY: number;
}

interface AlarmGeometry extends SelectorBandRect {
  cx: number;
  cy: number;
}

interface SceneLayout {
  pipeA: PipeGeometry;
  selector: SelectorBandRect;
  pipeB: PipeGeometry;
  eqX: number;
  eqY: number;
  eqBarW: number;
  alarm: AlarmGeometry;
  compact: boolean;
  ultraCompact: boolean;
}

type HoverZone = 'none' | 'pipeA' | 'pipeB' | 'selector';

const TWO_PI = Math.PI * 2;
const PRESET_LOW_FLOW = 0.28;
const PRESET_HIGH_FLOW = 0.82;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function isPointInRect(pt: CanvasPoint, rect: SelectorBandRect, pad = 0): boolean {
  return (
    pt.x >= rect.x - pad &&
    pt.x <= rect.x + rect.w + pad &&
    pt.y >= rect.y - pad &&
    pt.y <= rect.y + rect.h + pad
  );
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export class BitLogicLab {
  private readonly surface: CanvasSurface;
  private readonly selector: VerticalSelectorBand<LogicOperatorId>;
  private readonly animA = new Animator();
  private readonly animB = new Animator();
  private readonly onStateChange?: (snapshot: BitLogicSnapshot) => void;

  private readonly threshold: number;
  private flowA: number;
  private flowB: number;
  private lastEmittedKey = '';

  private layout: SceneLayout | null = null;
  private hoverZone: HoverZone = 'none';

  private activePointerId: number | null = null;
  private dragTarget: HoverZone = 'none';
  private dragStartPoint: CanvasPoint = { x: 0, y: 0 };
  private pointerMoved = false;

  constructor(options: BitLogicLabOptions) {
    this.threshold = clampFlow(options.threshold ?? DEFAULT_FLOW_THRESHOLD);
    this.flowA = clampFlow(options.initialFlowA ?? PRESET_HIGH_FLOW);
    this.flowB = clampFlow(options.initialFlowB ?? PRESET_LOW_FLOW);
    this.onStateChange = options.onStateChange;

    this.surface = new CanvasSurface({
      canvas: options.canvas,
      onRender: (frame) => this.render(frame),
    });

    this.selector = new VerticalSelectorBand<LogicOperatorId>({
      items: LOGIC_OPERATORS,
      initialId: options.initialOperator ?? 'AND',
      onRequestRender: () => this.surface.requestRender(),
      onChange: () => this.emitState(),
    });

    const canvas = this.surface.canvas;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('keydown', this.handleKeyDown);

    this.emitState(true);
    this.surface.renderNow();
  }

  getSnapshot(): BitLogicSnapshot {
    const a = binarizeFlow(this.flowA, this.threshold);
    const b = binarizeFlow(this.flowB, this.threshold);
    const operator = getLogicOperator(this.selector.getActiveItem().id);
    const output = evaluateLogicOperator(operator.id, a, b);

    return {
      a,
      b,
      flowA: this.flowA,
      flowB: this.flowB,
      threshold: this.threshold,
      operator,
      output,
      bLocked: operator.arity === 1,
      expression: formatLogicExpression(operator.id, a, b),
    };
  }

  setFlowA(level: number): void {
    const next = clampFlow(level);
    if (Math.abs(next - this.flowA) < 1e-4) return;
    this.flowA = next;
    this.emitState();
    this.surface.requestRender();
  }

  setFlowB(level: number): void {
    const next = clampFlow(level);
    if (Math.abs(next - this.flowB) < 1e-4) return;
    this.flowB = next;
    this.emitState();
    this.surface.requestRender();
  }

  togglePipe(which: 'A' | 'B'): void {
    const isA = which === 'A';
    const currentFlow = isA ? this.flowA : this.flowB;
    const isAbove = binarizeFlow(currentFlow, this.threshold) === 1;
    const target = isAbove ? PRESET_LOW_FLOW : PRESET_HIGH_FLOW;
    const animator = isA ? this.animA : this.animB;

    animator.animate({
      from: currentFlow,
      to: target,
      durationMs: 190,
      ease: easeOutCubic,
      onUpdate: (value) => {
        if (isA) {
          this.setFlowA(value);
        } else {
          this.setFlowB(value);
        }
      },
    });
  }

  setOperator(opId: LogicOperatorId): void {
    this.selector.selectById(opId, true);
  }

  stepOperator(deltaSlots: number): void {
    this.selector.step(deltaSlots);
  }

  destroy(): void {
    this.animA.cancel();
    this.animB.cancel();
    this.selector.destroy();

    const canvas = this.surface.canvas;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointercancel', this.handlePointerUp);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('keydown', this.handleKeyDown);
    this.surface.destroy();
  }

  private emitState(force = false): void {
    const snapshot = this.getSnapshot();
    const pctA = Math.round(snapshot.flowA * 100);
    const pctB = Math.round(snapshot.flowB * 100);
    const key = `${pctA}:${pctB}:${snapshot.a}:${snapshot.b}:${snapshot.operator.id}`;
    if (!force && key === this.lastEmittedKey) return;
    this.lastEmittedKey = key;
    this.onStateChange?.(snapshot);
  }

  private computeLayout(width: number, height: number): SceneLayout {
    const compact = width < 520;
    const ultraCompact = width < 400;
    const padX = clamp(width * 0.04, 10, 30);
    const usableW = Math.max(240, width - padX * 2);

    let pipeW = clamp(usableW * 0.135, 44, 78);
    let selectorW = clamp(usableW * 0.168, 58, 96);
    let eqW = clamp(usableW * 0.068, 20, 38);
    let alarmW = clamp(usableW * 0.165, 58, 98);

    const minGap = compact ? 10 : 18;
    const rawTotal = pipeW * 2 + selectorW + eqW + alarmW;
    if (rawTotal + minGap * 4 > usableW) {
      const scale = Math.max(0.56, (usableW - minGap * 4) / rawTotal);
      pipeW *= scale;
      selectorW *= scale;
      eqW *= scale;
      alarmW *= scale;
    }

    const totalElements = pipeW * 2 + selectorW + eqW + alarmW;
    const gap = clamp((usableW - totalElements) / 4, minGap, 44);
    const groupW = totalElements + gap * 4;
    const startX = (width - groupW) / 2;

    const maxPipeH = Math.max(112, height - 72);
    const pipeH = clamp(Math.min(pipeW * 2.2, height * 0.65), 112, Math.min(176, maxPipeH));
    const selectorH = clamp(pipeH * 0.88, 102, Math.min(150, height - 68));
    const alarmH = clamp(pipeH * 0.72, 86, 128);
    const cy = height * 0.5;

    const makePipe = (x: number): PipeGeometry => {
      const y = cy - pipeH / 2;
      const flangeH = 7;
      const innerTop = y + flangeH;
      const innerBottom = y + pipeH - flangeH;
      const innerH = innerBottom - innerTop;
      const threshY = innerBottom - this.threshold * innerH;
      return {
        x,
        y,
        w: pipeW,
        h: pipeH,
        cx: x + pipeW / 2,
        innerTop,
        innerBottom,
        innerH,
        threshY,
      };
    };

    const pipeAX = startX;
    const selectorX = pipeAX + pipeW + gap;
    const pipeBX = selectorX + selectorW + gap;
    const eqLeft = pipeBX + pipeW + gap;
    const alarmX = eqLeft + eqW + gap;

    return {
      pipeA: makePipe(pipeAX),
      selector: {
        x: selectorX,
        y: cy - selectorH / 2,
        w: selectorW,
        h: selectorH,
      },
      pipeB: makePipe(pipeBX),
      eqX: eqLeft + eqW / 2,
      eqY: cy,
      eqBarW: clamp(eqW * 0.56, 14, 24),
      alarm: {
        x: alarmX,
        y: cy - alarmH / 2,
        w: alarmW,
        h: alarmH,
        cx: alarmX + alarmW / 2,
        cy,
      },
      compact,
      ultraCompact,
    };
  }

  private hitTest(pt: CanvasPoint): HoverZone {
    if (!this.layout) return 'none';
    const bLocked = getLogicOperator(this.selector.getActiveItem().id).arity === 1;

    if (this.selector.containsPoint(pt, 6)) return 'selector';
    if (isPointInRect(pt, this.layout.pipeA, 6)) return 'pipeA';
    if (!bLocked && isPointInRect(pt, this.layout.pipeB, 6)) return 'pipeB';
    return 'none';
  }

  private updateCursor(zone: HoverZone): void {
    const canvas = this.surface.canvas;
    if (this.selector.isDragging() || this.dragTarget === 'pipeA' || this.dragTarget === 'pipeB') {
      canvas.style.cursor = 'grabbing';
      return;
    }
    if (zone === 'selector' || zone === 'pipeA' || zone === 'pipeB') {
      canvas.style.cursor = 'ns-resize';
    } else {
      canvas.style.cursor = 'default';
    }
  }

  private flowFromPipePoint(pipe: PipeGeometry, pt: CanvasPoint): number {
    return clampFlow((pipe.innerBottom - pt.y) / pipe.innerH);
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    const pt = this.surface.toLocalPoint(event);
    const zone = this.hitTest(pt);
    if (zone === 'none') return;

    this.surface.canvas.focus({ preventScroll: true });
    this.activePointerId = event.pointerId;
    this.dragTarget = zone;
    this.dragStartPoint = pt;
    this.pointerMoved = false;

    if (zone === 'selector' && this.selector.handlePointerDown(pt)) {
      event.preventDefault();
    } else if (zone === 'pipeA') {
      this.animA.cancel();
      event.preventDefault();
    } else if (zone === 'pipeB') {
      this.animB.cancel();
      event.preventDefault();
    }

    try {
      this.surface.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Ignorar si el navegador no soporta captura para este evento sintético.
    }

    this.hoverZone = zone;
    this.selector.setHovered(zone === 'selector');
    this.updateCursor(zone);
    this.surface.requestRender();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const pt = this.surface.toLocalPoint(event);

    if (this.activePointerId === event.pointerId && this.dragTarget !== 'none') {
      const dist = Math.hypot(pt.x - this.dragStartPoint.x, pt.y - this.dragStartPoint.y);
      if (dist > 5) {
        this.pointerMoved = true;
      }

      if (this.dragTarget === 'selector') {
        this.selector.handlePointerMove(pt);
      } else if (this.dragTarget === 'pipeA' && this.layout && this.pointerMoved) {
        this.setFlowA(this.flowFromPipePoint(this.layout.pipeA, pt));
      } else if (this.dragTarget === 'pipeB' && this.layout && this.pointerMoved) {
        this.setFlowB(this.flowFromPipePoint(this.layout.pipeB, pt));
      }
      return;
    }

    const nextHover = this.hitTest(pt);
    if (nextHover !== this.hoverZone) {
      this.hoverZone = nextHover;
      this.selector.setHovered(nextHover === 'selector');
      this.updateCursor(nextHover);
      this.surface.requestRender();
    }
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (this.activePointerId !== event.pointerId) return;

    const pt = this.surface.toLocalPoint(event);
    const target = this.dragTarget;
    const moved = this.pointerMoved;

    this.activePointerId = null;
    this.dragTarget = 'none';

    try {
      if (this.surface.canvas.hasPointerCapture(event.pointerId)) {
        this.surface.canvas.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Sin efecto si ya fue liberada.
    }

    if (this.layout) {
      const bLocked = getLogicOperator(this.selector.getActiveItem().id).arity === 1;
      if (target === 'pipeA' && !moved) {
        this.togglePipe('A');
      } else if (target === 'pipeB' && !moved && !bLocked) {
        this.togglePipe('B');
      } else if (target === 'selector') {
        this.selector.handlePointerUp(pt);
      }
    }

    this.hoverZone = this.hitTest(pt);
    this.selector.setHovered(this.hoverZone === 'selector');
    this.updateCursor(this.hoverZone);
    this.surface.requestRender();
  };

  private readonly handlePointerLeave = (): void => {
    if (this.activePointerId !== null) return;
    if (this.hoverZone !== 'none') {
      this.hoverZone = 'none';
      this.selector.setHovered(false);
      this.updateCursor('none');
      this.surface.requestRender();
    }
  };

  private readonly handleWheel = (event: WheelEvent): void => {
    const pt = this.surface.toLocalPoint(event);

    if (this.selector.handleWheel(pt, event.deltaY)) {
      event.preventDefault();
      return;
    }

    if (!this.layout) return;
    const delta = event.deltaY < 0 ? 0.06 : -0.06;

    if (isPointInRect(pt, this.layout.pipeA, 6)) {
      event.preventDefault();
      this.animA.cancel();
      this.setFlowA(this.flowA + delta);
      return;
    }

    const bLocked = getLogicOperator(this.selector.getActiveItem().id).arity === 1;
    if (!bLocked && isPointInRect(pt, this.layout.pipeB, 6)) {
      event.preventDefault();
      this.animB.cancel();
      this.setFlowB(this.flowB + delta);
    }
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const key = event.key;
    if (key === 'ArrowUp' || key === 'ArrowLeft') {
      event.preventDefault();
      this.stepOperator(-1);
    } else if (key === 'ArrowDown' || key === 'ArrowRight') {
      event.preventDefault();
      this.stepOperator(1);
    } else if (key === 'a' || key === 'A' || key === '1') {
      event.preventDefault();
      this.togglePipe('A');
    } else if (key === 'b' || key === 'B' || key === '2') {
      if (getLogicOperator(this.selector.getActiveItem().id).arity === 2) {
        event.preventDefault();
        this.togglePipe('B');
      }
    }
  };

  private render(frame: CanvasRenderContext): void {
    const { ctx, width, height, theme } = frame;
    const layout = this.computeLayout(width, height);
    this.layout = layout;

    const snapshot = this.getSnapshot();

    ctx.clearRect(0, 0, width, height);

    this.drawFlowGuides(ctx, layout, theme, snapshot.bLocked);

    this.drawPipe(ctx, layout.pipeA, theme, {
      flow: snapshot.flowA,
      bit: snapshot.a,
      topLabel: layout.compact ? 'TUB. A' : 'TUBERÍA A',
      hovered: this.hoverZone === 'pipeA' || this.dragTarget === 'pipeA',
      locked: false,
      compact: layout.compact,
      showThresholdLabel: !layout.ultraCompact,
    });

    this.selector.render(ctx, layout.selector, theme, {
      topLabel: 'OPERADOR',
      compact: layout.compact,
    });

    this.drawPipe(ctx, layout.pipeB, theme, {
      flow: snapshot.flowB,
      bit: snapshot.b,
      topLabel: layout.compact ? 'TUB. B' : 'TUBERÍA B',
      hovered: !snapshot.bLocked && (this.hoverZone === 'pipeB' || this.dragTarget === 'pipeB'),
      locked: snapshot.bLocked,
      compact: layout.compact,
      showThresholdLabel: !layout.ultraCompact,
    });

    this.drawEqualsSign(ctx, layout, theme);

    this.drawAlarm(ctx, layout.alarm, theme, {
      active: snapshot.output === 1,
      compact: layout.compact,
    });
  }

  private drawFlowGuides(
    ctx: CanvasRenderingContext2D,
    layout: SceneLayout,
    theme: CanvasTheme,
    bLocked: boolean,
  ): void {
    const y = layout.selector.y + layout.selector.h / 2;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = theme.axis;

    // Tubería A -> Banda selectora
    ctx.beginPath();
    ctx.moveTo(layout.pipeA.x + layout.pipeA.w + 8, y);
    ctx.lineTo(layout.selector.x - 6, y);
    ctx.stroke();

    // Banda selectora -> Tubería B
    ctx.save();
    if (bLocked) {
      ctx.setLineDash([3, 4]);
      ctx.globalAlpha = 0.45;
    }
    ctx.beginPath();
    ctx.moveTo(layout.selector.x + layout.selector.w + 6, y);
    ctx.lineTo(layout.pipeB.x - 8, y);
    ctx.stroke();
    ctx.restore();

    // Tubería B -> =
    ctx.save();
    if (bLocked) {
      ctx.setLineDash([3, 4]);
      ctx.globalAlpha = 0.45;
    }
    ctx.beginPath();
    ctx.moveTo(layout.pipeB.x + layout.pipeB.w + 8, y);
    ctx.lineTo(layout.eqX - layout.eqBarW * 0.85, y);
    ctx.stroke();
    ctx.restore();

    // = -> Alarma
    ctx.beginPath();
    ctx.moveTo(layout.eqX + layout.eqBarW * 0.85, y);
    ctx.lineTo(layout.alarm.x + 2, y);
    ctx.stroke();

    ctx.restore();
  }

  private drawPipe(
    ctx: CanvasRenderingContext2D,
    pipe: PipeGeometry,
    theme: CanvasTheme,
    opts: {
      flow: number;
      bit: Bit;
      topLabel: string;
      hovered: boolean;
      locked: boolean;
      compact: boolean;
      showThresholdLabel: boolean;
    },
  ): void {
    const isDark = theme.mode === 'dark';
    const exceeded = !opts.locked && opts.bit === 1;
    const pct = Math.round(opts.flow * 100);
    const labelFontSize = opts.compact ? 9.5 : 10.5;

    // Etiqueta superior
    ctx.save();
    ctx.font = `600 ${labelFontSize}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = theme.tickText;
    if (opts.locked) ctx.globalAlpha = 0.55;
    ctx.fillText(opts.topLabel, pipe.cx, pipe.y - 10);
    ctx.restore();

    ctx.save();
    if (opts.locked) {
      ctx.globalAlpha = 0.32;
    }

    // Cavidad interna de la tubería
    const cavityX = pipe.x + 1;
    const cavityW = pipe.w - 2;
    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(24, 25, 28, 0.04)';
    ctx.fillRect(cavityX, pipe.innerTop, cavityW, pipe.innerH);

    // Columna de agua continua (recortada al interior de la tubería)
    const waterH = opts.flow * pipe.innerH;
    const waterY = pipe.innerBottom - waterH;

    if (waterH > 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cavityX, pipe.innerTop, cavityW, pipe.innerH);
      ctx.clip();

      const waterGrad = ctx.createLinearGradient(cavityX, waterY, cavityX + cavityW, waterY);
      if (exceeded) {
        if (isDark) {
          waterGrad.addColorStop(0.0, 'rgba(229, 227, 221, 0.72)');
          waterGrad.addColorStop(0.28, 'rgba(236, 234, 228, 0.90)');
          waterGrad.addColorStop(1.0, 'rgba(204, 202, 196, 0.78)');
        } else {
          waterGrad.addColorStop(0.0, 'rgba(35, 37, 42, 0.76)');
          waterGrad.addColorStop(0.28, 'rgba(48, 51, 58, 0.90)');
          waterGrad.addColorStop(1.0, 'rgba(26, 28, 32, 0.84)');
        }
      } else if (isDark) {
        waterGrad.addColorStop(0.0, 'rgba(148, 153, 164, 0.24)');
        waterGrad.addColorStop(0.3, 'rgba(168, 173, 184, 0.36)');
        waterGrad.addColorStop(1.0, 'rgba(130, 135, 146, 0.26)');
      } else {
        waterGrad.addColorStop(0.0, 'rgba(125, 130, 141, 0.22)');
        waterGrad.addColorStop(0.3, 'rgba(140, 146, 158, 0.34)');
        waterGrad.addColorStop(1.0, 'rgba(110, 115, 126, 0.26)');
      }

      ctx.fillStyle = waterGrad;
      ctx.fillRect(cavityX, waterY, cavityW, waterH + 1);

      // Menisco superior del agua
      ctx.strokeStyle = exceeded
        ? isDark
          ? '#FFFFFF'
          : 'rgba(255, 255, 255, 0.52)'
        : theme.secant;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cavityX, waterY + 0.8);
      ctx.lineTo(cavityX + cavityW, waterY + 0.8);
      ctx.stroke();

      ctx.restore();
    }

    // Marcas calibradas sutiles en el borde interior (25%, 50%, 75%)
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(24, 25, 28, 0.13)';
    ctx.lineWidth = 1;
    for (const frac of [0.25, 0.5, 0.75]) {
      const ty = pipe.innerBottom - frac * pipe.innerH;
      ctx.beginPath();
      ctx.moveTo(pipe.x + 1, ty);
      ctx.lineTo(pipe.x + 6, ty);
      ctx.stroke();
    }

    // Reflejo tubular vertical discreto
    ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.38)';
    ctx.fillRect(pipe.x + 6, pipe.innerTop + 2, 3, pipe.innerH - 4);

    // Paredes laterales de la tubería
    ctx.strokeStyle = opts.hovered ? theme.output : theme.axis;
    ctx.lineWidth = opts.hovered ? 1.5 : 1.1;
    ctx.beginPath();
    ctx.moveTo(pipe.x + 0.5, pipe.innerTop);
    ctx.lineTo(pipe.x + 0.5, pipe.innerBottom);
    ctx.moveTo(pipe.x + pipe.w - 0.5, pipe.innerTop);
    ctx.lineTo(pipe.x + pipe.w - 0.5, pipe.innerBottom);
    ctx.stroke();

    // Bridas superior e inferior de la tubería
    const flangePad = 4;
    const flangeH = 7;
    const flangeFill = isDark ? '#2B2F37' : '#23262C';
    const flangeEdge = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(24, 25, 28, 0.25)';

    for (const fy of [pipe.y, pipe.y + pipe.h - flangeH]) {
      traceRoundedRect(ctx, pipe.x - flangePad, fy, pipe.w + flangePad * 2, flangeH, 3);
      ctx.fillStyle = flangeFill;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = opts.hovered ? theme.output : flangeEdge;
      ctx.stroke();
    }

    // Línea de umbral discontinua (60%)
    ctx.save();
    ctx.strokeStyle = exceeded ? theme.output : theme.tickText;
    ctx.lineWidth = exceeded ? 1.75 : 1.25;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(pipe.x - 5, pipe.threshY);
    ctx.lineTo(pipe.x + pipe.w + 5, pipe.threshY);
    ctx.stroke();
    ctx.restore();

    // Indicador triangular lateral del umbral
    const tick = 4;
    ctx.fillStyle = exceeded ? theme.output : theme.tickText;
    ctx.beginPath();
    ctx.moveTo(pipe.x + pipe.w + 5, pipe.threshY);
    ctx.lineTo(pipe.x + pipe.w + 5 + tick, pipe.threshY - tick * 0.75);
    ctx.lineTo(pipe.x + pipe.w + 5 + tick, pipe.threshY + tick * 0.75);
    ctx.closePath();
    ctx.fill();

    // Píldora discreta de agarre sobre el menisco al hacer hover/arrastre
    if (opts.hovered && !opts.locked) {
      const handleW = Math.min(20, pipe.w * 0.36);
      const handleH = 3.5;
      const hy = clamp(waterY - handleH / 2, pipe.innerTop + 2, pipe.innerBottom - handleH - 2);
      traceRoundedRect(ctx, pipe.cx - handleW / 2, hy, handleW, handleH, 2);
      ctx.fillStyle = theme.output;
      ctx.fill();
    }

    ctx.restore();

    // Micro-etiqueta de porcentaje del umbral cuando hay espacio
    if (opts.showThresholdLabel && !opts.locked) {
      ctx.save();
      ctx.font = `500 8.5px "JetBrains Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = exceeded ? theme.output : theme.tickText;
      ctx.globalAlpha = exceeded ? 0.9 : 0.65;
      ctx.fillText(`${Math.round(this.threshold * 100)}%`, pipe.x + pipe.w + 4, pipe.threshY - 4);
      ctx.restore();
    }

    // Sello de bloqueo limpio en modo NOT
    if (opts.locked) {
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.30)' : 'rgba(24, 25, 28, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(pipe.x + 8, pipe.innerBottom - 8);
      ctx.lineTo(pipe.x + pipe.w - 8, pipe.innerTop + 8);
      ctx.stroke();

      const lockW = 14;
      const lockH = 11;
      const lx = pipe.cx - lockW / 2;
      const ly = pipe.y + pipe.h / 2 - lockH / 2 + 2;

      ctx.fillStyle = theme.bg;
      ctx.beginPath();
      ctx.arc(pipe.cx, pipe.y + pipe.h / 2, 13, 0, TWO_PI);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = theme.axis;
      ctx.stroke();

      ctx.strokeStyle = theme.tickText;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pipe.cx, ly, 4, Math.PI, 0);
      ctx.stroke();

      traceRoundedRect(ctx, lx, ly, lockW, lockH, 2.5);
      ctx.fillStyle = theme.tickText;
      ctx.fill();
      ctx.restore();
    }

    // Lectura inferior (nivel % -> bit)
    ctx.save();
    ctx.font = opts.locked
      ? `600 ${opts.compact ? 9 : 10}px "JetBrains Mono", monospace`
      : `600 ${opts.compact ? 10 : 11.5}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = opts.locked
      ? theme.tickText
      : exceeded
        ? theme.input
        : theme.tickText;

    const caption = opts.locked
      ? opts.compact
        ? 'BLOQ.'
        : 'BLOQUEADA'
      : `${pct}% → ${opts.bit}`;
    ctx.fillText(caption, pipe.cx, pipe.y + pipe.h + 10);
    ctx.restore();
  }

  private drawAlarm(
    ctx: CanvasRenderingContext2D,
    alarm: AlarmGeometry,
    theme: CanvasTheme,
    opts: {
      active: boolean;
      compact: boolean;
    },
  ): void {
    const isDark = theme.mode === 'dark';
    const labelFontSize = opts.compact ? 9.5 : 10.5;

    // Etiqueta superior
    ctx.save();
    ctx.font = `600 ${labelFontSize}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = opts.active ? theme.output : theme.tickText;
    ctx.fillText('ALARMA', alarm.cx, alarm.y - 10);
    ctx.restore();

    const baseW = clamp(alarm.w * 0.74, 42, 66);
    const baseH = clamp(alarm.h * 0.16, 12, 16);
    const baseY = alarm.y + alarm.h - baseH - 4;

    const domeW = baseW * 0.74;
    const domeR = domeW / 2;
    const domeSkirt = clamp(alarm.h * 0.25, 18, 28);
    const domeBaseY = baseY;
    const domeShoulderY = domeBaseY - domeSkirt;
    const domeCenterX = alarm.cx;

    // Trazado de la cúpula de la baliza
    const traceDome = (): void => {
      ctx.beginPath();
      ctx.moveTo(domeCenterX - domeR, domeBaseY);
      ctx.lineTo(domeCenterX - domeR, domeShoulderY);
      ctx.arc(domeCenterX, domeShoulderY, domeR, Math.PI, 0, false);
      ctx.lineTo(domeCenterX + domeR, domeBaseY);
      ctx.closePath();
    };

    ctx.save();

    if (opts.active) {
      // Ondas geométricas simétricas de alerta en Carmesí (sin glow neón)
      const waveCenterY = domeShoulderY - domeR * 0.12;
      const waves: ReadonlyArray<{ offset: number; width: number; alpha: number }> = [
        { offset: 9, width: 2.0, alpha: 0.85 },
        { offset: 16, width: 1.5, alpha: 0.36 },
      ];

      ctx.strokeStyle = theme.output;
      ctx.lineCap = 'round';
      for (const wave of waves) {
        const r = domeR + wave.offset;
        ctx.lineWidth = wave.width;
        ctx.globalAlpha = wave.alpha;

        // Arco derecho
        ctx.beginPath();
        ctx.arc(domeCenterX, waveCenterY, r, -0.78, 0.22);
        ctx.stroke();

        // Arco izquierdo
        ctx.beginPath();
        ctx.arc(domeCenterX, waveCenterY, r, Math.PI - 0.22, Math.PI + 0.78);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Cúpula plana en Carmesí (--output), sin brillo vítreo ni gradientes
      traceDome();
      ctx.fillStyle = theme.output;
      ctx.fill();
    } else {
      // Estado apagado (0): cúpula en trazo grafito mate sin relleno
      traceDome();
      ctx.strokeStyle = isDark ? 'rgba(229, 227, 221, 0.38)' : 'rgba(35, 37, 42, 0.36)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Filamento interno apagado muy discreto
      ctx.strokeStyle = theme.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(domeCenterX, domeBaseY);
      ctx.lineTo(domeCenterX, domeShoulderY + 4);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(domeCenterX, domeShoulderY - 1, Math.max(4, domeR * 0.26), 0, TWO_PI);
      ctx.stroke();
    }

    // Base / zócalo industrial de la baliza
    const lipH = 3.5;
    traceRoundedRect(ctx, domeCenterX - domeR - 3, baseY - lipH + 1, domeW + 6, lipH, 1.5);
    ctx.fillStyle = isDark ? '#323740' : '#2C3038';
    ctx.fill();

    traceRoundedRect(ctx, domeCenterX - baseW / 2, baseY, baseW, baseH, 4);
    ctx.fillStyle = isDark ? '#23272F' : '#1B1D22';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = opts.active
      ? theme.outputSoft
      : isDark
        ? 'rgba(255, 255, 255, 0.14)'
        : 'rgba(24, 25, 28, 0.24)';
    ctx.stroke();

    ctx.restore();

    // Etiqueta inferior
    ctx.save();
    ctx.font = `600 ${opts.compact ? 9.5 : 11}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = opts.active ? theme.output : theme.tickText;
    const label = opts.active
      ? opts.compact
        ? '1 · ON'
        : '1 · ENCENDIDA'
      : opts.compact
        ? '0 · OFF'
        : '0 · APAGADA';
    ctx.fillText(label, alarm.cx, alarm.y + alarm.h + 10);
    ctx.restore();
  }

  private drawEqualsSign(
    ctx: CanvasRenderingContext2D,
    layout: SceneLayout,
    theme: CanvasTheme,
  ): void {
    const barW = layout.eqBarW;
    const barH = 2.6;
    const offset = 4.5;

    ctx.save();
    ctx.fillStyle = theme.input;
    ctx.globalAlpha = 0.72;
    traceRoundedRect(ctx, layout.eqX - barW / 2, layout.eqY - offset - barH / 2, barW, barH, 1.5);
    ctx.fill();
    traceRoundedRect(ctx, layout.eqX - barW / 2, layout.eqY + offset - barH / 2, barW, barH, 1.5);
    ctx.fill();
    ctx.restore();
  }
}
