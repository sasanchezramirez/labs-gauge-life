import {
  clampOperand,
  formatNumber,
  roundDisplayNumber,
} from './arithmetic';

export type AdvancedOpId = 'POW' | 'ROOT' | 'LOG' | 'ABS';

export type AdvancedTransformKind =
  | 'exp-grow'
  | 'exp-decay'
  | 'exp-identity'
  | 'exp-unit'
  | 'exp-oscillate'
  | 'exp-zero'
  | 'root-compress'
  | 'root-stretch'
  | 'root-identity'
  | 'root-zero'
  | 'log-count'
  | 'log-negative'
  | 'log-zero'
  | 'abs-reflect'
  | 'abs-identity'
  | 'abs-zero'
  | 'undefined'
  | 'non-real'
  | 'overflow';

export interface AdvancedOpDef {
  readonly id: AdvancedOpId;
  readonly label: string;
  readonly symbol: string;
  readonly bandLabel: string;
  readonly arity: 1 | 2;
  readonly leftLabel: string;
  readonly rightLabel: string;
  readonly summary: string;
}

export interface AdvancedArithmeticResult {
  op: AdvancedOpId;
  a: number;
  b: number;
  bLocked: boolean;
  result: number | null;
  defined: boolean;
  reason: string | null;
  transformKind: AdvancedTransformKind;
  transformLabel: string;
  expression: string;
  /** Hitos multiplicativos desde 1 (usados en la animación de ^, √ y log) */
  hopPoints: number[];
}

export const VISUAL_RESULT_LIMIT = 100_000;
const EPS = 1e-9;

export const ADVANCED_OPERATORS: readonly AdvancedOpDef[] = [
  {
    id: 'POW',
    label: 'Potenciación',
    symbol: '^',
    bandLabel: 'aᵇ',
    arity: 2,
    leftLabel: 'base (a)',
    rightLabel: 'exp. (b)',
    summary: 'Multiplica repetidamente desde 1 por la base a tantas veces como indica el exponente b.',
  },
  {
    id: 'ROOT',
    label: 'Raíz',
    symbol: '√',
    bandLabel: 'ᵇ√a',
    arity: 2,
    leftLabel: 'rad. (a)',
    rightLabel: 'índ. (b)',
    summary: 'Encuentra el único factor r que repetido b veces desde 1 alcanza el radicando a.',
  },
  {
    id: 'LOG',
    label: 'Logaritmo',
    symbol: 'log',
    bandLabel: 'log',
    arity: 2,
    leftLabel: 'arg. (a)',
    rightLabel: 'base (b)',
    summary: 'Cuenta cuántos saltos multiplicativos de factor b desde 1 se necesitan para llegar a a.',
  },
  {
    id: 'ABS',
    label: 'Valor absoluto',
    symbol: '|a|',
    bandLabel: '|a|',
    arity: 1,
    leftLabel: 'valor (a)',
    rightLabel: 'bloqueado',
    summary: 'Mide la distancia de a al origen 0, plegando el semieje negativo sobre el positivo.',
  },
];

const OP_MAP: Record<AdvancedOpId, AdvancedOpDef> = {
  POW: ADVANCED_OPERATORS[0],
  ROOT: ADVANCED_OPERATORS[1],
  LOG: ADVANCED_OPERATORS[2],
  ABS: ADVANCED_OPERATORS[3],
};

export function getAdvancedOperator(id: AdvancedOpId): AdvancedOpDef {
  return OP_MAP[id];
}

export function isAdvancedOpId(value: string): value is AdvancedOpId {
  return value === 'POW' || value === 'ROOT' || value === 'LOG' || value === 'ABS';
}

function isNearInteger(value: number): boolean {
  return Math.abs(value - Math.round(value)) < 1e-6;
}

function isOddInteger(value: number): boolean {
  if (!isNearInteger(value)) return false;
  return Math.abs(Math.round(value)) % 2 === 1;
}

function buildPowHops(a: number, b: number): number[] {
  if (!isNearInteger(b) || Math.abs(a) < EPS) return [];
  const n = Math.round(b);
  if (n === 0) return [1];
  if (n > 0 && n <= 8) {
    const hops: number[] = [1];
    let cur = 1;
    for (let i = 1; i <= n; i += 1) {
      cur *= a;
      if (!Number.isFinite(cur) || Math.abs(cur) > VISUAL_RESULT_LIMIT) return [];
      hops.push(roundDisplayNumber(cur, 4));
    }
    return hops;
  }
  if (n < 0 && n >= -6) {
    const hops: number[] = [1];
    let cur = 1;
    for (let i = 1; i <= -n; i += 1) {
      cur /= a;
      if (!Number.isFinite(cur) || Math.abs(cur) > VISUAL_RESULT_LIMIT) return [];
      hops.push(roundDisplayNumber(cur, 4));
    }
    return hops;
  }
  return [];
}

