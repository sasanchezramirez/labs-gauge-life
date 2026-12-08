# Especificación AI-DLC: Libros Iniciales y Features Completos de Diseño/Navegabilidad

- **Feature:** `libros-iniciales-y-shell`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md` (§2, §3, §4, §6)
  - `docs/ux-ui/definiciones-esteticas.md` (§2, §3, §4, §5)
  - `docs/ux-ui/index.html` (prototipo visual de referencia)
  - `docs/aidlc/base-navegable.md`

---

## 1. Objetivo y Alcance

Completar las piezas visuales y de navegabilidad editorial definidas en la arquitectura (`ChapterHero` con Disco Hiperbólico de Poincaré $\mathbb{D}$, emblema miniatura en el catálogo, marco arquitectónico exterior en desktop ancho, estilos completos de prosa MDX/KaTeX y `<VideoCompanion />` YouTube Lite Embed) y poblar el registro multi-libro con **dos volúmenes publicados**:

1. **`libro-1` (`VOL. 01`):** esqueleto ultra genérico sin contenido editorial (2 Partes · 3 Capítulos · 3 Secciones por capítulo = 9 `.mdx`), listo para empezar a escribir un libro real.
2. **`aidlc` (`VOL. 02`):** libro conciso dedicado a **AI-DLC** con contenido técnico generado (2 Partes · 3 Capítulos · 6 `.mdx`), pensado para ejercer y validar en vivo todas las capacidades de navegación, búsqueda, progreso, tipografía científica, KaTeX, emblemas $\mathbb{D}$ y `<VideoCompanion />`.

Al estar ambos publicados (`status: 'published'`), la raíz `/` entra automáticamente en **modo catálogo multi-libro** y el `TocDrawer` habilita el retorno `← Todos los libros`.

### Qué entra

1. **Motor de tokens para Canvas y piezas visuales del Shell:**
   - `src/engine/themeTokens.ts`: puente único entre tokens CSS de Paleta A y estilos de dibujo Canvas 2D (Claro / Grafito).
   - `src/components/shell/HyperbolicEmblem.ts`: renderizador Canvas 2D HiDPI del **Disco Hiperbólico de Poincaré ($\mathbb{D}$)** con las 4 firmas geométricas (`reals`, `calculus`, `fields`, `quantum`), variante `hero` (con nodos en $\partial\mathbb{D}$ y hover discreto) y variante `mini` (para tarjetas del catálogo), redibujo *dirty* ante resize y evento `labs:theme-change`.
   - `src/components/shell/ChapterHero.astro`: portada dividida `7fr / 5fr` con filete vertical de `1px` (apilada en `< 720px`), `spec-strip`, título, subtítulo, `<canvas>` del emblema $\mathbb{D}$ y pie geométrico.
   - `src/components/shell/BgFrame.astro`: marco arquitectónico exterior sutil en desktop ancho (`usableW >= 960px`) con filetes laterales y arcos hiperbólicos estáticos (`cosh`/`sinh`), sincronizado con `labs:theme-change` y `labs:toc-pin-change`.
   - Actualización de `src/components/shell/CatalogHome.astro` para incluir el emblema $\mathbb{D}$ en miniatura en cada tarjeta de libro.
   - Actualización de `src/layouts/BaseLayout.astro`, `src/components/shell/TocDrawer.astro` y `src/pages/[book]/[...section].astro` para integrar `BgFrame`, emitir `labs:toc-pin-change` al fijar/desfijar el drawer y usar `ChapterHero` en las páginas de sección.
2. **Componente multimedia `<VideoCompanion />` (YouTube Lite Embed):**
   - `src/components/media/videoUtils.ts`: helpers puros validados con Vitest (`buildYouTubeEmbedUrl`, `buildYouTubeWatchUrl`, `buildYouTubeThumbnailUrl`, `formatTimestamp`).
   - `src/components/media/VideoCompanion.astro`: facade nativo con **0 KB de JS de YouTube** en carga inicial, relación `16:9` estricta, barra superior mono `VIDEO · {duration}`, botón Play en `--output`, enlace externo `Ver en YouTube ↗`, soporte de capítulos con timestamps clickeables, opción `collapsible` y fallback limpio si la miniatura no carga.
3. **Estilos completos de prosa MDX y componentes editoriales (`src/styles/global.css`):**
   - Estilos para `.chapter-hero`, `.bg-frame-canvas`, `.catalog-emblem`, `.video-companion`, `.aside-note`, `blockquote`, listas `ul`/`ol`, tablas editoriales con filetes `1px`, bloques `<pre><code>` e inline `code`, enlaces en prosa, `.katex-display` enmarcado al estilo `.equation-block`, `.sem-input` y `.sem-output`.
4. **Dos libros publicados y sus archivos MDX:**
   - **VOL. 01 — `libro-1`** (`src/data/books/libro-1.ts` + 9 `.mdx` en `src/content/books/libro-1/`):
     - Parte I (`Parte 1`, `emblemType: 'reals'`): Capítulo 1 (`1.1`–`1.3`), Capítulo 2 (`2.1`–`2.3`).
     - Parte II (`Parte 2`, `emblemType: 'calculus'`): Capítulo 3 (`3.1`–`3.3`).
     - Cada `.mdx` contiene solo frontmatter (`title`, `subtitle`) y comentario MDX vacío (sin contenido de relleno).
   - **VOL. 02 — `aidlc`** (`src/data/books/aidlc.ts` + 6 `.mdx` en `src/content/books/aidlc/`):
     - Parte I (`Fundamentos e Inception`, `emblemType: 'calculus'`):
       - Cap. 01 · Principios de AI-DLC (`Δ`): `1.1 El ciclo y sus compuertas`, `1.2 Trazabilidad y alcance acotado` (incluye `<VideoCompanion />`).
       - Cap. 02 · Fase 1: Inception (`∇`): `2.1 Contexto y preguntas de aclaración`, `2.2 Anatomía de la especificación técnica`.
     - Parte II (`Construcción y Auditoría`, `emblemType: 'quantum'`):
       - Cap. 03 · Construction y Review (`Ĥ`): `3.1 Construcción incremental verificable`, `3.2 Auditoría en solo lectura y veredicto`.
     - Ejercita prosa larga (scroll + barra de progreso `2px`), notas `.aside-note`, tablas, listas, bloques de código, fórmulas $\LaTeX$ compiladas con KaTeX, y `<VideoCompanion />` (estándar y colapsable).
   - Registro de ambos libros en `src/data/books/index.ts`.
5. **Pruebas unitarias ampliadas (Vitest):**
   - Actualizar `tests/books/navigation.test.ts` para validar el registro actual con 2 libros publicados (`getCurrentHomeMode() === 'catalog'`), integridad de slugs sin duplicados y que cada sección del manifiesto tiene su archivo `.mdx` en `src/content/books/`.
   - Añadir `tests/media/videoUtils.test.ts` para probar `youtube-nocookie.com`, sanitización de tiempos y formato `MM:SS`.

### Qué NO entra

- Simuladores interactivos Canvas 2D de matemáticas (`src/math/`, `src/labs/`, `OperatorWidget`, `VernierSlider`, `ReadoutGrid`, `LabDrawer`, `PresetTrigger`).
- Motor gráfico completo de simuladores (`CanvasSurface.ts`, `Viewport2D.ts`, `Animator.ts`).
- Contenido del futuro libro *Atlas de Operadores* (`operadores`).
- Nuevas dependencias npm (todo se construye con el stack ya instalado).

---

## 2. Archivos a Crear o Modificar

### Motor de tokens y componentes nuevos
- **Crear:** `src/engine/themeTokens.ts` — lectura tipada de tokens CSS de Paleta A para Canvas 2D.
- **Crear:** `src/components/shell/HyperbolicEmblem.ts` — geometría del Disco de Poincaré ($\mathbb{D}$) para `hero` y `mini`.
- **Crear:** `src/components/shell/ChapterHero.astro` — portada dividida `7fr / 5fr` con emblema $\mathbb{D}$.
- **Crear:** `src/components/shell/BgFrame.astro` — marco arquitectónico exterior con arcos hiperbólicos sutiles.
- **Crear:** `src/components/media/videoUtils.ts` — utilidades puras para URLs `youtube-nocookie.com` y timestamps.
- **Crear:** `src/components/media/VideoCompanion.astro` — componente facade YouTube Lite Embed.

### Manifiestos y contenido de los 2 libros
- **Crear:** `src/data/books/libro-1.ts` — manifiesto genérico `VOL. 01` (2 Partes, 3 Capítulos, 9 Secciones).
- **Crear:** `src/data/books/aidlc.ts` — manifiesto `VOL. 02` (2 Partes, 3 Capítulos, 6 Secciones).
- **Crear (9 archivos):** `src/content/books/libro-1/{01-capitulo-1,02-capitulo-2,03-capitulo-3}/seccion-{1,2,3}.mdx`.
- **Crear (6 archivos):**
  - `src/content/books/aidlc/01-fundamentos/ciclo-y-compuertas.mdx`
  - `src/content/books/aidlc/01-fundamentos/trazabilidad.mdx`
  - `src/content/books/aidlc/02-inception/aclaracion-y-contexto.mdx`
  - `src/content/books/aidlc/02-inception/especificacion-tecnica.mdx`
  - `src/content/books/aidlc/03-ejecucion/construccion-incremental.mdx`
  - `src/content/books/aidlc/03-ejecucion/auditoria-solo-lectura.mdx`

### Archivos existentes a modificar
- **Modificar:** `src/data/books/index.ts` — registrar `[LIBRO_1, AIDLC_BOOK]` en `BOOKS`.
- **Modificar:** `src/styles/global.css` — estilos de `ChapterHero`, `BgFrame`, emblema miniatura en `CatalogHome`, `VideoCompanion` y prosa MDX/KaTeX completa.
- **Modificar:** `src/layouts/BaseLayout.astro` — montar `<BgFrame />`.
- **Modificar:** `src/components/shell/TocDrawer.astro` — emitir evento `labs:toc-pin-change` al cambiar estado de pin para que `BgFrame` se recoloque suavemente.
- **Modificar:** `src/components/shell/CatalogHome.astro` — añadir miniatura `<canvas>` del emblema $\mathbb{D}$ por volumen y montar `initHyperbolicEmblems()`.
- **Modificar:** `src/pages/[book]/[...section].astro` — reemplazar el `<header class="section-header">` temporal por `<ChapterHero />`.

### Pruebas y limpieza
- **Modificar:** `tests/books/navigation.test.ts` — adaptar prueba del registro maestro a los 2 libros publicados y añadir chequeo de integridad manifiesto ↔ archivos `.mdx`.
- **Crear:** `tests/media/videoUtils.test.ts` — pruebas unitarias del helper de `<VideoCompanion />`.
- **Eliminar `.gitkeep` reemplazados:** `src/engine/.gitkeep` y `src/content/books/.gitkeep`. (Se conservan `public/.gitkeep`, `src/math/.gitkeep` y `src/labs/.gitkeep`.)

---

## 3. Contratos, Interfaces Clave y Casos Borde

### 3.1 `<VideoCompanion />` (`src/components/media/VideoCompanion.astro`)

```ts
export interface VideoChapter {
  time: number; // segundos >= 0
  label: string;
}

