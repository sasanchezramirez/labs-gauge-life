import type { EmblemType } from '@/data/books';
import { readCanvasTheme, type CanvasTheme } from '@/engine/themeTokens';

interface HorizonNode {
  type: EmblemType;
  symbol: string;
  ang: number;
}

const HORIZON_NODES: readonly HorizonNode[] = [
  { type: 'reals', symbol: 'ℝ', ang: -Math.PI * 0.78 },
  { type: 'calculus', symbol: 'D', ang: -Math.PI * 0.22 },
  { type: 'fields', symbol: '∇', ang: Math.PI * 0.22 },
  { type: 'quantum', symbol: 'Ĥ', ang: Math.PI * 0.78 },
];

const EMBLEM_INDEX: Record<EmblemType, number> = {
  reals: 0,
  calculus: 1,
  fields: 2,
  quantum: 3,
};

function isEmblemType(value: string | undefined): value is EmblemType {
  return (
    value === 'reals' ||
    value === 'calculus' ||
    value === 'fields' ||
    value === 'quantum'
  );
}

function drawPoincareGeodesic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  a1: number,
  a2: number,
  stroke: string,
  width: number,
): void {
  const diff = ((a2 - a1 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (Math.abs(Math.abs(diff) - Math.PI) < 0.08 || Math.abs(diff) < 0.04) {
    ctx.beginPath();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.moveTo(cx + radius * Math.cos(a1), cy + radius * Math.sin(a1));
    ctx.lineTo(cx + radius * Math.cos(a2), cy + radius * Math.sin(a2));
    ctx.stroke();
    return;
  }

  const mid = a1 + diff / 2;
  const half = Math.abs(diff) / 2;
  const dist = radius / Math.cos(half);
  const arcR = radius * Math.tan(half);
  const ox = cx + dist * Math.cos(mid);
  const oy = cy + dist * Math.sin(mid);

  const startA = Math.atan2(cy + radius * Math.sin(a1) - oy, cx + radius * Math.cos(a1) - ox);
  const endA = Math.atan2(cy + radius * Math.sin(a2) - oy, cx + radius * Math.cos(a2) - ox);
  const dA = ((endA - startA + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

  ctx.beginPath();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.arc(ox, oy, arcR, startA, endA, dA < 0);
  ctx.stroke();
}

function drawSignature(
  ctx: CanvasRenderingContext2D,
  emblemType: EmblemType,
  cx: number,
  cy: number,
  radius: number,
  activeAng: number,
  theme: CanvasTheme,
  scaleFactor: number,
): void {
  const strokeStrong = 1.35 * scaleFactor;
  const strokeSoft = 0.85 * scaleFactor;

  if (emblemType === 'reals') {
    for (let i = -4; i <= 4; i++) {
      const u = i / 4;
      const spread = 0.52 + Math.abs(u) * 0.42;
      const center = activeAng + (i >= 0 ? Math.PI / 2 : -Math.PI / 2);
      if (i === 0) {
        drawPoincareGeodesic(
          ctx,
          cx,
          cy,
          radius,
          activeAng + Math.PI,
          activeAng,
          theme.output,
          1.5 * scaleFactor,
        );
      } else {
        drawPoincareGeodesic(
          ctx,
          cx,
          cy,
          radius,
          center - spread,
          center + spread,
          theme.emblemAccentSoft,
          0.9 * scaleFactor,
        );
      }
    }
    return;
  }

  if (emblemType === 'calculus') {
    const rays = 13;
    for (let i = 0; i < rays; i++) {
      const u = (i / (rays - 1)) * 2 - 1;
      const a1 = activeAng + Math.PI + u * 0.94;
      const deflect = 0.28 + 0.24 * u * u + 0.18 * Math.sin(u * Math.PI);
      const a2 = activeAng + u * 0.3 + deflect * 0.55;
      const isCore = Math.abs(u) < 0.22;
      drawPoincareGeodesic(
        ctx,
        cx,
        cy,
        radius,
        a1,
        a2,
        isCore ? theme.output : theme.emblemAccentSoft,
        isCore ? strokeStrong : strokeSoft,
      );
    }
    return;
  }

  if (emblemType === 'fields') {
    for (let i = 0; i < 10; i++) {
      const u = (i / 9) * 2 - 1;
      const isCore = Math.abs(u) < 0.2;
      drawPoincareGeodesic(
        ctx,
        cx,
        cy,
        radius,
        activeAng + Math.PI + u * 1.15,
        activeAng + u * 0.12,
        isCore ? theme.output : theme.emblemAccentSoft,
        isCore ? strokeStrong : strokeSoft,
      );
    }
    ctx.beginPath();
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = theme.output;
    ctx.lineWidth = Math.max(0.9, 1 * scaleFactor);
    ctx.arc(
      cx + radius * 0.26 * Math.cos(activeAng),
      cy + radius * 0.26 * Math.sin(activeAng),
      radius * 0.24,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }

  const f1x = cx + radius * 0.42 * Math.cos(activeAng + 0.65);
  const f1y = cy + radius * 0.42 * Math.sin(activeAng + 0.65);
  const f2x = cx + radius * 0.42 * Math.cos(activeAng - 0.65);
  const f2y = cy + radius * 0.42 * Math.sin(activeAng - 0.65);
  for (let k = 1; k <= 5; k++) {
    const rr = k * (radius * 0.22);
    ctx.beginPath();
    ctx.strokeStyle = k === 2 ? theme.output : theme.emblemAccentSoft;
    ctx.lineWidth = (k === 2 ? 1.15 : 0.8) * scaleFactor;
    ctx.arc(f1x, f1y, rr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(f2x, f2y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawPoincareGeodesic(
    ctx,
    cx,
    cy,
    radius,
    activeAng + Math.PI,
    activeAng,
    theme.output,
    1.3 * scaleFactor,
  );
}

export function renderHyperbolicEmblem(
  canvas: HTMLCanvasElement,
  emblemType: EmblemType,
  variant: 'hero' | 'mini',
  hoverIndex = -1,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = readCanvasTheme();
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const rect = canvas.getBoundingClientRect();
  const fallbackW = variant === 'mini' ? 56 : 240;
  const fallbackH = variant === 'mini' ? 56 : 204;
  const width = Math.max(40, Math.round(rect.width) || fallbackW);
  const height = Math.max(40, Math.round(rect.height) || fallbackH);

  const pixelW = Math.floor(width * dpr);
  const pixelH = Math.floor(height * dpr);
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const radius = Math.min(width, height) * (variant === 'mini' ? 0.42 : 0.375);
  const activeIdx = EMBLEM_INDEX[emblemType];
  const activeNode = HORIZON_NODES[activeIdx] ?? HORIZON_NODES[0];
  const activeAng = activeNode.ang;
  const scaleFactor = variant === 'mini' ? 0.78 : 1;

  // Retícula axial de registro
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const padX = variant === 'mini' ? 4 : 20;
  const padY = variant === 'mini' ? 4 : 16;
  ctx.moveTo(cx - radius - padX, Math.round(cy) + 0.5);
  ctx.lineTo(cx + radius + padX, Math.round(cy) + 0.5);
  ctx.moveTo(Math.round(cx) + 0.5, cy - radius - padY);
  ctx.lineTo(Math.round(cx) + 0.5, cy + radius + padY);
  ctx.stroke();

  // Horizonte ∂𝔻
  ctx.beginPath();
  ctx.setLineDash(variant === 'mini' ? [2, 2] : [3, 3]);
  ctx.strokeStyle = theme.panelBorder;
  ctx.lineWidth = variant === 'mini' ? 1 : 1.1;
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Círculo de referencia interior
  ctx.beginPath();
  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.arc(cx, cy, radius * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  // Geodésicas recortadas al interior del disco 𝔻
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1, radius - 0.5), 0, Math.PI * 2);
  ctx.clip();

  for (let k = 0; k < 6; k++) {
    const base = activeAng + (k * Math.PI) / 3;
    drawPoincareGeodesic(
      ctx,
      cx,
      cy,
      radius,
      base - 0.72,
      base + 0.72,
      theme.bgStroke,
      0.85 * scaleFactor,
    );
  }

  drawSignature(ctx, emblemType, cx, cy, radius, activeAng, theme, scaleFactor);
  ctx.restore();

  // Origen del disco
  ctx.beginPath();
  ctx.arc(cx, cy, variant === 'mini' ? 2 : 3, 0, Math.PI * 2);
  ctx.fillStyle = theme.input;
  ctx.fill();

  if (variant === 'mini') {
    const nx = cx + radius * Math.cos(activeAng);
    const ny = cy + radius * Math.sin(activeAng);
    ctx.beginPath();
    ctx.arc(nx, ny, 3, 0, Math.PI * 2);
    ctx.fillStyle = theme.output;
    ctx.fill();
    return;
  }

  // Los 4 nodos en el horizonte ∂𝔻 (versión hero)
  HORIZON_NODES.forEach((node, idx) => {
    const nx = cx + radius * Math.cos(node.ang);
    const ny = cy + radius * Math.sin(node.ang);
    const isAct = idx === activeIdx;
    const isHov = idx === hoverIndex;

    ctx.beginPath();
    ctx.arc(nx, ny, isAct ? 5.2 : isHov ? 4.4 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = isAct ? theme.output : theme.canvasBg;
    ctx.fill();
    ctx.strokeStyle = isAct || isHov ? theme.output : theme.input;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const lx = cx + (radius + 15) * Math.cos(node.ang);
    const ly = cy + (radius + 14) * Math.sin(node.ang);
    ctx.font = `${isAct ? '600' : '400'} 11px "JetBrains Mono", monospace`;
    ctx.fillStyle = isAct || isHov ? theme.output : theme.tickText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.symbol, lx, ly);
  });
}

function hitTestHeroNode(canvas: HTMLCanvasElement, px: number, py: number): number {
  const rect = canvas.getBoundingClientRect();
  const cx = rect.width * 0.5;
  const cy = rect.height * 0.5;
  const radius = Math.min(rect.width, rect.height) * 0.375;

  let hit = -1;
  let best = 24;
  HORIZON_NODES.forEach((node, idx) => {
    const dist = Math.hypot(
      px - (cx + radius * Math.cos(node.ang)),
      py - (cy + radius * Math.sin(node.ang)),
    );
    if (dist < best) {
      best = dist;
      hit = idx;
    }
  });
  return hit;
}

const initializedCanvases = new WeakSet<HTMLCanvasElement>();

export function initHyperbolicEmblems(root: ParentNode = document): void {
  const canvases = root.querySelectorAll<HTMLCanvasElement>('canvas[data-emblem-type]');

  canvases.forEach((canvas) => {
    if (initializedCanvases.has(canvas)) return;
    initializedCanvases.add(canvas);

    const rawType = canvas.dataset.emblemType;
    const emblemType: EmblemType = isEmblemType(rawType) ? rawType : 'reals';
    const variant: 'hero' | 'mini' =
      canvas.dataset.emblemVariant === 'mini' ? 'mini' : 'hero';

    let hoverIndex = -1;

    const draw = () => {
      renderHyperbolicEmblem(canvas, emblemType, variant, hoverIndex);
    };

    draw();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(draw);
      observer.observe(canvas);
    }

    window.addEventListener('labs:theme-change', draw);

    if (variant === 'hero') {
      canvas.addEventListener('pointermove', (event) => {
        const rect = canvas.getBoundingClientRect();
        const hit = hitTestHeroNode(
          canvas,
          event.clientX - rect.left,
          event.clientY - rect.top,
        );
        if (hit !== hoverIndex) {
          hoverIndex = hit;
          draw();
        }
      });

      canvas.addEventListener('pointerleave', () => {
        if (hoverIndex !== -1) {
          hoverIndex = -1;
          draw();
        }
      });
    }
  });
}
