# Especificación AI-DLC: Simulador de Potenciación, Raíz, Logaritmo y Valor Absoluto (`1.2 Otras operaciones básicas`)

- **Feature:** `simulador-otras-operaciones`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md` (§4 Separación en 4 Capas y convención espejo `src/labs/<libro>/<capítulo>/<sección>/`)
  - `docs/ux-ui/definiciones-esteticas.md` (Tinta + Carmesí, estética plana sin contenedores visuales ni degradados)
  - `docs/aidlc/simulador-cuatro-operaciones.md` (lenguaje visual e interacción compartidos con `1.1`)
  - `src/content/books/viendo-operadores/01-numeros/otras-operaciones-basicas.mdx`

---

## 1. Objetivo y Alcance

Replicar el lenguaje visual e interactivo del simulador de `1.1` (recta numérica plana sin contenedor, banda selectora vertical reutilizable, operandos editables con scroll `±1`, botón **Play `▶`** dentro de la esquina superior izquierda del lienzo y animación híbrida fluida) para visualizar **Potenciación (`^`)**, **Raíz (`√`)**, **Logaritmo (`log`)** y **Valor absoluto (`|a|`)** como transformaciones geométricas sobre la recta real $\mathbb{R}$, y activar la sección `1.2` en el manifiesto del libro.

### Qué entra

1. **Núcleo matemático puro (`src/math/advancedArithmetic.ts` + `tests/math/advancedArithmetic.test.ts`):**
   - 100% agnóstico del DOM y del Canvas:
     - Operadores `ADVANCED_OPERATORS`:
       - `POW` (`^`, aridad `2`): izquierda = `base (a)`, derecha = `exponente (b)` → $a^b$.
       - `ROOT` (`√`, aridad `2`): izquierda = `radicando (a)`, derecha = `índice (b)` → $\sqrt[b]{a}$.
       - `LOG` (`log`, aridad `2`): izquierda = `argumento (a)`, derecha = `base (b)` → $\log_b(a)$.
       - `ABS` (`|a|`, aridad `1`): izquierda = `valor (a)`, derecha = `bloqueado` → $|a|$.
     - Evaluación segura `evaluateAdvancedOperation(op, a, b)` con:
       - Dominio real riguroso: detecta raíces pares de negativos y bases negativas con exponente fraccionario (`No real en ℝ`), `0` con exponente negativo, índice `0`, logaritmos con `a ≤ 0`, `b ≤ 0` o `b = 1` (`Indefinido en ℝ`), y desbordamientos visuales (`|res| > 100 000`).
       - Raíces impares reales de negativos (ej. $\sqrt[3]{-8} = -2$).
       - Cálculo de hitos multiplicativos `hopPoints` desde `1` para visualizar los saltos iterados en `^`, `√` y `log`.
       - Clasificación geométrica (`Crecimiento exponencial`, `Decaimiento exponencial`, `Contracción por raíz`, `Conteo de saltos multiplicativos`, `Reflexión al semieje positivo`, etc.) y formato legible de expresión (`2^3 = 8`, `³√8 = 2`, `log₂(8) = 3`, `|-4| = 4`).
   - Suite de pruebas unitarias completa en `tests/math/advancedArithmetic.test.ts`.
2. **Motor compartido (`src/engine/`):**
   - Reutilizar directamente `CanvasSurface.ts`, `Animator.ts`, `themeTokens.ts` y `VerticalSelectorBand.ts` (plana).
3. **Simulador Canvas 2D (`src/labs/viendo-operadores/01-numeros/otras-operaciones-basicas/`):**
   - `AdvancedOperationsLab.ts` (recta numérica plana, transparente y sin contenedor visual):
     - **Potenciación (`^`):** reincorporación discreta del segmento base mediante giros rotacionales de $180^\circ$ sobre su ancla (el extremo actual en cada instante: $1 \to 2 \to 4 \to 8$ en $2^3$), mostrando el pivote y la trayectoria punteada antes del descenso final sobre la recta.
     - **Raíz (`√`):** devuelve en sentido inverso los mapeos rotacionales de la potenciación ($0 \to \pi$ sobre cada ancla desde $a$ hacia atrás: $8 \to 4 \to 2$ en $\sqrt[3]{8}$, o $9 \to 6 \to 3$ en $\sqrt[2]{9}$) hasta aislar el factor base $[0, r]$ y depositarlo sobre la recta numérica.
     - **Logaritmo (`log`):** ejecuta las mismas rondas rotacionales de factor $b$ desde $1$ hasta alcanzar la meta $a$ (`#1`, `#2`, `#3`…), mientras una barra contadora en Carmesí acumula $+1$ por cada ronda completada y desciende a $[0, \log_b(a)]$ sobre la recta numérica.
     - **Valor absoluto (`|a|`):** muestra `[0, a]` en Tinta; si `a < 0`, eleva una copia Carmesí, la pliega $180^\circ$ alrededor de `0` hacia el semieje positivo y la deposita en `[0, |a|]` (si `a ≥ 0`, resalta la distancia intacta al origen).
     - **Modo híbrido fluido:** coreografía completa al abrir, cambiar de operador o pulsar **Play (`▶`)**; interpolación suave (~220 ms) al hacer scroll o escribir en `a`/`b`; seguimiento instantáneo 1:1 al arrastrar `a` sobre la recta.
     - **Casos fuera de $\mathbb{R}$ / indefinidos:** badge plano en Carmesí sobre `0` (`No real en ℝ` / `Indefinido en ℝ` / `Fuera de escala`) sin `NaN` ni cortes de escala.
   - `AdvancedOperationsSimulator.astro`:
     - Admite modo de operador fijo (`operator="ABS" | "POW" | "ROOT" | "LOG"`) para desplegar **4 simuladores independientes paso a paso** a lo largo de `otras-operaciones-basicas.mdx` (Valor absoluto, Potenciación, Radicación y Logaritmo), eliminando controles redundantes en cada bloque: `| [ a ] |` para Valor absoluto, `[ a ] [ símbolo plano ] [ b ]` para Potenciación, Radicación y Logaritmo, y disparo automático de la coreografía mediante `IntersectionObserver` al entrar cada bloque en pantalla.
     - Botón circular **Play (`▶`)** ubicado dentro de la esquina superior izquierda de cada lienzo (`.sim-play-btn.is-canvas-overlay`) y telemetría abierta (`.readout-strip` con `tabular-nums`).
