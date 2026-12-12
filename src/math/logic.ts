export type Bit = 0 | 1;

export type LogicOperatorId = 'AND' | 'OR' | 'XOR' | 'NOT';

export interface LogicOperatorDef {
  id: LogicOperatorId;
  label: LogicOperatorId;
  symbol: string;
  arity: 1 | 2;
  summary: string;
}

export interface TruthTableRow {
  a: Bit;
  b: Bit | null;
  output: Bit;
}

export const LOGIC_OPERATORS: readonly LogicOperatorDef[] = [
  {
    id: 'AND',
    label: 'AND',
    symbol: '∧',
    arity: 2,
    summary: 'Devuelve 1 solo cuando ambas entradas valen 1.',
  },
  {
    id: 'OR',
    label: 'OR',
    symbol: '∨',
    arity: 2,
    summary: 'Devuelve 1 cuando al menos una entrada vale 1.',
  },
  {
    id: 'XOR',
    label: 'XOR',
    symbol: '⊕',
    arity: 2,
    summary: 'Devuelve 1 cuando las entradas son distintas entre sí.',
  },
  {
    id: 'NOT',
    label: 'NOT',
    symbol: '¬',
    arity: 1,
    summary: 'Invierte el valor de la entrada A (bloquea la entrada B).',
  },
];

const OPERATOR_MAP: Record<LogicOperatorId, LogicOperatorDef> = {
  AND: LOGIC_OPERATORS[0],
  OR: LOGIC_OPERATORS[1],
  XOR: LOGIC_OPERATORS[2],
  NOT: LOGIC_OPERATORS[3],
};

export function getLogicOperator(id: LogicOperatorId): LogicOperatorDef {
  return OPERATOR_MAP[id];
}

export function isLogicOperatorId(value: string): value is LogicOperatorId {
  return value === 'AND' || value === 'OR' || value === 'XOR' || value === 'NOT';
}

export const DEFAULT_FLOW_THRESHOLD = 0.6;

export function clampFlow(level: number): number {
  if (!Number.isFinite(level)) return 0;
  return Math.max(0, Math.min(1, level));
}

export function binarizeFlow(
  level: number,
  threshold: number = DEFAULT_FLOW_THRESHOLD,
): Bit {
  return clampFlow(level) >= clampFlow(threshold) ? 1 : 0;
}

export function toggleBit(bit: Bit): Bit {
  return bit === 1 ? 0 : 1;
}

export function evaluateLogicOperator(op: LogicOperatorId, a: Bit, b: Bit): Bit {
  switch (op) {
    case 'AND':
      return a === 1 && b === 1 ? 1 : 0;
    case 'OR':
      return a === 1 || b === 1 ? 1 : 0;
    case 'XOR':
      return a !== b ? 1 : 0;
    case 'NOT':
      return a === 1 ? 0 : 1;
  }
}

export function getTruthTable(op: LogicOperatorId): TruthTableRow[] {
  if (op === 'NOT') {
    return [
      { a: 0, b: null, output: evaluateLogicOperator('NOT', 0, 0) },
      { a: 1, b: null, output: evaluateLogicOperator('NOT', 1, 0) },
    ];
  }

  const pairs: ReadonlyArray<readonly [Bit, Bit]> = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ];

  return pairs.map(([a, b]) => ({
    a,
    b,
    output: evaluateLogicOperator(op, a, b),
  }));
}

export function formatLogicExpression(op: LogicOperatorId, a: Bit, b: Bit): string {
  const def = getLogicOperator(op);
  const out = evaluateLogicOperator(op, a, b);

  if (def.arity === 1) {
    return `${def.symbol}${a} = ${out}`;
  }
  return `${a} ${def.symbol} ${b} = ${out}`;
}
