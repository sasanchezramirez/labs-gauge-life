# Definiciones Estéticas y de UX/UI — `labs.gaugelife.me`

Documento maestro de diseño para **Atlas de Operadores** (`labs.gaugelife.me`), un libro web interactivo (_explorable explanation_) 100% estático enfocado en la progresión visual de los operadores matemáticos —desde $\mathbb{R}$ hasta mecánica cuántica y teoría de norma—.

> **Prototipo vivo de referencia:** [`./index.html`](./index.html)  
> Maqueta autocontenida (HTML + CSS + Vanilla JS + Canvas 2D) aplicando estas definiciones sobre la **Sección 2.1: El operador diferencial $D = d/dx$**.

---

## 1. Visión y Principios de Diseño

### Relación con `gaugelife.me` ("primos, no gemelos")

El laboratorio no busca clonar la estética editorial de blog del portafolio principal, sino heredar sus gestos de identidad más reconocibles adaptados a un instrumento de lectura y simulación científica:

- **Parentesco explícito:** enlace discreto de retorno (`← gaugelife.me`), textura de grano físico (`.surface-grain`), cabecera en dos niveles y portada dividida `7fr / 5fr` con filete vertical de `1px`.
- **Evolución funcional:** prosa en sans-serif técnica para comodidad en lectura larga junto a controles precisos de inspiración industrial (Braun / Leica / instrumentación científica).

### Reglas irrenunciables

1. **Integración narrativa:** los simuladores pertenecen a la columna de lectura; nunca deben percibirse como apps incrustadas a la fuerza.
2. **Cero clichés de "dark mode IA":** prohibidos los _glows_ neón (`shadowBlur`), el _glassmorphism_ en paneles de contenido y los fondos azul-pizarra tipo Tailwind Slate. El contraste en modo oscuro proviene de líneas nítidas de `1px`, carbón neutro mate y jerarquía tipográfica.
3. **Color semántico consistente:** el objeto de entrada y el resultado del operador se distinguen siempre con la misma codificación en prosa, ecuaciones, esquemas, Canvas y telemetría.
4. **Rigor numérico sin saltos visuales:** todas las lecturas dinámicas utilizan `font-variant-numeric: tabular-nums`.
5. **Serenidad y paridad mobile:** los elementos identitarios no deben competir por la atención periférica al estudiar una gráfica ni romperse en pantallas pequeñas.

---

## 2. Sistema de Color — Paleta A: Grafito + Naranja Internacional

Un único sistema visual con dos modos de iluminación controlados mediante `data-mode="light"` (**Claro**) y `data-mode="dark"` (**Grafito**), persistidos en `localStorage` (`gl_labs_mode`), con detección inicial de `prefers-color-scheme` y atajo de teclado `T`.

### Tokens CSS

| Rol                 | Token CSS         | Modo Claro (`light`) | Modo Grafito (`dark`) | Uso principal                           |
| :------------------ | :---------------- | :------------------- | :-------------------- | :-------------------------------------- |
| Fondo base          | `--bg`            | `#F2F2EF`            | `#141516`             | Lienzo general de la página             |
| Fondo secundario    | `--bg-subtle`     | `#E8E8E3`            | `#1B1C1E`             | Cajón Laboratorio, fondos de pistas     |
| Superficie primaria | `--surface`       | `#FCFCFA`            | `#1D1E21`             | Widgets, ecuaciones, drawer del índice  |
| Superficie alterna  | `--surface-alt`   | `#F6F6F3`            | `#18191B`             | Cabeceras de paneles, sliders           |
| Fondo de gráfica    | `--canvas-bg`     | `#FAFAF8`            | `#151618`             | Área de renderizado Canvas 2D           |
| Borde estándar      | `--border`        | `#D4D4CE`            | `#2C2E33`             | Filetes, divisores de `1px`             |
| Borde enfatizado    | `--border-strong` | `#A5A6A0`            | `#464952`             | Contornos de controles e instrumentos   |
| Línea capilar       | `--hairline`      | `#E2E2DC`            | `#232529`             | Separadores internos sutiles            |
| Texto principal     | `--text`          | `#16181C`            | `#EAE8E3`             | Títulos, valores activos                |
| Texto de lectura    | `--text-body`     | `#24272E`            | `#D2D0CB`             | Párrafos (suavizado para evitar fatiga) |
| Texto secundario    | `--text-muted`    | `#565B64`            | `#9B9C9A`             | Subtítulos, pies de figura, metadatos   |
| Texto tenue         | `--text-faint`    | `#848992`            | `#6D7075`             | Etiquetas de ejes, atajos, códigos      |

