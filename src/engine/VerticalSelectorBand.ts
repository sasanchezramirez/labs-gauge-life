import { Animator, easeOutCubic } from './Animator';
import type { CanvasPoint } from './CanvasSurface';
import type { CanvasTheme } from './themeTokens';

export interface SelectorBandItem<T extends string = string> {
  readonly id: T;
  readonly label: string;
  readonly symbol?: string;
}

export interface SelectorBandRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface VerticalSelectorBandOptions<T extends string> {
  items: readonly SelectorBandItem<T>[];
  initialId?: T;
  onRequestRender: () => void;
  onChange?: (item: SelectorBandItem<T>, index: number) => void;
}

export interface VerticalSelectorRenderOptions {
  topLabel?: string;
  bottomHint?: string;
  compact?: boolean;
}

/** Paso angular visual por ranura (~48°) para revelar vecino anterior y siguiente en 3D. */
const SLOT_PITCH_RAD = 0.84;
const MAX_VISIBLE_RAD = 1.48;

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
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export class VerticalSelectorBand<T extends string = string> {
  private readonly items: readonly SelectorBandItem<T>[];
  private readonly animator = new Animator();
  private readonly onRequestRender: () => void;
  private readonly onChange?: (item: SelectorBandItem<T>, index: number) => void;

  private rect: SelectorBandRect | null = null;
  private bandPos = 0;
  private lastEmittedIndex = -1;

  private hovered = false;
  private dragging = false;
  private dragStartPoint: CanvasPoint = { x: 0, y: 0 };
  private dragStartPos = 0;
  private lastDragY = 0;
  private lastDragTime = 0;
  private velocitySlotsPerMs = 0;
  private pointerMoved = false;
  private lastWheelTickTime = 0;

  constructor(options: VerticalSelectorBandOptions<T>) {
    if (options.items.length === 0) {
      throw new Error('VerticalSelectorBand requiere al menos un elemento.');
    }

    this.items = options.items;
    this.onRequestRender = options.onRequestRender;
    this.onChange = options.onChange;

    const initialIndex = options.initialId
      ? Math.max(
          0,
          this.items.findIndex((item) => item.id === options.initialId),
        )
      : 0;

    this.bandPos = initialIndex;
    this.lastEmittedIndex = initialIndex;
  }

  getActiveIndex(): number {
    return this.normalizeIndex(Math.round(this.bandPos));
  }

  getActiveItem(): SelectorBandItem<T> {
    return this.items[this.getActiveIndex()];
  }

  setRect(rect: SelectorBandRect): void {
    this.rect = rect;
  }

  containsPoint(pt: CanvasPoint, pad = 6): boolean {
    if (!this.rect) return false;
    return (
      pt.x >= this.rect.x - pad &&
      pt.x <= this.rect.x + this.rect.w + pad &&
      pt.y >= this.rect.y - pad &&
      pt.y <= this.rect.y + this.rect.h + pad
    );
  }

  isDragging(): boolean {
    return this.dragging;
  }

  isHovered(): boolean {
    return this.hovered;
  }

  setHovered(hovered: boolean): void {
    if (this.hovered === hovered) return;
    this.hovered = hovered;
    this.onRequestRender();
  }

  selectById(id: T, animate = true): void {
    const targetIndex = this.items.findIndex((item) => item.id === id);
    if (targetIndex < 0) return;

    if (!animate) {
      this.animator.cancel();
      this.bandPos = targetIndex;
      this.emitIfChanged();
      this.onRequestRender();
      return;
    }

    const delta = this.shortestSlotDelta(targetIndex);
    this.animateTo(this.bandPos + delta, 220);
  }

  step(deltaSlots: number): void {
    const nearestSlot = Math.round(this.bandPos);
    this.animateTo(nearestSlot + deltaSlots, 190);
  }

  handlePointerDown(pt: CanvasPoint): boolean {
    if (!this.containsPoint(pt, 6)) return false;

    this.animator.cancel();
    this.dragging = true;
    this.dragStartPoint = pt;
    this.dragStartPos = this.bandPos;
    this.lastDragY = pt.y;
    this.lastDragTime = performance.now();
    this.velocitySlotsPerMs = 0;
    this.pointerMoved = false;
    this.onRequestRender();
    return true;
  }

  handlePointerMove(pt: CanvasPoint): void {
    if (!this.dragging || !this.rect) return;

    const dist = Math.hypot(pt.x - this.dragStartPoint.x, pt.y - this.dragStartPoint.y);
    if (dist > 5) {
      this.pointerMoved = true;
    }

    const now = performance.now();
    const dt = Math.max(1, now - this.lastDragTime);
    const dyStep = pt.y - this.lastDragY;
    const pixelsPerSlot = Math.max(30, this.rect.h * 0.3);
    const instantVel = -dyStep / pixelsPerSlot / dt;

    this.velocitySlotsPerMs = this.velocitySlotsPerMs * 0.55 + instantVel * 0.45;
    this.bandPos = this.dragStartPos - (pt.y - this.dragStartPoint.y) / pixelsPerSlot;
    this.lastDragY = pt.y;
    this.lastDragTime = now;

    this.emitIfChanged();
    this.onRequestRender();
  }

  handlePointerUp(pt: CanvasPoint): void {
    if (!this.dragging) return;

    const moved = this.pointerMoved;
    this.dragging = false;

    if (this.rect) {
      if (!moved) {
        const cy = this.rect.y + this.rect.h / 2;
        this.step(pt.y < cy - 4 ? -1 : 1);
      } else {
        const inertia = clamp(this.velocitySlotsPerMs * 115, -0.85, 0.85);
        const targetSlot = Math.round(this.bandPos + inertia);
        this.animateTo(targetSlot, 200);
      }
    }

    this.onRequestRender();
  }

  handleWheel(pt: CanvasPoint, deltaY: number): boolean {
    if (!this.containsPoint(pt, 6)) return false;

    const now = performance.now();
    if (now - this.lastWheelTickTime >= 85 && Math.abs(deltaY) >= 4) {
      this.lastWheelTickTime = now;
      this.step(deltaY > 0 ? 1 : -1);
    }
    return true;
  }

  render(
    ctx: CanvasRenderingContext2D,
    rect: SelectorBandRect,
    theme: CanvasTheme,
    options: VerticalSelectorRenderOptions = {},
  ): void {
    this.rect = rect;

    const compact = options.compact ?? false;
    const isDark = theme.mode === 'dark';
    const isActiveOutline = this.hovered || this.dragging;
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const radiusY = rect.h * 0.445;
    const bandH = clamp(rect.h * 0.29, 30, 40);
    const cornerRadius = Math.min(14, rect.w * 0.2);

    if (options.topLabel) {
      ctx.save();
      ctx.font = `600 ${compact ? 9.5 : 10.5}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = theme.tickText;
      ctx.fillText(options.topLabel, cx, rect.y - 10);
      ctx.restore();
    }

    ctx.save();
    traceRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, cornerRadius);

    const bandGrad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
    if (isDark) {
      bandGrad.addColorStop(0.0, '#14161B');
      bandGrad.addColorStop(0.22, '#1E2128');
      bandGrad.addColorStop(0.5, '#262A33');
      bandGrad.addColorStop(0.78, '#1E2128');
      bandGrad.addColorStop(1.0, '#14161B');
    } else {
      bandGrad.addColorStop(0.0, '#E4E2E6');
      bandGrad.addColorStop(0.22, '#F4F3EF');
      bandGrad.addColorStop(0.5, '#FFFFFF');
      bandGrad.addColorStop(0.78, '#F3F2EE');
      bandGrad.addColorStop(1.0, '#E2E0E5');
    }
    ctx.fillStyle = bandGrad;
    ctx.fill();

    ctx.save();
    traceRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, cornerRadius);
    ctx.clip();

    const sideGrad = ctx.createLinearGradient(rect.x, 0, rect.x + rect.w, 0);
    sideGrad.addColorStop(0, isDark ? 'rgba(0,0,0,0.22)' : 'rgba(24,25,28,0.06)');
    sideGrad.addColorStop(0.14, 'rgba(0,0,0,0)');
    sideGrad.addColorStop(0.86, 'rgba(0,0,0,0)');
    sideGrad.addColorStop(1, isDark ? 'rgba(0,0,0,0.22)' : 'rgba(24,25,28,0.06)');
    ctx.fillStyle = sideGrad;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    // Ventana central de selección (Carmesí)
    const bandTop = cy - bandH / 2;
    ctx.fillStyle = isDark ? 'rgba(236, 107, 130, 0.14)' : 'rgba(181, 41, 69, 0.08)';
    ctx.fillRect(rect.x, bandTop, rect.w, bandH);

    ctx.strokeStyle = theme.output;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rect.x, bandTop);
    ctx.lineTo(rect.x + rect.w, bandTop);
    ctx.moveTo(rect.x, bandTop + bandH);
    ctx.lineTo(rect.x + rect.w, bandTop + bandH);
    ctx.stroke();

    // Proyección quasi-3D de ranura activa y vecinas anterior/siguiente
    const centerSlot = Math.round(this.bandPos);
    const visible: Array<{
      item: SelectorBandItem<T>;
      offset: number;
      cos: number;
      sin: number;
    }> = [];

    for (let k = centerSlot - 2; k <= centerSlot + 2; k += 1) {
      const offset = k - this.bandPos;
      const angle = offset * SLOT_PITCH_RAD;
      if (Math.abs(angle) >= MAX_VISIBLE_RAD) continue;
      visible.push({
        item: this.items[this.normalizeIndex(k)],
        offset,
        cos: Math.cos(angle),
        sin: Math.sin(angle),
      });
    }

    visible.sort((a, b) => a.cos - b.cos);

    const baseFontSize = compact ? 11.5 : 13.5;

    for (const face of visible) {
      const py = cy + face.sin * radiusY;
      const closeness = Math.max(0, 1 - Math.abs(face.offset));
      const scaleY = 0.62 + 0.38 * face.cos;
      const scaleX = 0.86 + 0.14 * face.cos;
      const alpha = clamp(0.14 + 0.86 * Math.pow(face.cos, 1.85), 0, 1);
      const isSelected = closeness > 0.52;

      ctx.save();
      ctx.translate(cx, py);
      ctx.scale(scaleX, scaleY);
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const text = face.item.symbol
        ? `${face.item.label} ${face.item.symbol}`
        : face.item.label;
      ctx.font = `${isSelected ? 700 : 600} ${baseFontSize}px "Plus Jakarta Sans", "Inter", sans-serif`;
      ctx.fillStyle = isSelected ? theme.output : theme.input;
      ctx.fillText(text, 0, 0.5);

      ctx.restore();
    }

    // Veladura suave en los extremos conservando la visibilidad de vecinos
    const shadeH = rect.h * 0.2;
    const topShade = ctx.createLinearGradient(0, rect.y, 0, rect.y + shadeH);
    topShade.addColorStop(0, isDark ? 'rgba(12, 14, 18, 0.52)' : 'rgba(24, 25, 28, 0.11)');
    topShade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(rect.x, rect.y, rect.w, shadeH);

    const botShade = ctx.createLinearGradient(0, rect.y + rect.h - shadeH, 0, rect.y + rect.h);
    botShade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    botShade.addColorStop(1, isDark ? 'rgba(12, 14, 18, 0.52)' : 'rgba(24, 25, 28, 0.11)');
    ctx.fillStyle = botShade;
    ctx.fillRect(rect.x, rect.y + rect.h - shadeH, rect.w, shadeH);

    ctx.restore(); // fin clip

    traceRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, cornerRadius);
    ctx.lineWidth = isActiveOutline ? 1.5 : 1;
    ctx.strokeStyle = isActiveOutline ? theme.output : theme.axis;
    ctx.stroke();

    const tri = 4;
    ctx.fillStyle = theme.output;
    ctx.beginPath();
    ctx.moveTo(rect.x - 1, cy);
    ctx.lineTo(rect.x - 1 - tri, cy - tri * 0.78);
    ctx.lineTo(rect.x - 1 - tri, cy + tri * 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rect.x + rect.w + 1, cy);
    ctx.lineTo(rect.x + rect.w + 1 + tri, cy - tri * 0.78);
    ctx.lineTo(rect.x + rect.w + 1 + tri, cy + tri * 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    if (options.bottomHint) {
      ctx.save();
      ctx.font = `500 ${compact ? 9 : 10}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.tickText;
      ctx.fillText(options.bottomHint, cx, rect.y + rect.h + 10);
      ctx.restore();
    }
  }

  destroy(): void {
    this.animator.cancel();
  }

  private normalizeIndex(slot: number): number {
    const n = this.items.length;
    return ((slot % n) + n) % n;
  }

  private shortestSlotDelta(targetIndex: number): number {
    const n = this.items.length;
    const currentMod = ((this.bandPos % n) + n) % n;
    let delta = targetIndex - currentMod;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    return delta;
  }

  private animateTo(targetPos: number, durationMs: number): void {
    const startPos = this.bandPos;
    this.animator.animate({
      from: startPos,
      to: targetPos,
      durationMs,
      ease: easeOutCubic,
      onUpdate: (value) => {
        this.bandPos = value;
        this.emitIfChanged();
        this.onRequestRender();
      },
      onComplete: () => {
        this.bandPos = this.normalizeIndex(Math.round(targetPos));
        this.emitIfChanged();
        this.onRequestRender();
      },
    });
  }

  private emitIfChanged(): void {
    const idx = this.getActiveIndex();
    if (idx === this.lastEmittedIndex) return;
    this.lastEmittedIndex = idx;
    this.onChange?.(this.items[idx], idx);
  }
}