export interface Props {
  youtubeId: string;
  title: string;
  duration: string;
  chapters?: readonly VideoChapter[];
  thumbnailUrl?: string;
  collapsible?: boolean;
}
```

- **Iframe generado al activar Play o un capítulo:**
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&modestbranding=1&start=${safeSeconds}`
- **Atributos de seguridad:** `allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"`, `referrerpolicy="strict-origin-when-cross-origin"`, `allowfullscreen`.

### 3.2 `HyperbolicEmblem` y `BgFrame`

- `initHyperbolicEmblems(root?: ParentNode)` selecciona `canvas[data-emblem-type]` y dibuja:
  - `variant="hero"`: disco completo con ejes, retícula, geodésicas de la firma (`reals`, `calculus`, `fields`, `quantum`), 4 nodos en $\partial\mathbb{D}$ (`ℝ`, `D`, `∇`, `Ĥ`) y hover sutil.
  - `variant="mini"`: versión compacta de `56×56` sin etiquetas de texto externas para tarjetas del catálogo.
- Se re-renderiza únicamente ante `ResizeObserver`, `labs:theme-change` y (en `BgFrame`) `labs:toc-pin-change`: **0% CPU en reposo**.

### 3.3 Casos borde contemplados

1. **Secciones vacías en `libro-1`:** los 9 `.mdx` sin cuerpo compilan y muestran un `<ChapterHero />` limpio + barra superior + `TocDrawer` + footer `← Sección anterior` / `Siguiente sección →` sin errores ni saltos visuales.
2. **Identificador o tiempo inválido en `<VideoCompanion />`:** `time` negativo, `NaN` o no finito se normaliza a `0`; la miniatura usa `loading="lazy"` y si falla la carga de red (`onerror`) se oculta la imagen mostrando el fondo reticulado técnico del contenedor.
3. **Coherencia manifiesto ↔ disco:** prueba automatizada en Vitest verifica que cada sección declarada en `BOOKS` tiene su correspondiente archivo `.mdx` en `src/content/books/<bookSlug>/<sectionSlug>.mdx` y que no hay slugs duplicados.
4. **Cero dependencias externas de Google Fonts ni JS de YouTube en carga inicial:** `dist/` no contiene referencias a `fonts.googleapis.com` ni `<iframe` de YouTube pre-cargados antes del clic.
5. **Responsive (`< 720px`) y pin desktop (`≥ 1260px`):** `ChapterHero` se apila verticalmente en mobile; `BgFrame` se oculta cuando el ancho útil es `< 960px` y desplaza su eje central cuando el drawer está fijado.

