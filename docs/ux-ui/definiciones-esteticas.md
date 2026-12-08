# Definiciones Estéticas y de UX/UI — `labs.gaugelife.me`

Documento maestro de diseño para los libros web interactivos (*explorable explanations*) de **`labs.gaugelife.me`**. Define el sistema visual, tipográfico, cromático y de interacción para todos los volúmenes de la plataforma.

> **Prototipo interactivo de referencia:** [`./propuesta-glass-material.html`](./propuesta-glass-material.html) *(seleccionar paleta 3 · Carmesí en la cápsula superior o con tecla `3`)*  
> *(El prototipo anterior de dirección industrial se conserva únicamente como archivo histórico en [`./index.html`](./index.html)).*

---

## 1. Visión y Principios de Diseño

### Dirección estética: **Material 3 Tonal × iOS Liquid Glass Selectivo**
Se abandona la estética "datasheet técnico / osciloscopio industrial" (bordes de `1px` por todas partes, esquinas rectas, etiquetas en mayúsculas monoespaciadas) en favor de un lenguaje **contemporáneo, sereno, táctil y respirable**, pensado para lectura profunda con simuladores integrados de forma orgánica.

### Relación con `gaugelife.me`
- Parentesco sutil de autoría sin clonar el portafolio principal: enlace discreto `← gaugelife.me` en el índice, lectura calmada y evolución del diagrama polar de `gaugelife.me` hacia un **medallón óptico circular de cristal** con el Disco Hiperbólico $\mathbb{D}$ en la portada de cada capítulo.

### Reglas anti-"UI generada por IA"
1. **Cero cajas anidadas (*no bento-boxitis*):** no encerrar ecuaciones en tarjetas, no envolver cada lectura numérica en mini-cards, no meter los sliders ni el reproductor de video dentro de contenedores redundantes y no usar tarjetas pesadas en el footer.
2. **Regla estricta de materiales (Apple HIG + Material 3):** el **Liquid Glass** se reserva *exclusivamente* para la capa flotante de navegación y controles táctiles (cápsula superior, hoja flotante de índice, medallón óptico del Hero, botón Play del video y perilla de los sliders). Todo el contenido de lectura vive sobre un lienzo mate limpio.
3. **Cero artificios neón:** prohibidos los *glows* (`shadowBlur`), los fondos azul-pizarra tipo Tailwind Slate, los degradados violetas/cian y los badges decorativos con emojis.
4. **Un solo acento en la interfaz:** jerarquía limpia tipo libro impreso a dos tintas (tinta neutra + Carmesí), reservando un color auxiliar *exclusivamente* dentro del Canvas cuando la matemática exige una tercera curva.
5. **Rigor numérico sin saltos:** todas las lecturas dinámicas utilizan `font-variant-numeric: tabular-nums`.

---

## 2. Sistema de Color — **Tinta + Carmesí** (Claro / Oscuro)

Un único sistema cromático con dos modos controlados mediante `data-mode="light"` (**Claro**) y `data-mode="dark"` (**Oscuro**), persistidos en `localStorage` (`gl_labs_mode`), respetando inicialmente `prefers-color-scheme` y con atajo de teclado `T`.

### 2.1 Superficies, Tintas y Divisores