function buildRootHops(rootVal: number, b: number): number[] {
  if (!isNearInteger(b)) return [];
  const n = Math.round(b);
  if (n < 2 || n > 8) return [];
  const hops: number[] = [1];
  let cur = 1;
  for (let i = 1; i <= n; i += 1) {
    cur *= rootVal;
    if (!Number.isFinite(cur) || Math.abs(cur) > VISUAL_RESULT_LIMIT) return [];
    hops.push(roundDisplayNumber(cur, 4));
  }
  return hops;
}

function buildLogHops(a: number, b: number, logVal: number): number[] {
  if (Math.abs(logVal) < EPS) return [1];
  if (Math.abs(logVal) > 8) return [];

  const hops: number[] = [1];
  const fullSteps = Math.floor(Math.abs(logVal) + 1e-6);
  const stepFactor = logVal > 0 ? b : 1 / b;

  let cur = 1;
  for (let i = 1; i <= Math.min(fullSteps, 8); i += 1) {
    cur *= stepFactor;
    if (!Number.isFinite(cur) || Math.abs(cur) > VISUAL_RESULT_LIMIT) break;
    hops.push(roundDisplayNumber(cur, 4));
  }

  const last = hops[hops.length - 1];
  if (Math.abs(last - a) > 1e-3 && hops.length <= 8) {
    hops.push(roundDisplayNumber(a, 4));
  }
  return hops;
}

