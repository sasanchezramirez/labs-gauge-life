# Especificación AI-DLC: Rediseño Estético — Material 3 Tonal × iOS Liquid Glass Selectivo

- **Feature:** `rediseno-glass-material`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/ux-ui/definiciones-esteticas.md` (nueva dirección: Tinta + Carmesí, Material 3 Tonal × Liquid Glass)
  - `docs/ux-ui/propuesta-glass-material.html` (prototipo interactivo de referencia, paleta 3 · Carmesí)
  - `docs/architecture/arquitectura.md`

---

## 1. Objetivo y Alcance

Actualizar integralmente el sistema visual, cromático, tipográfico y de chrome interactivo del portal `labs.gaugelife.me` para adoptar la nueva propuesta estética **Material 3 Tonal × iOS Liquid Glass Selectivo** con paleta **Tinta + Carmesí (Claro / Oscuro)**, eliminando la dirección industrial anterior (Paleta A Grafito + Naranja, `.surface-grain`, `BgFrame.astro` y cajas anidadas).

### Qué entra

1. **Dependencias de tipografía (`@fontsource`):**
   - Instalar `@fontsource/plus-jakarta-sans` y `@fontsource/inter`.
   - Desinstalar `@fontsource/space-grotesk` y `@fontsource/ibm-plex-sans`.
   - Conservar `@fontsource/newsreader` y `@fontsource/jetbrains-mono`.
2. **Sistema cromático Tinta + Carmesí + Tokens Liquid Glass (`src/styles/tokens.css` y `src/engine/themeTokens.ts`):**
   - Superficies **Cerámica cálida** (`light`, `--bg: #F7F6F2`) y **Obsidiana cálida** (`dark`, `--bg: #121315`).
   - Acento único **Carmesí** (`--output: #B52945` claro / `#EC6B82` oscuro), entrada neutra (`--input`), auxiliar exclusivo para Canvas (`--aux` / `--ok` verde bosque `#2B7059` / `#6AC2A3`) y guía `--secant`.
   - Tokens de material `.liquid-glass` (`--glass-bg`, `--glass-bg-strong`, `--glass-edge`, `--glass-spec-top`, `--glass-spec-bot`, `--glass-shadow`, `--plot-shadow`, `--scrim`).
   - Actualización de `src/engine/themeTokens.ts` para leer los nuevos tokens (`--plot-bg`, `--rule-strong`, `--output`, `--input`, `--aux`, `--text-muted`).
3. **Limpieza de la dirección industrial anterior:**
   - Eliminar `src/components/shell/BgFrame.astro` y toda referencia a `.surface-grain` y `labs:toc-pin-change` innecesario.
   - Columna de lectura centrada `max-width: 716px` (`--col-max: 716px`), `line-height: 1.74` sobre lienzo mate limpio (`--bg`).
4. **Chrome flotante en Liquid Glass:**
   - **`SiteHeader.astro` → Cápsula flotante superior (`.floating-nav-wrap` + `.floating-nav.liquid-glass`):**
     - Despegada `14px` del borde superior, `border-radius: 999px`, `blur(22px) saturate(180%)`.
     - Modo libro: botón píldora `☰ Índice` + breadcrumb compacto en una línea (`<Título libro> · <code> <Sección>`) a la izquierda; interruptor segmentado `☀ / ☾` (`Claro / Oscuro`) a la derecha; barra de progreso de lectura de `2px` en `--output` en el borde inferior interno.
     - Modo catálogo / 404 / redirección: marca `labs.gaugelife.me` y enlace discreto `← gaugelife.me` a la izquierda; interruptor `☀ / ☾` a la derecha.
   - **`TocDrawer.astro` → Hoja flotante de Índice (`.toc-sheet`):**
     - Panel flotante despegado `14px` de los bordes (`border-radius: 24px`, `width: min(312px, calc(100vw - 28px))`), `--glass-bg-strong` con `blur(28px) saturate(190%)`.
     - Cabecera con título del libro, subtítulo `labs.gaugelife.me` y botones circulares `.circle-btn` de Fijar (*Pin* en `≥ 1280px` → `padding-left: calc(312px + 16px)`, persistido en `gl_labs_toc_pinned`) y Cerrar (`×`).
     - Buscador en píldora (`.toc-search`), acordeón de capítulos con símbolo matemático en serif (`.toc-sym`), secciones activas en píldora Material 3 (`--output-tint` + `--output`), atajos `I` / `⌘K` / `Esc` / `T` y pie con `← gaugelife.me`, enlace condicional `← Todos los libros` (cuando hay `> 1` libro publicado) y contador de avance (`X / Y`).
