# Especificación AI-DLC: Portada de Libro y Motivación por Capítulo

- **Feature:** `portada-libro-y-motivacion`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/ux-ui/definiciones-esteticas.md` (§1, §4, §5)
  - `docs/architecture/arquitectura.md` (§2, §4)
  - `docs/aidlc/viendo-operadores.md`

---

## 1. Objetivo y Alcance

Eliminar la redirección automática de `/<book>/` para convertirla en la **página de portada y tabla de contenidos del libro** (con resumen editable en MDX), e introducir una **página de Motivación dedicada por capítulo** (`/<book>/<chapterSlug>`) integrada tanto en el índice lateral como en la navegación lineal `← Anterior / Siguiente →`.

### Qué entra

1. **Extensión del modelo de datos y helpers de navegación (`src/data/books/`):**
   - Añadir `motivation?: boolean | { title?: string; subtitle?: string }` a `ChapterMeta` en `src/data/books/types.ts` (opcional por capítulo).
   - Añadir el tipo `BookReadingNode` (`kind: 'motivation' | 'section'`) y las funciones puras en `src/data/books/navigation.ts`:
     - `flattenBookReadingNodes(book)`: construye la secuencia lineal completa de lectura (incluyendo la motivación al inicio de cada capítulo que habilite `motivation`, seguida de sus secciones), calculando `index` (1-based), `total`, `entryId`, `href`, `prev` y `next`.
     - `getFirstReadingHref(book)`: devuelve el enlace al primer nodo de lectura del libro (motivación del primer capítulo si existe, o primera sección; mantiene `getFirstSectionHref(book)` sin romper API existente).
     - `formatChapterHref(bookSlug, chapterSlug)`: devuelve `/<bookSlug>/<chapterSlug>`.
   - En `BookStats`, añadir `motivationsCount` o conservar compatibilidad sin romper tests existentes (`getBookStats` mantiene los campos existentes, y opcionalmente expone conteo si se requiere; las estadísticas del catálogo siguen mostrando capítulos, secciones, simuladores y videos).
2. **Página de portada y tabla de contenidos de libro (`src/pages/[book]/index.astro`):**
   - **Sin redirección automática** (`<meta http-equiv="refresh">` y `window.location.replace` eliminados).
   - Renderiza dentro de un layout con `SiteHeader` (barra superior con `☰ Índice` + breadcrumb del libro + `☀/☾`) y `TocDrawer` (con `currentNodeHref` en la portada, mostrando `0 / N` como inicio antes de la primera página o resaltando el título del libro).
   - **Hero de libro:** `VOL. XX · N capítulos · M secciones`, `<h1>` con `book.title`, subtítulo `book.subtitle`, lente óptica `.optical-lens` con el emblema `book.emblemType` y botón `Comenzar lectura →` (hacia `getFirstReadingHref(book)`).
   - **Resumen del libro (`.prose`):** carga opcionalmente `getEntry('books', book.slug)` (archivo `src/content/books/<book>/index.mdx` — Astro Content Layer genera `id = <bookSlug>` automáticamente para `index.mdx`). Si existe, renderiza su contenido MDX/KaTeX; si no existe, hace fallback a `<p>{book.summary}</p>`.
   - **Tabla de contenido abierta en página (`.book-contents`):** lista editorial limpia sobre `--bg` (sin tarjetas ni cajas anidadas) organizada en **Partes → Capítulos**, con enlace directo a la **Motivación** del capítulo (cuando existe) y a cada una de sus **secciones**.
   - **Enlace al catálogo:** enlace discreto `← Todos los libros` al pie cuando haya más de 1 libro publicado.
3. **Páginas de Motivación por capítulo en `src/pages/[book]/[...section].astro`:**
   - `getStaticPaths()` genera rutas a partir de `flattenBookReadingNodes(book)`:
     - Para `kind === 'motivation'`: `params: { book: book.slug, section: node.chapter.slug }` → URL `/<book>/<chapterSlug>` y carga `getEntry('books', `${book.slug}/${node.chapter.slug}`)`, correspondiente a `src/content/books/<book>/<chapterSlug>/index.mdx`.
     - Para `kind === 'section'`: comportamiento existente (`params: { book: book.slug, section: node.section.slug }` → `src/content/books/<book>/<section.slug>.mdx`).
   - Cuando `node.kind === 'motivation'`:
     - `ChapterHero` muestra eyebrow `Capítulo ${chapter.code} · ${chapter.title}`, título `entry.data.title` y subtítulo.
     - Debajo del bloque `.prose` (y antes del footer `← Anterior / Siguiente →`), renderiza una lista editorial abierta `.chapter-roadmap` con los enlaces a las secciones de ese capítulo (`1.1`, `1.2`, ...).
4. **Actualización de `TocDrawer.astro` y `BookLayout.astro`:**
   - `BookLayout.astro` acepta `current: BookReadingNode` (sirve tanto para motivación de capítulo como para sección) o `mode="overview"` para la portada del libro.
   - `TocDrawer.astro` usa `flattenBookReadingNodes(book)` para:
     - Listar dentro de cada capítulo con `motivation` un primer ítem **`Motivación`** (con enlace a `/<book>/<chapter.slug>`, indicador de activo `.is-active` y visitado `.is-visited`), seguido de las secciones numeradas.
     - Filtrar también por `"motivación"` en el buscador instantáneo.
     - Mostrar el contador posicional ordenado `currentIndex / totalNodes` en el pie del sidebar (`0 / N` si está en la portada del libro).
     - Fijar el enlace del título del libro en `SiteHeader` (`bookHref`) apuntando a `/<book>/`, permitiendo regresar en un clic a la portada/resumen del libro.
5. **Archivos MDX para ambos libros (`viendo-operadores` y `aidlc`):**
   - **VOL. 01 · `viendo-operadores`:**
     - Crear `src/content/books/viendo-operadores/index.mdx` (plantilla limpia con frontmatter para redactar el resumen del libro).
     - Activar `motivation: true` en los 7 capítulos de `src/data/books/viendo-operadores.ts` y crear los 7 archivos `index.mdx` (en `00-operando-bits/`, `01-numeros/`, `02-vectores-matrices/`, `03-funciones/`, `04-campos/`, `05-estados-fisicos/`, `06-qubits/`) listos para escribir.
   - **VOL. 02 · `aidlc`:**
     - Crear `src/content/books/aidlc/index.mdx` con resumen editorial real del libro.
     - Activar `motivation: true` en los 3 capítulos de `src/data/books/aidlc.ts` y crear los 3 archivos `index.mdx` (`01-fundamentos/index.mdx`, `02-inception/index.mdx`, `03-ejecucion/index.mdx`) con texto real explicando la motivación de cada capítulo.
6. **Pruebas unitarias (`tests/books/navigation.test.ts`):**
   - Probar `flattenBookReadingNodes`, `getFirstReadingHref`, `formatChapterHref`, el comportamiento opcional cuando un capítulo no tiene `motivation`, y validar integridad 1:1 en disco para `<book>/index.mdx` (si existe) y `<book>/<chapter>/index.mdx` en capítulos con `motivation`.

### Qué NO entra

- Simuladores Canvas 2D (`src/math/`, `src/labs/`) ni contenido editorial para las 27 secciones de `viendo-operadores`.
- Cambios en la paleta **Tinta + Carmesí**, fuentes `@fontsource` o navegación periférica por esquinas.
- Nuevas dependencias npm.

---

## 2. Archivos a Crear o Modificar

### Contratos, Layouts, Páginas y Estilos
- **Modificar:** `src/data/books/types.ts` — añadir `ChapterMotivationMeta`, `BookReadingNode`, campo `motivation?` en `ChapterMeta`.
- **Modificar:** `src/data/books/navigation.ts` y `src/data/books/index.ts` — añadir `formatChapterHref`, `flattenBookReadingNodes`, `findReadingNodeByHref` / `findReadingNode`, `getFirstReadingHref`.
- **Modificar:** `src/layouts/BookLayout.astro` — unificar soporte para portada de libro, motivación de capítulo y sección.
- **Modificar:** `src/components/shell/TocDrawer.astro` — incluir ítem `Motivación` al inicio de cada capítulo habilitado, soporte en búsqueda y contador posicional unificado.
- **Modificar:** `src/components/shell/ChapterHero.astro` — soportar eyebrow flexible para motivación vs sección.
- **Modificar:** `src/pages/[book]/index.astro` — convertir en portada con resumen MDX + tabla de contenido completa del libro (sin redirección).
- **Modificar:** `src/pages/[book]/[...section].astro` — generar rutas de motivación y secciones desde `flattenBookReadingNodes(book)` y mostrar `.chapter-roadmap` en páginas de motivación.
- **Modificar:** `src/styles/global.css` — estilos limpios y abiertos (sin cajas) para `.book-toc` en portada y `.chapter-roadmap` en motivación.

### Manifiestos, MDX y Pruebas
- **Modificar:** `src/data/books/viendo-operadores.ts` y `src/data/books/aidlc.ts` — habilitar `motivation: true` en sus capítulos.
- **Crear (8 archivos plantilla):** `src/content/books/viendo-operadores/index.mdx` y `index.mdx` en sus 7 capítulos.
- **Crear (4 archivos con contenido):** `src/content/books/aidlc/index.mdx` y `index.mdx` en sus 3 capítulos.
- **Modificar:** `tests/books/navigation.test.ts` — pruebas de flujo lineal con motivaciones opcionales e integridad en disco.

---

## 3. Contratos y Casos Borde

1. **Resolución de IDs de `index.mdx` en Astro Content Layer v5+ / Astro 7:**
   - El loader `glob` recorta `/index$` al generar el `slug/id`:
     - `src/content/books/<book>/index.mdx` → `getEntry('books', '<book>')`
     - `src/content/books/<book>/<chapter>/index.mdx` → `getEntry('books', '<book>/<chapter>')`
2. **Motivación opcional por capítulo:**
   - Si un capítulo tiene `motivation` indefinido o `false`, no genera ruta `/<book>/<chapter>` ni aparece en `TocDrawer` ni en `← Anterior / Siguiente →`.
   - Si un capítulo declara `motivation` pero falta su `<chapter>/index.mdx`, `[...section].astro` falla explícitamente en build-time con mensaje claro indicando la ruta faltante.
3. **Portada sin `index.mdx`:**
   - Si un futuro libro aún no tiene `<book>/index.mdx`, `/<book>/` renderiza `book.summary` sin lanzar error.
4. **Colisión de rutas:**
   - La ruta de motivación usa 1 segmento tras el libro (`/<book>/<chapterSlug>`), mientras las secciones usan 2 segmentos (`/<book>/<chapterSlug>/<sectionSlug>`). Como en `BookManifest` el `section.slug` va anidado bajo `<chapterSlug>/`, nunca colisionan con `<chapterSlug>`.
5. **Consistencia en `TocDrawer`:**
   - Al estar en `/<book>/`, el enlace al libro en `SiteHeader` (`bookHref`) apunta a `/<book>/`, todas las secciones en `TocDrawer` mantienen la navegación normal, los capítulos pueden desplegarse y el contador muestra `0 / N` (por estar en la portada antes del ítem `1`).

---

## 4. Criterios de Verificación

1. **Chequeo de tipos, pruebas y build:** `ASTRO_TELEMETRY_DISABLED=1 npm run verify` pasa con `0` errores, `0` warnings y `100%` de tests Vitest en verde.
2. **Total de rutas estáticas generadas:**
   - `/`, `/catalogo/`, `/404.html` (3)
   - `/viendo-operadores/` + `7` motivaciones + `27` secciones (`35`)
   - `/aidlc/` + `3` motivaciones + `6` secciones (`10`)
   - **Total: 48 páginas estáticas.**
3. **Inspección de `dist/`:**
   - `dist/viendo-operadores/index.html` y `dist/aidlc/index.html` **no** contienen `http-equiv="refresh"` ni `window.location.replace`, y sí contienen su resumen, botón `Comenzar lectura →` y tabla de capítulos + enlaces a Motivación.
   - `dist/viendo-operadores/01-numeros/index.html` existe con título de motivación, lista de secciones del capítulo (`1.1`–`1.3`), contador en sidebar y enlaces `← Anterior` (`0.1`) y `Siguiente →` (`1.1`).
   - `dist/aidlc/02-inception/index.html` existe con contenido real de motivación, `← Anterior` (`1.2`) y `Siguiente →` (`2.1`).
