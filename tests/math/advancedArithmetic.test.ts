import { describe, expect, it } from 'vitest';
import {
  ADVANCED_OPERATORS,
  evaluateAdvancedOperation,
  getAdvancedOperator,
  isAdvancedOpId,
} from '@/math/advancedArithmetic';

describe('Núcleo matemático de potenciación, raíz, logaritmo y valor absoluto (src/math/advancedArithmetic.ts)', () => {
  it('define los 4 operadores con su aridad y etiquetas correctas', () => {
    expect(ADVANCED_OPERATORS.map((op) => op.id)).toEqual(['POW', 'ROOT', 'LOG', 'ABS']);
    expect(getAdvancedOperator('POW').arity).toBe(2);
    expect(getAdvancedOperator('ROOT').arity).toBe(2);
    expect(getAdvancedOperator('LOG').arity).toBe(2);
    expect(getAdvancedOperator('ABS').arity).toBe(1);
    expect(isAdvancedOpId('LOG')).toBe(true);
    expect(isAdvancedOpId('SIN')).toBe(false);
  });

  it('evalúa potenciación con hitos multiplicativos, exponentes negativos y restricciones en ℝ', () => {
    const cube = evaluateAdvancedOperation('POW', 2, 3);
    expect(cube.defined).toBe(true);
    expect(cube.result).toBe(8);
    expect(cube.transformKind).toBe('exp-grow');
    expect(cube.hopPoints).toEqual([1, 2, 4, 8]);

    const negExp = evaluateAdvancedOperation('POW', 2, -2);
    expect(negExp.defined).toBe(true);
    expect(negExp.result).toBe(0.25);
    expect(negExp.hopPoints).toEqual([1, 0.5, 0.25]);

    const zeroExp = evaluateAdvancedOperation('POW', 5, 0);
    expect(zeroExp.result).toBe(1);
    expect(zeroExp.transformKind).toBe('exp-unit');

    const nonReal = evaluateAdvancedOperation('POW', -4, 0.5);
    expect(nonReal.defined).toBe(false);
    expect(nonReal.transformKind).toBe('non-real');

    const zeroNeg = evaluateAdvancedOperation('POW', 0, -2);
    expect(zeroNeg.defined).toBe(false);
    expect(zeroNeg.transformKind).toBe('undefined');

    const overflow = evaluateAdvancedOperation('POW', 10, 12);
    expect(overflow.defined).toBe(false);
    expect(overflow.transformKind).toBe('overflow');
  });

  it('evalúa raíces reales (incluyendo impares negativas) y detecta raíces pares negativas fuera de ℝ', () => {
    const cbrt = evaluateAdvancedOperation('ROOT', 8, 3);
    expect(cbrt.defined).toBe(true);
    expect(cbrt.result).toBe(2);
    expect(cbrt.transformKind).toBe('root-compress');
    expect(cbrt.hopPoints).toEqual([1, 2, 4, 8]);

    const oddNeg = evaluateAdvancedOperation('ROOT', -8, 3);
    expect(oddNeg.defined).toBe(true);
    expect(oddNeg.result).toBe(-2);
    expect(oddNeg.hopPoints).toEqual([1, -2, 4, -8]);

    const evenNeg = evaluateAdvancedOperation('ROOT', -4, 2);
    expect(evenNeg.defined).toBe(false);
    expect(evenNeg.transformKind).toBe('non-real');

    const zeroIdx = evaluateAdvancedOperation('ROOT', 9, 0);
    expect(zeroIdx.defined).toBe(false);
    expect(zeroIdx.transformKind).toBe('undefined');
  });

  it('evalúa logaritmos en ℝ contando saltos multiplicativos y protege dominio inválido', () => {
    const log2 = evaluateAdvancedOperation('LOG', 8, 2);
    expect(log2.defined).toBe(true);
    expect(log2.result).toBe(3);
    expect(log2.transformKind).toBe('log-count');
    expect(log2.hopPoints).toEqual([1, 2, 4, 8]);

    const logOne = evaluateAdvancedOperation('LOG', 1, 5);
    expect(logOne.defined).toBe(true);
    expect(logOne.result).toBe(0);
    expect(logOne.transformKind).toBe('log-zero');

    const logNeg = evaluateAdvancedOperation('LOG', 0.25, 2);
    expect(logNeg.defined).toBe(true);
    expect(logNeg.result).toBe(-2);
    expect(logNeg.transformKind).toBe('log-negative');

    expect(evaluateAdvancedOperation('LOG', 0, 2).defined).toBe(false);
    expect(evaluateAdvancedOperation('LOG', -8, 2).defined).toBe(false);
    expect(evaluateAdvancedOperation('LOG', 8, 1).defined).toBe(false);
    expect(evaluateAdvancedOperation('LOG', 8, -2).defined).toBe(false);
  });

  it('evalúa valor absoluto como operador unario bloqueando b', () => {
    const absNeg = evaluateAdvancedOperation('ABS', -4.5, 9);
    expect(absNeg.defined).toBe(true);
    expect(absNeg.bLocked).toBe(true);
    expect(absNeg.result).toBe(4.5);
    expect(absNeg.transformKind).toBe('abs-reflect');
    expect(absNeg.expression).toBe('|-4.5| = 4.5');

    const absPos = evaluateAdvancedOperation('ABS', 3, 2);
    expect(absPos.result).toBe(3);
    expect(absPos.transformKind).toBe('abs-identity');

    const absZero = evaluateAdvancedOperation('ABS', 0, 2);
    expect(absZero.result).toBe(0);
    expect(absZero.transformKind).toBe('abs-zero');
  });
});
