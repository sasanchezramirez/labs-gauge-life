# Especificación AI-DLC: Simulador Interactivo de Tuberías, Umbrales y Alarma (`0.1 Operar con bits`)

- **Feature:** `simulador-bits` (Iteración 2: alineación con la metáfora editorial de tuberías con umbral y alarma)
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md` (§4 Separación en 4 Capas)
  - `docs/ux-ui/definiciones-esteticas.md` (§5.2 Estándar de Simuladores Canvas 2D — Tinta + Carmesí, sin cajas anidadas)
  - `src/content/books/viendo-operadores/00-operando-bits/operar-con-bits.mdx`

---

## 1. Objetivo y Alcance

Actualizar el simulador interactivo de la sección **0.1 Operar con bits** para que refleje directamente la metáfora de la prosa: **dos tuberías con flujo continuo de agua y un umbral** ($A$ y $B$), la **banda selectora vertical 3D** de operadores lógicos reutilizable (`AND`, `OR`, `XOR`, `NOT`), y una **alarma de salida** que se enciende (`1`) o apaga (`0`) según el operador seleccionado.

### Qué entra

1. **Núcleo lógico y umbral puro (`src/math/logic.ts` + `tests/math/logic.test.ts`):**
   - Mantener intactos los 4 operadores (`AND`, `OR`, `XOR`, `NOT`), tablas de verdad y formateo de expresiones.
   - Añadir funciones puras (0 DOM) de binarización por umbral:
     - `DEFAULT_FLOW_THRESHOLD = 0.6` (`60%`).
     - `clampFlow(level: number): number` acotado a `[0, 1]`.
     - `binarizeFlow(level: number, threshold?: number): Bit` (`1` si `level >= threshold`, `0` en caso contrario).
   - Cubrir con pruebas unitarias en `tests/math/logic.test.ts` los límites exactos del umbral y el acotamiento.
2. **Motor gráfico compartido (`src/engine/`):**
   - Reutilizar sin cambios estructurales `CanvasSurface.ts`, `Animator.ts`, `themeTokens.ts` y `VerticalSelectorBand.ts`.
3. **Simulador Canvas 2D (`src/labs/viendo-operadores/00-operando-bits/operar-con-bits/BitLogicLab.ts`):**
   - Composición horizontal sobre lienzo transparente sin contenedor visual (`.canvas-surface.is-frameless`, directo sobre `--bg`):
     `[ Tubería A ]  [ Banda selectora vertical 3D ]  [ Tubería B ]  [ = ]  [ Alarma ]`
   - **Tuberías $A$ y $B$ (flujo continuo → bit por umbral):**
     - Silueta arquitectónica limpia de tubería vertical con bridas discretas y columna de agua continua de `0%` a `100%`.
     - Línea horizontal discontinua de **umbral** al `60%` con marca lateral (cambia a `--output` cuando el flujo lo alcanza o supera).
     - **Arrastre vertical directo (`PointerEvent`):** permite subir y bajar el nivel de agua de forma continua (`0%–100%`), disparando el cambio `0 ↔ 1` en el instante exacto en que el menisco cruza el umbral.
     - **Clic rápido sin arrastre:** alterna suavemente entre un nivel bajo (`28%`, bit `0`) y un nivel alto sobre el umbral (`82%`, bit `1`).
     - **Rueda de ratón sobre la tubería:** ajusta el flujo en pasos finos sin capturar el scroll de la página fuera de ella.
     - **Teclado (`A`/`1` y `B`/`2`):** alterna $A$ y $B$ a través del umbral (`↑`/`↓` siguen controlando `VerticalSelectorBand`).
     - **Modo `NOT` (operador unario):** la Tubería $B$ queda bloqueada visualmente (atenuada, candado geométrico y etiqueta `BLOQUEADA`), ignora interacciones y conserva silenciosamente su nivel `flowB` para cuando el usuario vuelva a `AND`, `OR` o `XOR`.
   - **Alarma de salida (tras el signo `=`):**
     - Baliza/alarma minimalista en estilo editorial **Tinta + Carmesí**:
       - **Apagada (`0`):** cúpula en trazo grafito mate sin relleno sobre base neutra, etiqueta `0 · APAGADA`.
       - **Encendida (`1`):** cúpula plana rellena en **Carmesí (`--output`)** con ondas geométricas discretas alrededor (sin brillo vítreo ni `shadowBlur` neón), etiqueta `1 · ENCENDIDA`.
4. **Componente UI abierto (`src/labs/viendo-operadores/00-operando-bits/operar-con-bits/BitLogicSimulator.astro`) y estilos (`src/styles/global.css`):**
   - Leyenda abierta superior (`.sim-top-row`) alineada a tuberías/umbral/alarma + aviso discreto `NOT activo · B bloqueada`.
   - Escena Canvas sin tarjeta envolvente (`.is-frameless`) y sin textos de pista redundantes.
   - Telemetría abierta (`.readout-strip` con `tabular-nums`):
     - `Tubería A` (`82% → 1`)
     - `Operador` (`AND (∧)`)
     - `Tubería B` (`28% → 0` o `Bloqueada`)
     - `Alarma` (`1 · Encendida` en `--output` o `0 · Apagada`)
     - `Expresión` (`1 ∧ 0 = 0`)
   - Píldoras rápidas (`AND`, `OR`, `XOR`, `NOT`) sincronizadas con la banda 3D + desplegable abierto `Tabla de verdad` (`.lab-open`) resaltando la fila activa.

### Qué NO entra

- No se modifica la prosa editorial de `operar-con-bits.mdx` (ya quedó formateada).
- No se introducen librerías externas, animaciones continuas con consumo de CPU en reposo ni efectos glow neón (`shadowBlur`).
- No se agrega un control separado para mover el umbral (el umbral se fija de forma clara y visible en `60%` para mantener el simulador enfocado en *continuo → binario → operador*).

---

## 2. Archivos a Modificar

- **Modificar:** `src/math/logic.ts` — añadir `DEFAULT_FLOW_THRESHOLD`, `clampFlow` y `binarizeFlow`.
- **Modificar:** `tests/math/logic.test.ts` — pruebas unitarias de binarización por umbral y acotamiento.
- **Modificar:** `src/labs/viendo-operadores/00-operando-bits/operar-con-bits/BitLogicLab.ts` — reemplazar dibujo/interacción de semáforos por tuberías con flujo continuo + umbral y baliza/alarma Carmesí.
- **Modificar:** `src/labs/viendo-operadores/00-operando-bits/operar-con-bits/BitLogicSimulator.astro` — actualizar leyenda, telemetría (`Tubería A`, `Tubería B`, `Alarma`) y etiquetas accesibles.
- **Modificar:** `src/styles/global.css` — sustituir indicadores `.leg-bit` por indicadores limpios de flujo/umbral/alarma en la leyenda abierta.

---

## 3. Contratos y Casos Borde

### 3.1 Extensiones en `src/math/logic.ts`

```ts
export const DEFAULT_FLOW_THRESHOLD = 0.6;
export function clampFlow(level: number): number;
export function binarizeFlow(level: number, threshold?: number): Bit;
```

### 3.2 Snapshot del simulador (`BitLogicLab.ts`)

```ts
export interface BitLogicSnapshot {
  a: Bit;
  b: Bit;
  flowA: number; // [0, 1]
  flowB: number; // [0, 1]
  threshold: number; // 0.6
  operator: LogicOperatorDef;
  output: Bit;
  bLocked: boolean;
  expression: string;
}
```

### 3.3 Casos borde contemplados

1. **Cruce exacto del umbral (`level === 0.60`):** `binarizeFlow(0.6, 0.6)` evalúa a `1` (umbral alcanzado/superado) y `0.599` evalúa a `0`, garantizando estados mutuamente excluyentes y exhaustivos.
2. **Conservación del nivel de `B` bajo `NOT`:** al seleccionar `NOT`, `flowB` no se pierde ni se reinicia; al volver a `AND`/`OR`/`XOR`, la tubería `B` reaparece exactamente en su nivel previo.
3. **Interacción táctil y en pantallas estrechas (`< 560px`):** las tuberías, la banda selectora y la alarma escalan proporcionalmente sin recortes; arrastrar una tubería captura el puntero (`setPointerCapture`) para evitar saltos fuera de la columna.
4. **Tema Claro y Oscuro + `prefers-reduced-motion`:** las paredes de la tubería, el nivel de agua, el umbral y la baliza Carmesí mantienen alto contraste sobre `--bg: #F7F6F2` y `#121315`, y los saltos por clic se resuelven al instante si `prefers-reduced-motion` está activo.
5. **Rendimiento en reposo:** 0% CPU cuando no hay arrastre ni animación puntual activa.

---

## 4. Criterios de Verificación

1. `ASTRO_TELEMETRY_DISABLED=1 npm run verify` pasa con `0` errores, `0` warnings y `100%` de pruebas Vitest en verde (incluyendo los nuevos tests de umbral).
2. `src/math/logic.ts` mantiene `0` dependencias del DOM o de `src/engine/`.
3. El HTML compilado en `dist/viendo-operadores/00-operando-bits/operar-con-bits/index.html` refleja la leyenda y telemetría de `Tubería A`, `Tubería B` y `Alarma` sin contenedor visual ni pistas redundantes.