export function evaluateAdvancedOperation(
  op: AdvancedOpId,
  rawA: number,
  rawB: number,
): AdvancedArithmeticResult {
  const a = clampOperand(rawA);
  const b = clampOperand(rawB);
  const aStr = formatNumber(a);
  const bStr = formatNumber(b);

  if (op === 'ABS') {
    const result = roundDisplayNumber(Math.abs(a));
    const transformKind: AdvancedTransformKind =
      Math.abs(a) < EPS ? 'abs-zero' : a < 0 ? 'abs-reflect' : 'abs-identity';
    const transformLabel =
      transformKind === 'abs-zero'
        ? 'Origen (distancia 0)'
        : transformKind === 'abs-reflect'
          ? 'Reflexión al semieje positivo'
          : 'Distancia al origen (sin reflexión)';

    return {
      op,
      a,
      b,
      bLocked: true,
      result,
      defined: true,
      reason: null,
      transformKind,
      transformLabel,
      expression: `|${aStr}| = ${formatNumber(result)}`,
      hopPoints: [],
    };
  }

  if (op === 'POW') {
    const exprLeft = a < 0 ? `(${aStr})^${bStr}` : `${aStr}^${bStr}`;

    if (Math.abs(a) < EPS && b < 0) {
      return {
        op,
        a,
        b,
        bLocked: false,
        result: null,
        defined: false,
        reason: 'Indefinido en ℝ (0 con exponente negativo)',
        transformKind: 'undefined',
        transformLabel: 'Indefinido en ℝ',
        expression: `${exprLeft} = Indef.`,
        hopPoints: [],
      };
    }

    if (a < 0 && !isNearInteger(b)) {
      return {
        op,
        a,
        b,
        bLocked: false,
        result: null,
        defined: false,
        reason: 'No real en ℝ (base negativa con exponente fraccionario)',
        transformKind: 'non-real',
        transformLabel: 'No real en ℝ',
        expression: `${exprLeft} ∉ ℝ`,
        hopPoints: [],
      };
    }

    const rawRes = a < 0 ? Math.pow(a, Math.round(b)) : Math.pow(a, b);
    if (!Number.isFinite(rawRes) || Math.abs(rawRes) > VISUAL_RESULT_LIMIT) {
      return {
        op,
        a,
        b,
        bLocked: false,
        result: null,
        defined: false,
        reason: 'Fuera de escala visual (> 100 000)',
        transformKind: 'overflow',
        transformLabel: 'Fuera de escala visual',
        expression: `${exprLeft} = Fuera de escala`,
        hopPoints: [],
      };
    }

    const result = roundDisplayNumber(rawRes);
    let transformKind: AdvancedTransformKind;
    let transformLabel: string;

    if (Math.abs(b) < EPS) {
      transformKind = 'exp-unit';
      transformLabel = 'Exponente 0 (colapsa a 1)';
    } else if (Math.abs(b - 1) < EPS) {
      transformKind = 'exp-identity';
      transformLabel = 'Sin iteración (exponente 1)';
    } else if (Math.abs(a) < EPS) {
      transformKind = 'exp-zero';
      transformLabel = 'Colapso al origen (0)';
    } else if (a < 0) {
      transformKind = 'exp-oscillate';
      transformLabel = 'Escalado iterado con cambio de signo';
    } else if (Math.abs(result) > Math.abs(a) + EPS) {
      transformKind = 'exp-grow';
      transformLabel = 'Crecimiento exponencial';
    } else if (Math.abs(result) < Math.abs(a) - EPS) {
      transformKind = 'exp-decay';
      transformLabel = 'Contracción / decaimiento exponencial';
    } else {
      transformKind = 'exp-identity';
      transformLabel = 'Punto fijo (sin cambio)';
    }

    return {
      op,
      a,
      b,
      bLocked: false,
      result,
      defined: true,
      reason: null,
      transformKind,
      transformLabel,
      expression: `${exprLeft} = ${formatNumber(result)}`,
      hopPoints: buildPowHops(a, b),
    };
  }

  if (op === 'ROOT') {
    const exprLeft = `(${bStr})√(${aStr})`;

    if (Math.abs(b) < EPS) {
      return {
        op,
        a,
        b: 0,
        bLocked: false,
        result: null,
        defined: false,
        reason: 'Indefinido en ℝ (índice 0)',
        transformKind: 'undefined',
        transformLabel: 'Indefinido en ℝ',
        expression: `${exprLeft} = Indef.`,
        hopPoints: [],
      };
    }

    if (Math.abs(a) < EPS && b < 0) {
      return {
        op,
        a,
        b,
        bLocked: false,
        result: null,
        defined: false,
        reason: 'Indefinido en ℝ (raíz de índice negativo de 0)',
        transformKind: 'undefined',
        transformLabel: 'Indefinido en ℝ',
        expression: `${exprLeft} = Indef.`,
        hopPoints: [],
      };
    }

    if (a < 0 && !isOddInteger(b)) {
      return {
        op,
        a,
        b,
        bLocked: false,
        result: null,
        defined: false,
        reason: 'No real en ℝ (raíz par de un número negativo)',
        transformKind: 'non-real',
        transformLabel: 'No real en ℝ',
        expression: `${exprLeft} ∉ ℝ`,
        hopPoints: [],
      };
    }

    const rawRes = a < 0 ? -Math.pow(-a, 1 / Math.round(b)) : Math.pow(a, 1 / b);
    if (!Number.isFinite(rawRes) || Math.abs(rawRes) > VISUAL_RESULT_LIMIT) {
      return {
        op,
        a,
        b,
        bLocked: false,
        result: null,
        defined: false,
        reason: 'Fuera de escala visual (> 100 000)',
        transformKind: 'overflow',
        transformLabel: 'Fuera de escala visual',
        expression: `${exprLeft} = Fuera de escala`,
        hopPoints: [],
      };
    }

    const result = roundDisplayNumber(rawRes);
    let transformKind: AdvancedTransformKind;
    let transformLabel: string;

    if (Math.abs(a) < EPS) {
      transformKind = 'root-zero';
      transformLabel = 'Origen (raíz de 0)';
    } else if (Math.abs(b - 1) < EPS || Math.abs(result - a) < EPS) {
      transformKind = 'root-identity';
      transformLabel = 'Sin cambio';
    } else if (Math.abs(result) < Math.abs(a)) {
      transformKind = 'root-compress';
      transformLabel = 'Contracción al factor base';
    } else {
      transformKind = 'root-stretch';
      transformLabel = 'Expansión hacia el factor base';
    }

    return {
      op,
      a,
      b,
      bLocked: false,
      result,
      defined: true,
      reason: null,
      transformKind,
      transformLabel,
      expression: `${exprLeft} = ${formatNumber(result)}`,
      hopPoints: buildRootHops(result, b),
    };
  }

  // LOG: log_b(a)
  const exprLeft = `log_${bStr}(${aStr})`;
  if (a <= EPS) {
    return {
      op,
      a,
      b,
      bLocked: false,
      result: null,
      defined: false,
      reason: 'Indefinido en ℝ (argumento ≤ 0)',
      transformKind: 'undefined',
      transformLabel: 'Indefinido en ℝ',
      expression: `${exprLeft} = Indef.`,
      hopPoints: [],
    };
  }

  if (b <= EPS || Math.abs(b - 1) < EPS) {
    return {
      op,
      a,
      b,
      bLocked: false,
      result: null,
      defined: false,
      reason: 'Indefinido en ℝ (base ≤ 0 o base = 1)',
      transformKind: 'undefined',
      transformLabel: 'Indefinido en ℝ',
      expression: `${exprLeft} = Indef.`,
      hopPoints: [],
    };
  }

  const rawRes = Math.log(a) / Math.log(b);
  if (!Number.isFinite(rawRes) || Math.abs(rawRes) > VISUAL_RESULT_LIMIT) {
    return {
      op,
      a,
      b,
      bLocked: false,
      result: null,
      defined: false,
      reason: 'Fuera de escala visual',
      transformKind: 'overflow',
      transformLabel: 'Fuera de escala visual',
      expression: `${exprLeft} = Fuera de escala`,
      hopPoints: [],
    };
  }

  const result = roundDisplayNumber(rawRes);
  const transformKind: AdvancedTransformKind =
    Math.abs(result) < EPS
      ? 'log-zero'
      : result > 0
        ? 'log-count'
        : 'log-negative';
  const transformLabel =
    transformKind === 'log-zero'
      ? '0 saltos (a = 1)'
      : transformKind === 'log-count'
        ? 'Conteo de saltos multiplicativos'
        : 'Saltos inversos (hacia 0)';

  return {
    op,
    a,
    b,
    bLocked: false,
    result,
    defined: true,
    reason: null,
    transformKind,
    transformLabel,
    expression: `${exprLeft} = ${formatNumber(result)}`,
    hopPoints: buildLogHops(a, b, result),
  };
}
