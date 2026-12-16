import { describe, expect, it } from 'vitest';
import {
  BASIC_OPERATORS,
  clampOperand,
  computeNumberLineRange,
  evaluateBasicOperation,
  formatNumber,
  getBasicOperator,
  interpolateTransformValue,
  isBasicOpId,
} from '@/math/arithmetic';

describe('Núcleo aritmético y geométrico puro (src/math/arithmetic.ts)', () => {
  it('define los 4 operadores básicos y valida identificadores', () => {
    expect(BASIC_OPERATORS.map((op) => op.id)).toEqual(['ADD', 'SUB', 'MUL', 'DIV']);
    expect(getBasicOperator('ADD').symbol).toBe('+');
    expect(getBasicOperator('SUB').symbol).toBe('−');
    expect(getBasicOperator('MUL').symbol).toBe('×');
    expect(getBasicOperator('DIV').symbol).toBe('÷');
    expect(isBasicOpId('MUL')).toBe(true);
    expect(isBasicOpId('POW')).toBe(false);
  });

  it('evalúa suma y resta como desplazamientos a derecha, izquierda o identidad', () => {
    const addPos = evaluateBasicOperation('ADD', 1, 4);
    expect(addPos.result).toBe(5);
    expect(addPos.transformKind).toBe('translate-right');
    expect(addPos.delta).toBe(4);
    expect(addPos.expression).toBe('1 + 4 = 5');

    const addNeg = evaluateBasicOperation('ADD', 2, -5);
    expect(addNeg.result).toBe(-3);
    expect(addNeg.transformKind).toBe('translate-left');
    expect(addNeg.expression).toBe('2 + (-5) = -3');

    const subNeg = evaluateBasicOperation('SUB', 1, -3);
    expect(subNeg.result).toBe(4);
    expect(subNeg.transformKind).toBe('translate-right');
    expect(subNeg.delta).toBe(3);

    const subZero = evaluateBasicOperation('SUB', 3.5, 0);
    expect(subZero.result).toBe(3.5);
    expect(subZero.transformKind).toBe('identity');
  });

  it('clasifica multiplicación y división como alargamiento, acortamiento, reflexión o colapso', () => {
    expect(evaluateBasicOperation('MUL', 2, 3).transformKind).toBe('stretch');
    expect(evaluateBasicOperation('MUL', 4, 0.5).transformKind).toBe('compress');
    expect(evaluateBasicOperation('MUL', 3, -1).transformKind).toBe('reflect');
    expect(evaluateBasicOperation('MUL', 2, -2.5).transformKind).toBe('reflect-stretch');
    expect(evaluateBasicOperation('MUL', 4, -0.5).transformKind).toBe('reflect-compress');
    expect(evaluateBasicOperation('MUL', 5, 0).transformKind).toBe('collapse-zero');
    expect(evaluateBasicOperation('MUL', 5, 1).transformKind).toBe('identity');

    const divHalf = evaluateBasicOperation('DIV', 2, 0.5);
    expect(divHalf.result).toBe(4);
    expect(divHalf.transformKind).toBe('stretch');

    const divTwo = evaluateBasicOperation('DIV', 6, 2);
    expect(divTwo.result).toBe(3);
    expect(divTwo.transformKind).toBe('compress');

    const divNeg = evaluateBasicOperation('DIV', 6, -2);
    expect(divNeg.result).toBe(-3);
    expect(divNeg.transformKind).toBe('reflect-compress');
  });

  it('maneja división por cero sin NaN ni Infinity y acota operandos', () => {
    const divZero = evaluateBasicOperation('DIV', 4, 0);
    expect(divZero.defined).toBe(false);
    expect(divZero.result).toBeNull();
    expect(divZero.transformKind).toBe('undefined');
    expect(divZero.expression).toBe('4 ÷ 0 = Indef.');

    expect(clampOperand(500)).toBe(100);
    expect(clampOperand(-500)).toBe(-100);
    expect(clampOperand(Number.NaN)).toBe(0);
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
  });

  it('interpola suavemente la transformación y calcula rangos legibles de la recta numérica', () => {
    expect(interpolateTransformValue('ADD', 1, 4, 0)).toBe(1);
    expect(interpolateTransformValue('ADD', 1, 4, 0.5)).toBe(3);
    expect(interpolateTransformValue('ADD', 1, 4, 1)).toBe(5);

    expect(interpolateTransformValue('MUL', 2, 3, 0)).toBe(2);
    expect(interpolateTransformValue('MUL', 2, 3, 0.5)).toBe(4);
    expect(interpolateTransformValue('MUL', 2, 3, 1)).toBe(6);

    expect(interpolateTransformValue('DIV', 4, 0, 0.5)).toBeNull();

    const smallRange = computeNumberLineRange(1, 5);
    expect(smallRange.min).toBeLessThanOrEqual(0);
    expect(smallRange.max).toBeGreaterThanOrEqual(5);
    expect(smallRange.step).toBeGreaterThan(0);

    const largeRange = computeNumberLineRange(-20, 180);
    expect(largeRange.min).toBeLessThanOrEqual(-20);
    expect(largeRange.max).toBeGreaterThanOrEqual(180);
    expect(largeRange.step).toBeGreaterThanOrEqual(10);
  });
});
