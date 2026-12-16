export type BasicOpId = 'ADD' | 'SUB' | 'MUL' | 'DIV';

export type GeometricTransformKind =
  | 'identity'
  | 'translate-right'
  | 'translate-left'
  | 'stretch'
  | 'compress'
  | 'reflect'
  | 'reflect-stretch'
  | 'reflect-compress'
  | 'collapse-zero'
  | 'undefined';

export interface BasicOpDef {
  readonly id: BasicOpId;
  readonly label: string;
  readonly symbol: string;
  readonly summary: string;
}

export interface ArithmeticResult {
  op: BasicOpId;
  a: number;
  b: number;
  result: number | null;
  defined: boolean;
  transformKind: GeometricTransformKind;
  transformLabel: string;
  scaleFactor: number | null;
  delta: number | null;
  expression: string;
}

export interface NumberLineRange {
  min: number;
  max: number;
  step: number;
}

export const OPERAND_MIN = -100;
export const OPERAND_MAX = 100;
const EPS = 1e-9;

export const BASIC_OPERATORS: readonly BasicOpDef[] = [
  {
    id: 'ADD',
    label: 'Suma',
    symbol: '+',
    summary: 'Desplaza el valor inicial sobre la recta numérica en la dirección y magnitud de b.',
  },
  {
    id: 'SUB',
    label: 'Resta',
    symbol: '−',
    summary: 'Desplaza el valor inicial en sentido contrario al signo de b.',
  },
  {
    id: 'MUL',
    label: 'Multiplicación',
    symbol: '×',
    summary: 'Alarga o acorta el segmento [0, a] según |b|, y lo refleja respecto a 0 si b < 0.',
  },
  {
    id: 'DIV',
    label: 'División',
    symbol: '÷',
    summary: 'Divide el segmento [0, a] en b partes iguales (o lo alarga si 0 < |b| < 1); no está definida para b = 0.',
  },
];

const OP_MAP: Record<BasicOpId, BasicOpDef> = {
  ADD: BASIC_OPERATORS[0],
  SUB: BASIC_OPERATORS[1],
  MUL: BASIC_OPERATORS[2],
  DIV: BASIC_OPERATORS[3],
};

export function getBasicOperator(id: BasicOpId): BasicOpDef {
  return OP_MAP[id];
}

export function isBasicOpId(value: string): value is BasicOpId {
  return value === 'ADD' || value === 'SUB' || value === 'MUL' || value === 'DIV';
}

export function roundDisplayNumber(value: number, maxDecimals = 3): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(value * factor) / factor;
  return Math.abs(rounded) < EPS ? 0 : rounded;
}

export function clampOperand(
  value: number,
  min: number = OPERAND_MIN,
  max: number = OPERAND_MAX,
): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.max(min, Math.min(max, value));
  return roundDisplayNumber(clamped, 3);
}

export function formatNumber(value: number, maxDecimals = 3): string {
  const clean = roundDisplayNumber(value, maxDecimals);
  if (Object.is(clean, -0) || Math.abs(clean) < EPS) return '0';
  return clean.toFixed(maxDecimals).replace(/\.?0+$/, '');
}

function classifyScaleTransform(
  a: number,
  factor: number,
): { kind: GeometricTransformKind; label: string } {
  if (Math.abs(a) < EPS || Math.abs(factor) < EPS) {
    return { kind: 'collapse-zero', label: 'Colapso al origen (0)' };
  }
  if (Math.abs(factor - 1) < EPS) {
    return { kind: 'identity', label: 'Sin cambio (×1)' };
  }
  if (Math.abs(factor + 1) < EPS) {
    return { kind: 'reflect', label: 'Reflexión sobre 0' };
  }
  if (factor > 1) {
    return { kind: 'stretch', label: 'Alargamiento' };
  }
  if (factor > 0) {
    return { kind: 'compress', label: 'Acortamiento' };
  }
  if (factor < -1) {
    return { kind: 'reflect-stretch', label: 'Reflexión + alargamiento' };
  }
  return { kind: 'reflect-compress', label: 'Reflexión + acortamiento' };
}

