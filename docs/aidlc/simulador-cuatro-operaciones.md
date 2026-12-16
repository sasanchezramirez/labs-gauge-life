# Especificación AI-DLC: Simulador de las Cuatro Operaciones Básicas (`1.1 Cuatro operaciones básicas`)

- **Feature:** `simulador-cuatro-operaciones`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md` (§4 Separación en 4 Capas y convención espejo `src/labs/<libro>/<capítulo>/<sección>/`)
  - `docs/ux-ui/definiciones-esteticas.md` (Tinta + Carmesí, estética plana sin contenedores visuales ni cajas anidadas)
  - `src/content/books/viendo-operadores/01-numeros/cuatro-operaciones-basicas.mdx`

---

## 1. Objetivo y Alcance

Construir el simulador interactivo de la sección **1.1 Cuatro operaciones básicas**, reutilizando la banda selectora vertical plana (`VerticalSelectorBand`) y visualizando **suma (`+`)**, **resta (`−`)**, **multiplicación (`×`)** y **división (`÷`)** como transformaciones geométricas sobre la recta numérica (desplazamiento, alargamiento, acortamiento y reflexión con negativos). Además, habilitar la sección `1.1` en el manifiesto del libro.

### Qué entra

1. **Núcleo aritmético y geométrico puro (`src/math/arithmetic.ts` + `tests/math/arithmetic.test.ts`):**
   - 100% agnóstico del DOM y del Canvas:
     - Operadores `BASIC_OPERATORS`: `ADD` (`+`), `SUB` (`−`), `MUL` (`×`), `DIV` (`÷`).
     - Acotamiento y formato limpio de operandos (`clampOperand` en `[-100, 100]`, `formatNumber` sin `-0` ni ruido de punto flotante).
     - Evaluación `evaluateBasicOperation(op, a, b)` que devuelve resultado, validez (`defined: false` para división por `0`), factor de escala/desplazamiento y clasificación geométrica exacta (`Sin desplazamiento`, `Desplazamiento a la derecha/izquierda`, `Alargamiento`, `Acortamiento`, `Reflexión`, `Reflexión + alargamiento/acortamiento`, `Colapso al origen`, `Indefinida (división por 0)`).
     - Interpolación `interpolateTransformValue(op, a, b, t)` para la animación paso a paso ($t \in [0, 1]$).
     - Cálculo automático de ventana y marcas legibles `computeNumberLineRange(a, result)` que siempre incluye `0`, `a` y el resultado con pasos limpios (`0.5`, `1`, `2`, `5`, `10`, `20`, `50`, etc.).
   - Cobertura completa en `tests/math/arithmetic.test.ts` (positivos, negativos, decimales, división por cero, clasificación geométrica, interpolación y rango de recta).
2. **Motor reutilizable (`src/engine/`):**
   - Reutilizar `CanvasSurface.ts`, `Animator.ts`, `themeTokens.ts` y `VerticalSelectorBand.ts` (plana, sin degradados).
3. **Simulador de recta numérica (`src/labs/viendo-operadores/01-numeros/cuatro-operaciones-basicas/`):**
   - `BasicOperationsLab.ts` (Canvas 2D plano y transparente, sin contenedor visual):
     - Recta numérica horizontal con origen `0` destacado, escala autoajustable y marcas calibradas en tipografía mono tabular.
     - **Cantidades desde el origen (`0`):** tanto $a$ (`[0, a]` en **Tinta `--input`** sobre la recta) como $b$ (`[0, b]` como referencia sobre el origen) nacen medidas desde `0`.
     - **Coreografía geométrica en Carmesí plano (`--output`) y modo híbrido fluido:**
       - **Suma (`+`):** el segmento rígido $b$ nace en `[0, b]`, se traslada con arco curvo hasta el extremo de $a$ y desciende sobre la recta para formar `a + b`.
       - **Resta (`−`):** el segmento $b$ gira $180^\circ$ alrededor de `0` (`-b`), se traslada hasta el extremo de $a$ y desciende sobre la recta en `a - b`.
       - **Multiplicación (`×`):** una copia de `[0, a]` se alarga, acorta o refleja sobre `0` según `b` (mostrando subdivisiones enteras cuando `2 ≤ |b| ≤ 12`) y se posa sobre la recta.
       - **División (`÷`):** el segmento `[0, a]` se divide en `|b|` tramos iguales (o se alarga si `0 < |b| < 1`, reflejándose si `b < 0`, con aviso `÷ 0 · indefinido` si `b = 0`) y la fracción resultante desciende sobre la recta.
     - **Híbrido fluido:** al cargar, cambiar de operador o pulsar `Repetir animación`, reproduce la coreografía completa desde el origen; al hacer scroll o editar `a`/`b`, interpola suavemente desde los valores anteriores (~220 ms); al arrastrar `a` directo sobre el eje, responde 1:1 al instante.
   - `BasicOperationsSimulator.astro`:
     - Leyenda abierta superior (`.sim-top-row`) con el tipo de transformación geométrica activa.
     - Fila de control abierta sin aspecto de calculadora: `[ input a ]  [ Banda selectora vertical (+ − × ÷) ]  [ input b ]`.
       - Los campos `a` y `b` aceptan escritura directa de **negativos y decimales** (p. ej. `-2.5`, `0.5`) y responden al **scroll (rueda del ratón)** sobre el campo ajustando en pasos de **`±1`** (con `preventDefault` localizado únicamente sobre el input).
       - La banda central monta `VerticalSelectorBand` en un `<canvas>` compacto (arrastre vertical, clic arriba/abajo, rueda localizada, teclado `↑`/`↓`).
     - Escena Canvas 2D sin contenedor visual (`.canvas-surface.is-frameless`) con la recta numérica.
     - Telemetría abierta (`.readout-strip` con `tabular-nums`): `Operando a`, `Operador`, `Operando b`, `Resultado`, `Transformación`.
     - Acciones discretas (`.sim-actions`): píldoras rápidas (`+`, `−`, `×`, `÷`) sincronizadas + botón **`Animar`** para reproducir la transformación paso a paso.
4. **Estilos, integración MDX y activación de `1.1`:**
   - Añadir los estilos planos del control de expresión numérica y la recta numérica en `src/styles/global.css`.
   - Insertar `<BasicOperationsSimulator />` en `src/content/books/viendo-operadores/01-numeros/cuatro-operaciones-basicas.mdx` con comentarios MDX para futura prosa.
   - Habilitar `1.1 Cuatro operaciones básicas` (`status: 'published'`, `hasSimulator: true`) en `src/data/books/viendo-operadores.ts` (dejando `1.2` y `1.3` en `draft`) y actualizar `tests/books/navigation.test.ts`.

### Qué NO entra

- Redacción de prosa extensa en `cuatro-operaciones-basicas.mdx` (solo se monta el simulador listo para que el autor redacte alrededor).
- Operaciones avanzadas (`^`, `√`, `log`, `|x|`) ni plano complejo (corresponden a `1.2` y `1.3`).
- Degradados 3D, glows neón (`shadowBlur`) o contenedores tipo tarjeta alrededor del simulador.

---

## 2. Archivos a Crear o Modificar

- **Crear:** `src/math/arithmetic.ts`
- **Crear:** `tests/math/arithmetic.test.ts`
- **Crear:** `src/labs/viendo-operadores/01-numeros/cuatro-operaciones-basicas/BasicOperationsLab.ts`
- **Crear:** `src/labs/viendo-operadores/01-numeros/cuatro-operaciones-basicas/BasicOperationsSimulator.astro`
- **Modificar:** `src/styles/global.css` — estilos planos del bloque de operandos editables con scroll y la escena de recta numérica.
- **Modificar:** `src/content/books/viendo-operadores/01-numeros/cuatro-operaciones-basicas.mdx` — insertar `<BasicOperationsSimulator />`.
- **Modificar:** `src/data/books/viendo-operadores.ts` — habilitar `1.1` (`status: 'published'`, `hasSimulator: true`).
- **Modificar:** `tests/books/navigation.test.ts` — actualizar expectativa a `4` nodos publicados (`Cap. 00` + `Cap. 01 Motivación` + `1.1`).

---

## 3. Contratos y Casos Borde

```ts
export type BasicOpId = 'ADD' | 'SUB' | 'MUL' | 'DIV';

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
```

### Casos borde contemplados

1. **División por cero (`b = 0` con `÷`):** nunca produce `Infinity` ni `NaN`; muestra `Indefinido` en telemetría y un aviso limpio en la recta numérica sin romper la escala.
2. **Entrada parcial al escribir (`"-"`, `""`, `"."`, `"-0."`):** mientras el usuario escribe un signo negativo o un decimal, el input no borra ni pelea con el cursor; aplica el valor cuando es un número válido y normaliza al perder foco (`blur`).
3. **Números negativos y decimales en scroll:** el scroll suma o resta `1` limpiamente preservando la parte decimal (ej. `0.5` → `1.5` → `0.5` → `-0.5`) y acotando a `[-100, 100]`.
4. **Escalas grandes o pequeñas (`-100 × 100` vs `1 ÷ 4`):** `computeNumberLineRange` adapta automáticamente el rango y paso de ticks para evitar etiquetas encimadas tanto en escritorio como en móvil (`< 560px`).
5. **`prefers-reduced-motion` y rendimiento en reposo:** el botón `Animar` resuelve instantáneamente si `prefers-reduced-motion: reduce` está activo; 0% CPU en reposo.

---

## 4. Criterios de Verificación

1. `ASTRO_TELEMETRY_DISABLED=1 npm run verify` pasa con `0` errores, `0` warnings y `100%` de pruebas Vitest en verde (incluyendo `tests/math/arithmetic.test.ts`).
2. `src/math/arithmetic.ts` mantiene `0` referencias a DOM (`window`, `document`) o `src/engine/`.
3. `dist/viendo-operadores/01-numeros/cuatro-operaciones-basicas/index.html` se genera correctamente con el simulador y sin las rutas `1.2` ni `1.3`.