| Rol | Token CSS | Claro (`light` · Cerámica cálida) | Oscuro (`dark` · Obsidiana cálida) | Uso |
| :--- | :--- | :--- | :--- | :--- |
| Fondo de página | `--bg` | `#F7F6F2` | `#121315` | Lienzo principal de lectura |
| Superficie tonal | `--surface-tint` | `#EFECE6` | `#1B1D21` | Píldoras sutiles, hovers, pistas de controles |
| Superficie elevada | `--surface` | `#FFFFFF` | `#22252B` | Botones activos en cristal, inputs con foco |
| Pista de slider | `--track` | `#E4E1D9` | `#2B2F36` | Carril inactivo de sliders |
| Fondo de gráfica | `--plot-bg` | `#FFFFFF` | `#17191D` | Superficie única del Canvas 2D y marco de video |
| Tinta primaria | `--text` | `#18191C` | `#F2F1EC` | Títulos, valores activos, acciones principales |
| Texto de lectura | `--text-body` | `#33363D` | `#CFD1D6` | Prosa narrativa (contraste suavizado sin fatiga) |
| Texto secundario | `--text-muted` | `#6C707A` | `#8E929C` | Subtítulos, leyendas, timestamps, notas |
| Texto tenue | `--text-faint` | `#969BA5` | `#626670` | Etiquetas de ejes, marcas de escala, pie |
| Divisor sutil | `--rule` | `rgba(24, 25, 28, 0.085)` | `rgba(255, 255, 255, 0.075)` | Filetes horizontales, contorno suave del Canvas |
| Divisor medio | `--rule-strong` | `rgba(24, 25, 28, 0.14)` | `rgba(255, 255, 255, 0.13)` | Marcadores de progreso y separaciones clave |

### 2.2 Semántica del Operador — Tinta + Carmesí (1 acento principal)

| Rol semántico | Token CSS | Claro (`light`) | Oscuro (`dark`) | Uso estricto |
| :--- | :--- | :--- | :--- | :--- |
| **Entrada** | `--input` | `#23252A` | `#E5E3DD` | Objeto original ($x$, $f(x)$, $\phi$, $\psi$) |
| Tinte de entrada | `--input-tint` | `rgba(35, 37, 42, 0.07)` | `rgba(229, 227, 221, 0.10)` | Subrayado suave en prosa y relleno sutil en Canvas |
| **Operador / Salida / Acento UI** | `--output` | `#B52945` | `#EC6B82` | Resultado del operador ($Df$, $\nabla$, $\hat{H}$), barra de progreso, estado activo del índice y controles activos |
| Tinte de acento | `--output-tint` | `rgba(181, 41, 69, 0.095)` | `rgba(236, 107, 130, 0.15)` | Pill activo en índice, disparadores inline, relleno de área |
| Contraste sobre acento | `--output-contrast` | `#FFFFFF` | `#181012` | Texto o iconos montados sobre fondo `--output` |
| **Canal auxiliar (solo Canvas)** | `--aux` | `#2B7059` | `#6AC2A3` | Reservado para terceras curvas ($D^2f$, $\text{Im}(\psi)$) y borde de `Lupa 6×` |
| **Convergencia / OK** | `--ok` | `#2B7059` | `#6AC2A3` | Lectura de error cuando converge al límite |
| **Aproximación / Guía** | `--secant` | `#7D828D` | `#9499A4` | Recta secante y líneas de construcción geométrica |

> **Criterio de dosificación del Carmesí:** al ser un granate/carmesí de carácter editorial, debe usarse con moderación para no transmitir sensación de "alerta/error". En lectura de error numérico, el estado convergido utiliza `--ok` (verde bosque/salvia) en lugar de carmesí.

### 2.3 Tokens de Material Liquid Glass (solo capa flotante)

| Token CSS | Claro (`light`) | Oscuro (`dark`) |
| :--- | :--- | :--- |
| `--glass-bg` | `rgba(255, 255, 255, 0.68)` | `rgba(30, 33, 39, 0.68)` |
| `--glass-bg-strong` | `rgba(255, 255, 255, 0.84)` | `rgba(26, 29, 35, 0.86)` |
| `--glass-edge` | `rgba(24, 25, 28, 0.08)` | `rgba(255, 255, 255, 0.10)` |
| `--glass-spec-top` | `rgba(255, 255, 255, 0.94)` | `rgba(255, 255, 255, 0.20)` |
| `--glass-spec-bot` | `rgba(24, 25, 28, 0.05)` | `rgba(0, 0, 0, 0.26)` |
| Filtro óptico | `blur(22px) saturate(180%)` *(cápsula)* · `blur(28px) saturate(190%)` *(hoja de Índice)* | Idéntico |
| Sombra ambiental | `0 10px 28px -10px rgba(24,25,28,0.12), 0 2px 6px -2px rgba(24,25,28,0.05)` | `0 14px 36px -10px rgba(0,0,0,0.54), 0 2px 8px -2px rgba(0,0,0,0.30)` |