export function evaluateBasicOperation(
  op: BasicOpId,
  rawA: number,
  rawB: number,
): ArithmeticResult {
  const a = clampOperand(rawA);
  const b = clampOperand(rawB);
  const def = getBasicOperator(op);
  const bStr = b < 0 ? `(${formatNumber(b)})` : formatNumber(b);

  if (op === 'ADD') {
    const result = roundDisplayNumber(a + b);
    const delta = b;
    const transformKind: GeometricTransformKind =
      Math.abs(delta) < EPS
        ? 'identity'
        : delta > 0
          ? 'translate-right'
          : 'translate-left';
    const transformLabel =
      transformKind === 'identity'
        ? 'Sin desplazamiento'
        : transformKind === 'translate-right'
          ? 'Desplazamiento a la derecha'
          : 'Desplazamiento a la izquierda';

    return {
      op,
      a,
      b,
      result,
      defined: true,
      transformKind,
      transformLabel,
      scaleFactor: null,
      delta,
      expression: `${formatNumber(a)} ${def.symbol} ${bStr} = ${formatNumber(result)}`,
    };
  }

  if (op === 'SUB') {
    const result = roundDisplayNumber(a - b);
    const delta = roundDisplayNumber(-b);
    const transformKind: GeometricTransformKind =
      Math.abs(delta) < EPS
        ? 'identity'
        : delta > 0
          ? 'translate-right'
          : 'translate-left';
    const transformLabel =
      transformKind === 'identity'
        ? 'Sin desplazamiento'
        : transformKind === 'translate-right'
          ? 'Desplazamiento a la derecha'
          : 'Desplazamiento a la izquierda';

    return {
      op,
      a,
      b,
      result,
      defined: true,
      transformKind,
      transformLabel,
      scaleFactor: null,
      delta,
      expression: `${formatNumber(a)} ${def.symbol} ${bStr} = ${formatNumber(result)}`,
    };
  }

  if (op === 'MUL') {
    const result = roundDisplayNumber(a * b);
    const { kind, label } = classifyScaleTransform(a, b);
    return {
      op,
      a,
      b,
      result,
      defined: true,
      transformKind: kind,
      transformLabel: label,
      scaleFactor: b,
      delta: null,
      expression: `${formatNumber(a)} ${def.symbol} ${bStr} = ${formatNumber(result)}`,
    };
  }

  // DIV
  if (Math.abs(b) < EPS) {
    return {
      op,
      a,
      b: 0,
      result: null,
      defined: false,
      transformKind: 'undefined',
      transformLabel: 'Indefinida (división por 0)',
      scaleFactor: null,
      delta: null,
      expression: `${formatNumber(a)} ${def.symbol} 0 = Indef.`,
    };
  }

  const scaleFactor = roundDisplayNumber(1 / b, 6);
  const result = roundDisplayNumber(a / b);
  const { kind, label } = classifyScaleTransform(a, scaleFactor);

  return {
    op,
    a,
    b,
    result,
    defined: true,
    transformKind: kind,
    transformLabel: label,
    scaleFactor,
    delta: null,
    expression: `${formatNumber(a)} ${def.symbol} ${bStr} = ${formatNumber(result)}`,
  };
}

export function interpolateTransformValue(
  op: BasicOpId,
  rawA: number,
  rawB: number,
  t: number,
): number | null {
  const clampedT = Math.max(0, Math.min(1, t));
  const a = clampOperand(rawA);
  const b = clampOperand(rawB);

  switch (op) {
    case 'ADD':
      return a + b * clampedT;
    case 'SUB':
      return a - b * clampedT;
    case 'MUL':
      return a * (1 + (b - 1) * clampedT);
    case 'DIV':
      if (Math.abs(b) < EPS) return null;
      return a * (1 + (1 / b - 1) * clampedT);
  }
}

const NICE_STEPS = [
  0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000,
];

export function computeNumberLineRange(
  a: number,
  result: number | null,
  targetTicks = 10,
): NumberLineRange {
  const points = [0, a];
  if (result !== null && Number.isFinite(result)) {
    points.push(result);
  }

  let rawMin = Math.min(...points);
  let rawMax = Math.max(...points);

  // Garantizar una ventana mínima legible alrededor del origen (ej. [-2, 6] o [-4, 4])
  const baseSpan = Math.max(6, rawMax - rawMin);
  const pad = Math.max(1.2, baseSpan * 0.22);

  rawMin = Math.min(rawMin - pad, -1.5);
  rawMax = Math.max(rawMax + pad, 1.5);

  const approxSpan = rawMax - rawMin;
  const idealStep = approxSpan / Math.max(4, targetTicks);
  const step =
    NICE_STEPS.find((candidate) => candidate >= idealStep) ??
    NICE_STEPS[NICE_STEPS.length - 1];

  const min = Math.floor(rawMin / step) * step;
  const max = Math.ceil(rawMax / step) * step;

  return {
    min: roundDisplayNumber(min, 3),
    max: roundDisplayNumber(max, 3),
    step,
  };
}
