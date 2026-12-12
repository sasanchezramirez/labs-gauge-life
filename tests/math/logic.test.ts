import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FLOW_THRESHOLD,
  LOGIC_OPERATORS,
  binarizeFlow,
  clampFlow,
  evaluateLogicOperator,
  formatLogicExpression,
  getLogicOperator,
  getTruthTable,
  isLogicOperatorId,
  toggleBit,
} from '@/math/logic';

describe('Núcleo lógico booleano (src/math/logic.ts)', () => {
  it('define exactamente los 4 operadores esenciales con su aridad correcta', () => {
    expect(LOGIC_OPERATORS.map((op) => op.id)).toEqual(['AND', 'OR', 'XOR', 'NOT']);
    expect(getLogicOperator('AND').arity).toBe(2);
    expect(getLogicOperator('OR').arity).toBe(2);
    expect(getLogicOperator('XOR').arity).toBe(2);
    expect(getLogicOperator('NOT').arity).toBe(1);
    expect(isLogicOperatorId('XOR')).toBe(true);
    expect(isLogicOperatorId('NAND')).toBe(false);
  });

  it('evalúa correctamente AND, OR, XOR y NOT en todos los casos', () => {
    expect(evaluateLogicOperator('AND', 0, 0)).toBe(0);
    expect(evaluateLogicOperator('AND', 0, 1)).toBe(0);
    expect(evaluateLogicOperator('AND', 1, 0)).toBe(0);
    expect(evaluateLogicOperator('AND', 1, 1)).toBe(1);

    expect(evaluateLogicOperator('OR', 0, 0)).toBe(0);
    expect(evaluateLogicOperator('OR', 0, 1)).toBe(1);
    expect(evaluateLogicOperator('OR', 1, 0)).toBe(1);
    expect(evaluateLogicOperator('OR', 1, 1)).toBe(1);

    expect(evaluateLogicOperator('XOR', 0, 0)).toBe(0);
    expect(evaluateLogicOperator('XOR', 0, 1)).toBe(1);
    expect(evaluateLogicOperator('XOR', 1, 0)).toBe(1);
    expect(evaluateLogicOperator('XOR', 1, 1)).toBe(0);

    // NOT niega A e ignora B
    expect(evaluateLogicOperator('NOT', 0, 0)).toBe(1);
    expect(evaluateLogicOperator('NOT', 0, 1)).toBe(1);
    expect(evaluateLogicOperator('NOT', 1, 0)).toBe(0);
    expect(evaluateLogicOperator('NOT', 1, 1)).toBe(0);
  });

  it('genera tablas de verdad completas (4 filas para binarios y 2 filas para NOT)', () => {
    expect(getTruthTable('AND')).toEqual([
      { a: 0, b: 0, output: 0 },
      { a: 0, b: 1, output: 0 },
      { a: 1, b: 0, output: 0 },
      { a: 1, b: 1, output: 1 },
    ]);

    expect(getTruthTable('XOR')).toEqual([
      { a: 0, b: 0, output: 0 },
      { a: 0, b: 1, output: 1 },
      { a: 1, b: 0, output: 1 },
      { a: 1, b: 1, output: 0 },
    ]);

    expect(getTruthTable('NOT')).toEqual([
      { a: 0, b: null, output: 1 },
      { a: 1, b: null, output: 0 },
    ]);
  });

  it('formatea expresiones simbólicas y conmuta bits correctamente', () => {
    expect(formatLogicExpression('AND', 1, 0)).toBe('1 ∧ 0 = 0');
    expect(formatLogicExpression('OR', 0, 1)).toBe('0 ∨ 1 = 1');
    expect(formatLogicExpression('XOR', 1, 1)).toBe('1 ⊕ 1 = 0');
    expect(formatLogicExpression('NOT', 1, 1)).toBe('¬1 = 0');
    expect(formatLogicExpression('NOT', 0, 1)).toBe('¬0 = 1');
    expect(toggleBit(0)).toBe(1);
    expect(toggleBit(1)).toBe(0);
  });

  it('binariza el flujo continuo respecto al umbral y acota niveles fuera de rango', () => {
    expect(DEFAULT_FLOW_THRESHOLD).toBe(0.6);
    expect(clampFlow(-0.4)).toBe(0);
    expect(clampFlow(1.8)).toBe(1);
    expect(clampFlow(Number.NaN)).toBe(0);

    expect(binarizeFlow(0)).toBe(0);
    expect(binarizeFlow(0.599)).toBe(0);
    expect(binarizeFlow(0.6)).toBe(1);
    expect(binarizeFlow(0.82)).toBe(1);
    expect(binarizeFlow(1)).toBe(1);

    // Umbral personalizado
    expect(binarizeFlow(0.49, 0.5)).toBe(0);
    expect(binarizeFlow(0.5, 0.5)).toBe(1);
  });
});