### Semántica del Operador

| Rol semántico           | Token CSS  | Claro (`light`) | Grafito (`dark`) | Significado en el libro                                                        |
| :---------------------- | :--------- | :-------------- | :--------------- | :----------------------------------------------------------------------------- |
| **Entrada**             | `--input`  | `#1C2026`       | `#E6E4DF`        | Objeto original ($x$, $f(x)$, $\phi$, $\psi$)                                  |
| **Operador / Salida**   | `--output` | `#E84C1E`       | `#F26430`        | Operador activo ($D$, $\nabla$, $\hat{H}$), resultado y controles interactivos |
| **Canal auxiliar**      | `--aux`    | `#1E5AA8`       | `#6E9EF2`        | Segunda derivada ($D^2f$), `Lupa 6×`, componente imaginaria o fase auxiliar    |
| **Aproximación / Guía** | `--secant` | `#69717E`       | `#8E929A`        | Recta secante, construcciones geométricas intermedias                          |
| **Convergencia / OK**   | `--ok`     | `#1D7A4F`       | `#4DB883`        | Error por debajo del umbral de convergencia                                    |

---

## 3. Tipografía Híbrida Científica

Se combina la legibilidad moderna de una sans técnica en prosa con el rigor visual de la serif cursiva reservada estrictamente para símbolos matemáticos y una monoespaciada tabular para datos.

| Rol                       | Familia                 | Pesos         | Tamaño / Ritmo                                          |
| :------------------------ | :---------------------- | :------------ | :------------------------------------------------------ |
| **Display y títulos**     | `Space Grotesk`         | 500, 600, 700 | H1 `clamp(1.95rem, 4.2vw, 2.5rem)`, tracking `-0.028em` |
| **Prosa narrativa**       | `IBM Plex Sans`         | 400, 500, 600 | `16.5px`, `line-height: 1.68`                           |
| **Símbolos y ecuaciones** | `Newsreader` _(italic)_ | 400, 500      | `1.12em` inline; `1.26em` en bloque de ecuación         |
| **Datos, UI y ejes**      | `JetBrains Mono`        | 400, 500, 600 | `9.5px–15px` con `font-variant-numeric: tabular-nums`   |

---

## 4. Textura, Profundidad e Identidad Visual

### Tactilidad sin ruido

- **Grano de superficie (`.surface-grain`):** capa fija `pointer-events: none` con filtro SVG `feTurbulence` (`baseFrequency="0.82"`, `numOctaves="3"`) al `2.8%` de opacidad en Claro y `3.6%` en Grafito. Elimina la sensación de pantalla plana sintética.
- **Marco arquitectónico exterior (solo desktop ancho):** dos líneas verticales tenues flanqueando la columna de lectura y arcos hiperbólicos estáticos (`cosh`/`sinh`) al `~5.5%` de opacidad en las esquinas exteriores.

### Emblema de Identidad: El Disco Hiperbólico de Poincaré ($\mathbb{D}$)

Vive en la columna derecha de la portada dividida del capítulo (`7fr / 5fr` con filete vertical de `1px`, y apilado bajo el título en `< 720px`).

- **Por qué se eligió frente a alternativas evaluadas** (pozo cuántico lateral fijo, banda crítica $\zeta(s)$ en márgenes, interferómetro lateral):
  1. **Puente directo con `gaugelife.me`:** espeja la gramática del diagrama polar `φ₀–φ₃`, creando reconocimiento inmediato de autoría.
  2. **Cero distracción:** es **sereno** (no reacciona ni vibra mientras el lector usa el simulador) y sale del viewport al hacer scroll hacia el cuerpo del capítulo.
  3. **100% efectivo en mobile:** conserva toda su identidad sin depender de márgenes laterales anchos.
- **4 firmas geométricas por bloque temático del libro** (nodos en el horizonte $\partial\mathbb{D}$):
  - **`ℝ` (Escalares):** simetrías y traslaciones hiperbólicas.
  - **`D` (Cálculo):** cáustica óptica de 13 rayos convergiendo hacia el horizonte.
  - **`∇` (Campos):** geodésicas de flujo de gradiente y lazo rotacional.
  - **`Ĥ` (Cuántica y Teoría de Norma):** frentes de onda en interferencia de fase.

---