5. **Hero con Lente Óptica y Catálogo Abierto:**
   - **`ChapterHero.astro` + `HyperbolicEmblem.ts`:**
     - Grid `1.4fr / 0.8fr`, `chapter-eyebrow` en sentence case (`--output`), `h1` en `Plus Jakarta Sans` (`clamp(2.1rem, 4.6vw, 2.75rem)`), `chapter-lead` y divisor inferior `1px solid var(--rule)`.
     - **Medallón circular de cristal (`.optical-lens`, `204px` desktop / `176px` mobile)** con doble reflejo especular y sombra difusa alojando el Disco de Poincaré $\mathbb{D}$ limpio (sin retícula industrial en cruz, usando las 4 firmas geométricas en Carmesí/Tinta y etiquetas en `Inter`).
   - **`CatalogHome.astro` y estados (`404.astro`, `[book]/index.astro`, `index.astro`):**
     - Composición abierta directamente sobre `--bg` (sin tarjetas pesadas ni barras superiores en mayúsculas monoespaciadas): lista tipográfica separada por `1px solid var(--rule)` con **mini-lente circular de cristal** (`56px`), volumen, título, sinopsis y conteo en sentence case.
     - Estado vacío ("Próximamente") y página `404` rediseñados en composición abierta limpia con filete y botones píldora suaves.
6. **Composición abierta de prosa, KaTeX y `<VideoCompanion />`:**
   - **Ecuaciones KaTeX (`.prose .katex-display`):** abiertas sobre `--bg` con aire vertical (`34px`), **sin caja ni borde**.
   - **Términos semánticos inline (`.sem-input`, `.sem-output`):** subrayado suave `text-decoration-thickness: 3px` con `--input-tint` / `--output-tint`.
   - **Notas editoriales (`.editorial-note`, `.aside-note`, `blockquote`):** bloque abierto con barra izquierda `2.5px solid var(--output)` y **sin fondo ni caja**.
   - **Tablas y código en prosa:** integración limpia y respirable sobre `--bg`/`--plot-bg` con divisores `--rule` y radios suaves (sin estética de datasheet industrial).
   - **`<VideoCompanion />` (`src/components/media/VideoCompanion.astro`):**
     - Sin tarjeta envolvente exterior: marco `16:9` limpio (`border-radius: 24px`, `border: 1px solid var(--rule)`, `box-shadow: var(--plot-shadow)`), fondo artístico radial suave como fallback bajo la miniatura y **botón Play circular de `66px` en `.liquid-glass`**.
     - Pie abierto directamente debajo con título, duración, enlace `Ver en YouTube ↗` y timestamps clicables limpios (`00:00`, `01:15`, `03:30`).
     - Modo `collapsible={true}` conservado como píldora discreta sobre `--bg` (`▶ Ver video · {duration} — {title}`) que despliega el marco `16:9` abierto al pulsarse.
7. **Actualización de textos/menciones menores y pruebas:**
   - Actualizar menciones residuales en `CatalogHome.astro` (quitar texto `"Paleta A · Tecla T (Claro / Grafito)"` por `"Claro / Oscuro · Tecla T"`) y en `src/content/books/aidlc/01-fundamentos/trazabilidad.mdx` / `02-inception/aclaracion-y-contexto.mdx` solo si citan explícitamente la paleta anterior.

### Qué NO entra

- Selector interactivo de 4 paletas de acento (los 4 puntos del prototipo eran solo evaluador de diseño; el portal usa únicamente **Tinta + Carmesí**).
- Simuladores Canvas 2D interactivos ni sliders (`.sim-section`, `src/math/`, `src/labs/` siguen fuera de alcance).
- Cambios en las rutas URL, contratos de `BookManifest` o estructura de capítulos de `libro-1` y `aidlc`.

---

## 2. Archivos a Crear, Modificar o Eliminar

### Dependencias
- **Modificar:** `package.json`, `package-lock.json` — agregar `@fontsource/plus-jakarta-sans` e `@fontsource/inter`; retirar `@fontsource/space-grotesk` e `@fontsource/ibm-plex-sans`.

### Eliminar
- **Eliminar:** `src/components/shell/BgFrame.astro`.