4. **Estilos, integración MDX y activación de `1.2`:**
   - Añadir estilo discreto de operando bloqueado (`.num-operand-wrap.is-locked`) en `src/styles/global.css`.
   - Insertar `<AdvancedOperationsSimulator />` en `src/content/books/viendo-operadores/01-numeros/otras-operaciones-basicas.mdx`.
   - Activar `1.2 Otras operaciones básicas` (`status: 'published'`, `hasSimulator: true`) en `src/data/books/viendo-operadores.ts` (dejando `1.3` en `draft`) y actualizar `tests/books/navigation.test.ts`.

### Qué NO entra

- Redacción de prosa extensa en `otras-operaciones-basicas.mdx`.
- Evaluación en números complejos $\mathbb{C}$ (se reserva intencionalmente para la sección `1.3 Operar imaginarios`; aquí las raíces pares de negativos reportan `No real en ℝ`).
- Degradados 3D, `shadowBlur` neón o contenedores visuales alrededor del lienzo.

---

## 2. Archivos a Crear o Modificar

- **Crear:** `src/math/advancedArithmetic.ts`
- **Crear:** `tests/math/advancedArithmetic.test.ts`
- **Crear:** `src/labs/viendo-operadores/01-numeros/otras-operaciones-basicas/AdvancedOperationsLab.ts`
- **Crear:** `src/labs/viendo-operadores/01-numeros/otras-operaciones-basicas/AdvancedOperationsSimulator.astro`
- **Modificar:** `src/styles/global.css` — estilo para operando bloqueado `.num-operand-wrap.is-locked`.
- **Modificar:** `src/content/books/viendo-operadores/01-numeros/otras-operaciones-basicas.mdx` — insertar `<AdvancedOperationsSimulator />`.
- **Modificar:** `src/data/books/viendo-operadores.ts` — activar `1.2` (`status: 'published'`, `hasSimulator: true`).
- **Modificar:** `tests/books/navigation.test.ts` — actualizar expectativa a `5` nodos publicados (`Cap. 00` + `Cap. 01` hasta `1.2`).

---

## 3. Casos Borde Contemplados

1. **Bloqueo de `b` en `|a|`:** deshabilita el input `b` y su rueda de scroll, muestra `Bloqueado` en telemetría y conserva en silencio el valor previo de `b` para al volver a `^`, `√` o `log`.
2. **Raíces pares de negativos (`²√(-4)`) y exponentes fraccionarios de negativos (`(-4)^0.5`):** reportan `No real en ℝ` sin `NaN`, mientras raíces impares (`³√(-8)`) sí devuelven `-2`.
3. **Logaritmos fuera de dominio (`log₂(0)`, `log₂(-4)`, `log₁(8)`, `log₋₂(8)`):** reportan `Indefinido en ℝ` con aviso limpio.
4. **Crecimiento explosivo (`10^20`):** detecta desbordamiento visual (`|resultado| > 100 000`) antes de romper la recta numérica.
5. **Escritura parcial (`"-"`, `"0."`, coma decimal `,`) y `prefers-reduced-motion`:** manejo idéntico al simulador `1.1`.

---

## 4. Criterios de Verificación

1. `ASTRO_TELEMETRY_DISABLED=1 npm run check && npm run test && ASTRO_TELEMETRY_DISABLED=1 npm run build` pasa con `0` errores, `0` warnings y `100%` de pruebas Vitest en verde (incluyendo `tests/math/advancedArithmetic.test.ts`).
2. `src/math/advancedArithmetic.ts` mantiene `0` dependencias del DOM ni de `src/engine/`.
3. `dist/viendo-operadores/01-numeros/otras-operaciones-basicas/index.html` se compila correctamente y `1.3` permanece oculta en `draft`.
