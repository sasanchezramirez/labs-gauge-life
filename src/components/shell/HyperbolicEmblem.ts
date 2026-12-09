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

  const startA = Math.atan2(
    cy + radius * Math.sin(a1) - oy,
    cx + radius * Math.cos(a1) - ox,
  );
  const endA = Math.atan2(
    cy + radius * Math.sin(a2) - oy,
    cx + radius * Math.cos(a2) - ox,
  );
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
  const strongW = 1.5 * scaleFactor;
  const softW = 0.9 * scaleFactor;

  if (emblemType === 'reals') {
    for (let i = -4; i <= 4; i++) {
      const spread = 0.52 + Math.abs(i / 4) * 0.42;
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
          1.6 * scaleFactor,
        );
      } else {
        drawPoincareGeodesic(
          ctx,
          cx,
          cy,
          radius,
          center - spread,
          center + spread,
          theme.outputSoft,
          softW,
        );
      }
    }
    return;
  }

  if (emblemType === 'calculus') {
    for (let i = 0; i < 13; i++) {
      const u = (i / 12) * 2 - 1;
      const a1 = activeAng + Math.PI + u * 0.94;
      const a2 =
        activeAng +
        u * 0.3 +
        (0.28 + 0.24 * u * u + 0.18 * Math.sin(u * Math.PI)) * 0.55;
      const isCore = Math.abs(u) < 0.22;
      drawPoincareGeodesic(
        ctx,
        cx,
        cy,
        radius,
        a1,
        a2,
        isCore ? theme.output : theme.outputSoft,
        isCore ? strongW : softW,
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
        isCore ? theme.output : theme.outputSoft,
        isCore ? strongW : softW,
      );
    }
    return;
  }

  const f1x = cx + radius * 0.42 * Math.cos(activeAng + 0.65);
  const f1y = cy + radius * 0.42 * Math.sin(activeAng + 0.65);
  const f2x = cx + radius * 0.42 * Math.cos(activeAng - 0.65);
  const f2y = cy + radius * 0.42 * Math.sin(activeAng - 0.65);
  for (let k = 1; k <= 5; k++) {
    const rr = k * radius * 0.22;
    ctx.beginPath();
    ctx.strokeStyle = k === 2 ? theme.output : theme.outputSoft;
    ctx.lineWidth = (k === 2 ? 1.25 : 0.85) * scaleFactor;
    ctx.arc(f1x, f1y, rr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(f2x, f2y, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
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
  const fallbackSize = variant === 'mini' ? 52 : 188;
  const size = Math.max(40, Math.round(rect.width) || fallbackSize);
  const pixelSize = Math.floor(size * dpr);

  if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
    canvas.width = pixelSize;
    canvas.height = pixelSize;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * (variant === 'mini' ? 0.42 : 0.36);
  const activeIdx = EMBLEM_INDEX[emblemType];
  const activeNode = HORIZON_NODES[activeIdx] ?? HORIZON_NODES[0];
  const activeAng = activeNode.ang;
  const scaleFactor = variant === 'mini' ? 0.72 : 1;

  // Horizonte ∂𝔻
  ctx.beginPath();
  ctx.setLineDash(variant === 'mini' ? [2, 2] : [3, 3]);
  ctx.strokeStyle = theme.axis;
  ctx.lineWidth = 1;
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Geodésicas recortadas al disco 𝔻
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
      theme.emblemSoft,
      0.9 * scaleFactor,
    );
  }

  drawSignature(ctx, emblemType, cx, cy, radius, activeAng, theme, scaleFactor);
  ctx.restore();

  if (variant === 'mini') {
    const nx = cx + radius * Math.cos(activeAng);
    const ny = cy + radius * Math.sin(activeAng);
    ctx.beginPath();
    ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = theme.output;
    ctx.fill();
    return;
  }

  // Los 4 nodos en el horizonte ∂𝔻 (versión lente óptica del Hero)
  HORIZON_NODES.forEach((node, idx) => {
    const nx = cx + radius * Math.cos(node.ang);
    const ny = cy + radius * Math.sin(node.ang);
    const isAct = idx === activeIdx;
    const isHov = idx === hoverIndex;

    ctx.beginPath();
    ctx.arc(nx, ny, isAct ? 5.2 : isHov ? 4.4 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = isAct ? theme.output : theme.plotBg;
    ctx.fill();
    ctx.strokeStyle = isAct || isHov ? theme.output : theme.input;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const lx = cx + (radius + 15) * Math.cos(node.ang);
    const ly = cy + (radius + 14) * Math.sin(node.ang);
    ctx.font = `${isAct ? '600' : '500'} 11px "Inter", sans-serif`;
    ctx.fillStyle = isAct || isHov ? theme.output : theme.tickText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.symbol, lx, ly);
  });
}

function hitTestHeroNode(canvas: HTMLCanvasElement, px: number, py: number): number {
  const rect = canvas.getBoundingClientRect();
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const radius = rect.width * 0.36;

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