---

## 4. Criterios de Verificación

1. **Chequeo de tipos y Astro:** `npm run check` (`astro check && tsc --noEmit`) pasa con 0 errores y 0 warnings.
2. **Pruebas unitarias:** `npm run test` (`vitest run`) pasa al 100%, incluyendo navegación multi-libro, integridad de los 15 archivos `.mdx` (9 de `libro-1` + 6 de `aidlc`) y `videoUtils`.
3. **Build estático:** `npm run build` genera `dist/` con:
   - `/` (catálogo multi-libro con `VOL. 01` y `VOL. 02`),
   - `/catalogo/`,
   - `/libro-1/` + sus 9 rutas de sección,
   - `/aidlc/` + sus 6 rutas de sección,
   - `/404.html`
   (total: **20 páginas estáticas**).
4. **Verificación de HTML generado (`dist/`):** confirmar que KaTeX renderizó fórmulas a HTML en build-time en `aidlc`, que `<VideoCompanion />` NO incluye `<iframe>` en el HTML estático inicial (solo facade), que `ChapterHero` y el emblema miniatura están presentes, y que el `TocDrawer` incluye `← Todos los libros`.
5. **Integridad de alcance:** `git status` confirma cero archivos en `src/math/` o `src/labs/`, cero dependencias nuevas en `package.json` y `.agents/` ignorado.