---

## 3. Tipografía Moderna + Rigor Matemático

Etiquetas y títulos en **sentence case** (sin abusar de mayúsculas técnicas). La monoespaciada queda reservada exclusivamente a cifras dinámicas, escalas numéricas y códigos de sección.

| Rol | Familia | Pesos | Tamaño / Ritmo |
| :--- | :--- | :--- | :--- |
| **Títulos y UI clave** | `Plus Jakarta Sans` | 500, 600, 700 | H1 `clamp(2.1rem, 4.6vw, 2.75rem)`, tracking `-0.03em` |
| **Prosa narrativa** | `Inter` | 400, 500, 600 | `16.5px`, `line-height: 1.74` |
| **Símbolos y ecuaciones** | `Newsreader` *(italic)* | 400, 500 | `1.14em` inline; `1.38em` en ecuación abierta |
| **Datos numéricos y ejes** | `JetBrains Mono` | 400, 500 | `10px–15.5px` con `font-variant-numeric: tabular-nums` |

---

## 4. Chrome Flotante, Identidad y Navegación Escalable

Columna de lectura centrada (`max-width: 716px`). Toda la navegación escala limpiamente de 1 libro a múltiples volúmenes y decenas de secciones.

### 4.1 Cápsula flotante superior (`.floating-nav`)
- **Geometría:** despegada `14px` del borde superior (`border-radius: 999px`), material `.liquid-glass` que refracta suavemente el texto y las gráficas al hacer scroll por debajo.
- **Contenido:**
  - Izquierda: botón píldora `☰ Índice` + breadcrumb compacto en una línea (`Operadores · 2.1 Derivada D`).
  - Derecha: interruptor segmentado `☀ / ☾` (`Claro / Oscuro`).
  - Borde inferior interno: línea fina de `2px` en `--output` indicando progreso de lectura en la sección actual.

### 4.2 Hoja flotante de Índice (`.toc-sheet`)
- **Geometría:** panel flotante estilo iPadOS/iOS 26 despegado `14px` de los bordes (`border-radius: 24px`, `width: min(312px, calc(100vw - 28px))`), material `--glass-bg-strong` con `blur(28px) saturate(190%)`.
- **Estado por defecto:** colapsada (mantiene la lectura 100% centrada y libre de ruido).
- **Funciones:**
  - Buscador rápido en píldora para filtrar capítulos, secciones o símbolos.
  - Árbol `Partes → Capítulos (acordeón con símbolo matemático) → Secciones` con estado activo en píldora Material 3 (`--output-tint` + texto `--output`).
  - Botón **Fijar (*Pin*)** visible en desktop ancho (`≥ 1280px`) que desplaza suavemente el cuerpo (`padding-left: calc(312px + 16px)`) y persiste en `localStorage` (`gl_labs_toc_pinned`).
  - Pie con enlace `← gaugelife.me` (y `← Todos los libros` automáticamente cuando haya `> 1` libro publicado) + contador de avance (`4 / 20`).
  - Atajos de teclado: `I` o `⌘K`/`Ctrl+K` (abrir/cerrar), `Esc` (cerrar), `T` (cambiar tema).

### 4.3 Emblema del Hero: Lente Óptica con Disco Hiperbólico ($\mathbb{D}$)
- Ubicado a la derecha del título del capítulo en desktop (`1.4fr / 0.8fr`, separado del contenido por un divisor inferior `1px solid var(--rule)`) y apilado limpiamente en mobile (`176px`).
- **Acabado físico:** medallón circular de cristal (`.optical-lens`, `204px` desktop) con doble reflejo especular y sombra difusa que aloja el **Disco de Poincaré $\mathbb{D}$** sereno (sin animaciones distractoras al manipular simuladores).
- **4 firmas geométricas por bloque del libro:** `ℝ` (simetrías hiperbólicas), `D` (cáustica óptica diferencial), `∇` (flujo y divergencia), `Ĥ` (interferencia de fase).