## 5. Layout y Arquitectura de Navegación Escalable

Pensada para crecer sin fricción desde 4 capítulos hasta 50+ secciones manteniendo intacta la columna de lectura centrada (`max-width: 724px`).

### Cabecera en dos niveles (`.site-header`)

1. **Nivel superior:** marca `labs.gaugelife.me`, retorno `← gaugelife.me` y selector `Claro / Grafito`.
2. **Sub-barra de ubicación:** botón **`☰ Índice`** (atajos `I` o `⌘K`/`Ctrl+K`), breadcrumb escalable (`Cap. 02 · Operadores sobre funciones › 2.1 Operador diferencial D`), contador global de progreso (`04 / 20`) y **barra de progreso de lectura de `2px`** en naranja internacional en el borde inferior.

### Drawer lateral de Índice (`.toc-drawer`)

- **Colapsado por defecto** para preservar el enfoque de lectura y el centrado óptico.
- **Ancho:** `312px` (`min(312px, 88vw)` en mobile), borde sólido de `1px`.
- **Estructura de fuente única (`BOOK_TOC`):** `Partes → Capítulos (acordeón con símbolo matemático) → Secciones`.
- **Capacidades:**
  - Filtro instantáneo por título, número o símbolo matemático.
  - Indicador discreto de secciones visitadas y barra de progreso acumulada en el pie.
  - **Botón Fijar (_Pin_) en desktop ancho (`≥ 1260px`):** permite anclar el índice a la izquierda desplazando suavemente la columna (`padding-left: 312px`), persistido en `localStorage` (`gl_labs_toc_pinned`).
  - **Navegación lineal al pie:** enlaces claros `← Sección anterior` / `Siguiente sección →` al final de cada lectura.
- **Criterio de granularidad:** 1 concepto central (1–2 simuladores enfocados) por página/sección.

---

## 6. Estándar para Widgets Interactivos (Canvas 2D)

Todos los simuladores del libro comparten la misma anatomía de instrumento (`border-radius: 3px`, borde `1px solid var(--border-strong)`):

1. **Barra de transformación del operador:** esquema unificado `Entrada ──▶ [ Operador ] ──▶ Salida` + estado de tope magnético (`SNAP`) y código de figura (`FIG 02.1`).
2. **Lienzo Canvas 2D HiDPI:**
   - Escalado automático mediante `window.devicePixelRatio` y `ResizeObserver`.
   - Planos sincronizados (entrada arriba / salida abajo) unidos por una línea vertical discontinua en la coordenada activa.
   - Retícula de calibración ($\pi/8$) y cruces de registro ópticas (`+`) en las 4 esquinas.
   - **Manipulación directa (`PointerEvent`):** arrastrar sobre los puntos del lienzo con topes magnéticos suaves (_detents_) en puntos notables (`±π/2, 0, ±π`).
   - **Herramienta óptica contextual:** botón `Lupa 6×` para inspeccionar linealidad local alrededor de $x_0$.
3. **Banda de telemetría:** celdas delimitadas por `1px`, micro-etiquetas uppercase y valores `tabular-nums`.
4. **Controles táctiles tipo instrumento:** sliders con regla graduada (_vernier_) y fader rectangular en `--output` con muesca central de alto contraste, más botón de animación suave (`▶ h → 0`).
5. **Presets y Modo Laboratorio:**
   - Preajustes segmentados rápidos + disparadores interactivos inline dentro de la narrativa.
   - Cajón desplegable **Laboratorio** (cerrado por defecto) para explorar funciones alternativas, esquemas numéricos ($\mathcal{O}(h)$ vs. $\mathcal{O}(h^2)$) y capas geométricas avanzadas ($D^2f$) sin sobrecargar la primera lectura.

---

## 7. Guía de Implementación Estática Recomendada

Al pasar del prototipo [`./index.html`](./index.html) al sitio multipágina de `labs.gaugelife.me`:

- **Generador estático:** Astro (o Vite MPA) con salida 100% estática y cero runtime innecesario en el texto.
- **Fuente única de navegación (`src/data/book.ts`):** alimenta automáticamente el Drawer del Índice, el breadcrumb superior y los enlaces `Anterior / Siguiente`.
- **Primitivas compartidas de visualización:** abstraer un mini-módulo interno en TypeScript (`Plot2D`, `VernierSlider`, `OperatorPipeline`, `ReadoutGrid`, `HyperbolicEmblem`) reutilizable a lo largo de todos los capítulos.