### Modificar
- `src/styles/tokens.css` — nuevos tokens Tinta + Carmesí (Claro / Oscuro) + Liquid Glass.
- `src/styles/global.css` — rediseño completo Material 3 Tonal × Liquid Glass (cápsula flotante, hoja flotante de índice, lente óptica, prosa abierta, ecuaciones abiertas, notas sin caja, video abierto, catálogo abierto, responsive `< 720px` y pin `≥ 1280px`).
- `src/engine/themeTokens.ts` — alinear lectura CSS y fallbacks con Tinta + Carmesí (`#B52945` / `#EC6B82`, `#FFFFFF` / `#17191D`).
- `src/layouts/BaseLayout.astro` — cambiar imports de `@fontsource`, eliminar `.surface-grain` y `<BgFrame />`, ajustar umbral anti-FOUC de pin a `>= 1280px`.
- `src/layouts/BookLayout.astro` — pasar título de libro y sección a la cápsula flotante y usar el nuevo pie abierto `.chapter-footer`.
- `src/components/shell/SiteHeader.astro` — cápsula flotante `.floating-nav.liquid-glass` con `☰ Índice` + breadcrumb en una línea, selector `☀ / ☾` y barra de progreso interna de `2px`.
- `src/components/shell/TocDrawer.astro` — hoja flotante `.toc-sheet` con `border-radius: 24px`, buscador en píldora, acordeón Material 3, pie con `← gaugelife.me` (+ `← Todos los libros` si multi-libro) + contador `X / Y`, umbral pin `≥ 1280px`.
- `src/components/shell/HyperbolicEmblem.ts` — renderizado limpio del Disco de Poincaré $\mathbb{D}$ adaptado a la lente circular `.optical-lens` (hero) y mini-lente circular (catálogo) con colores Tinta + Carmesí y tipografía `Inter`.
- `src/components/shell/ChapterHero.astro` — eyebrow en sentence case, título `Plus Jakarta Sans` y medallón `.optical-lens`.
- `src/components/shell/CatalogHome.astro` — lista abierta con mini-lente circular `.mini-lens` y estado vacío abierto sin caja.
- `src/components/media/VideoCompanion.astro` — marco `16:9` abierto (`border-radius: 24px`), botón Play circular `66px` `.liquid-glass`, pie abierto con timestamps y modo `collapsible` en píldora sobre `--bg`.
- `src/pages/404.astro`, `src/pages/index.astro`, `src/pages/[book]/index.astro` — alinear paneles de estado a composición abierta sin cajas pesadas.
- `src/content/books/aidlc/02-inception/aclaracion-y-contexto.mdx` — actualizar la mención de ejemplo `"Paleta A ... 724px"` a `"Tinta + Carmesí ... 716px"` para coherencia interna.

---

## 3. Contratos, Interfaces Clave y Casos Borde

1. **Persistencia y eventos intactos:** se mantienen las claves `gl_labs_mode` (`'light' | 'dark'`), `gl_labs_toc_pinned` (`'0' | '1'`), `gl_labs_progress_<bookSlug>` y el evento `labs:theme-change` para compatibilidad total.
2. **Umbral de pin en desktop:** unificado en `1280px` tanto en CSS (`@media (min-width: 1280px)`), anti-FOUC inline (`BaseLayout.astro`) como en la lógica JS de `TocDrawer.astro`, evitando desincronización entre `1260px` y `1280px`.
3. **Regla estricta de Liquid Glass:** `.liquid-glass` / `backdrop-filter` se aplica exclusivamente a `.floating-nav`, `.toc-sheet`, `.optical-lens`, `.mini-lens` y `.video-play-lens`. Ningún bloque de prosa, ecuación ni tabla lleva cristal ni cajas anidadas.
4. **Compatibilidad de notas editoriales en MDX:** `.editorial-note`, `.aside-note` y `blockquote` comparten exactamente el mismo estilo abierto (`border-left: 2.5px solid var(--output)`, sin fondo ni borde), asegurando compatibilidad hacia atrás con los MDX existentes.
5. **Fallback visual de `<VideoCompanion />`:** bajo la miniatura `loading="lazy"` vive un fondo suave radial (`.video-art`) que luce limpio si la miniatura falla (`onerror`); pulsar *Ocultar* en modo `collapsible` también restaura el facade para detener audio en segundo plano si un iframe estaba reproduciéndose.
6. **Accesibilidad y movimiento reducido:** botones `☀ / ☾` conservan `aria-label` explícito (`Claro` / `Oscuro`) y `aria-pressed`; foco visible en `--output`; `@media (prefers-reduced-motion: reduce)` desactiva transiciones y escalados.

---

## 4. Criterios de Verificación

1. **Dependencias limpias:** `package.json` contiene `@fontsource/plus-jakarta-sans` y `@fontsource/inter`, y no contiene `@fontsource/space-grotesk` ni `@fontsource/ibm-plex-sans`.
2. **Chequeo de tipos y Astro:** `npm run check` (`astro check && tsc --noEmit`) pasa con 0 errores y 0 warnings.
3. **Pruebas unitarias:** `npm run test` (`vitest run`) pasa 15/15 tests.
4. **Build estático:** `npm run build` genera las 20 páginas estáticas en `dist/` con fuentes locales (`plus-jakarta-sans`, `inter`, `newsreader`, `jetbrains-mono`) y cero peticiones a Google Fonts.
5. **Verificación de salida estática (`dist/`):** confirmar que:
   - No existen `.surface-grain` ni `bg-frame-canvas` en el HTML generado.
   - Existen `.floating-nav`, `.toc-sheet`, `.optical-lens`, `.mini-lens` y `.video-play-lens`.
   - `<VideoCompanion />` sigue generando **0 `<iframe>`** en el HTML estático inicial.
   - Los colores de `tokens.css` en el bundle reflejan Tinta + Carmesí (`#f7f6f2`, `#121315`, `#b52945`, `#ec6b82`).