---

## 5. Composición Abierta de Contenido, Simuladores y Video

Principio rector: **una sola superficie por elemento gráfico; controles, métricas y prosa respiran directamente sobre `--bg`**.

### 5.1 Ecuaciones y Notas Editoriales
- **Ecuaciones de bloque (`.equation-open`):** centradas directamente sobre `--bg` con aire vertical generoso (`34px`) y numeración discreta a la derecha `(2.1)`, **sin caja ni borde**.
- **Términos semánticos inline:** subrayado suave (`text-decoration-thickness: 3px`) con `--input-tint` o `--output-tint` en lugar de chips pesados.
- **Disparadores interactivos en prosa (`.inline-trigger`):** resaltado suave en `--output-tint` que anima suavemente el simulador al hacer clic.
- **Notas/callouts (`.editorial-note`):** bloque abierto con barra lateral izquierda de `2.5px` en `--output`, sin fondo ni tarjeta.
- **Pie de capítulo (`.chapter-footer`):** enlaces tipográficos limpios `← Sección anterior` / `Siguiente sección →` separados del texto por `1px solid var(--rule)`, sin tarjetas.

### 5.2 Estándar de Simuladores Canvas 2D (`.sim-section`)
1. **Leyenda abierta arriba:** trazos finos identificando entrada (`--input`), secante (`--secant`) y salida (`--output`), más aviso discreto de snap magnético cuando aplica.
2. **Única superficie gráfica (`.canvas-surface`):** `border-radius: 24px`, fondo `--plot-bg`, borde tenue `1px solid var(--rule)`, sombra sutil `--plot-shadow`, soporte HiDPI (`devicePixelRatio` + `ResizeObserver`), manipulación directa con `PointerEvent` y etiqueta flotante discreta en cristal.
3. **Telemetría abierta (`.readout-strip`):** fila tipográfica horizontal limpia (`tabular-nums`) separada de los sliders por una línea fina `1px solid var(--rule)`, sin mini-tarjetas.
4. **Sliders Material × Liquid Glass (`.sliders-open`):** directamente sobre `--bg`; pista redondeada de `6px` (`--track`) con relleno activo en vivo (`--input` o `--output`) y **perilla circular translúcida de cristal (`22px`)** con brillo especular superior que escala suavemente al presionar.
5. **Controles secundarios y Laboratorio:** fila discreta de píldoras suaves (`--surface-tint`) para presets, `Lupa 6×` (enmarcada en `--aux`) y `Laboratorio`, el cual despliega controles avanzados separados solo por `1px solid var(--rule)`.

### 5.3 Videos Complementarios (`<VideoCompanion />`)
- **Marco limpio `16:9`:** `border-radius: 24px`, borde `1px solid var(--rule)`, sombra `--plot-shadow` (sin tarjeta envolvente exterior).
- **Botón Play en Liquid Glass:** lente circular central de `66px` que, al pulsar, inyecta el `<iframe>` de `youtube-nocookie.com` (0 KB de JS de YouTube antes del clic).
- **Pie abierto:** título, duración y enlaces de timestamps clicables (`0:00`, `1:15`, `3:40`) directamente debajo del marco.

### 5.4 Home Multi-Libro (`/catalogo` y `/` con `> 1` libro)
- Mantiene exactamente el mismo lenguaje abierto: lista tipográfica limpia sobre `--bg` separada por divisores `1px solid var(--rule)` con mini-lente circular del libro, título, sinopsis en una línea y conteo de secciones/simuladores/videos (sin tarjetas pesadas ni grid "SaaS").
