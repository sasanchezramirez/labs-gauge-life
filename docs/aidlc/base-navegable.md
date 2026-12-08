# Especificación AI-DLC: Base Navegable y Shell Multi-Libro (sin contenido editorial)

- **Feature:** `base-navegable`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md`
  - `docs/ux-ui/definiciones-esteticas.md`
  - `docs/ux-ui/index.html` (prototipo visual de referencia)
  - `docs/aidlc/estructura-carpetas.md`

---

## 1. Objetivo y Alcance

Construir la plataforma base navegable de `labs.gaugelife.me` con el stack completo de ingeniería, el sistema visual Paleta A (Claro / Grafito), el Shell de navegación multi-libro y el sistema de enrutamiento estático, **sin definir aún libros ni capítulos de contenido real**.

Al completar esta fase, el sitio compilará, podrá levantarse localmente (`npm run dev` / `npm run preview`), mostrará la interfaz de `labs.gaugelife.me` en estado vacío limpio ("Próximamente") con cambio de tema Claro/Grafito, y tendrá toda la arquitectura (`BookManifest`, Content Layer de Astro v5+, `BookLayout`, `TocDrawer`, rutas `[book]/`) lista y verificada mediante pruebas unitarias para incorporar el primer libro en la siguiente fase.

### Qué entra

1. **Inicialización del stack completo (`npm`):**
   - Astro v5+ (`output: 'static'`, `site: 'https://labs.gaugelife.me'`).
   - TypeScript estricto (`astro/tsconfigs/strict`) + `@astrojs/check`.
   - `@astrojs/mdx` + `@astrojs/markdown-remark` (`unified`) + `remark-math` + `rehype-katex` + CSS de `katex`.
   - Tipografía local vía `@fontsource` (`space-grotesk`, `ibm-plex-sans`, `newsreader`, `jetbrains-mono`).
   - Vitest para pruebas unitarias.
   - Actualización de `.gitignore` para excluir artefactos de Node/Astro (`node_modules/`, `dist/`, `.astro/`, `.env*`, `coverage/`, `.DS_Store`) manteniendo `.agents/`.
2. **Capa de datos y Content Layer (contratos multi-libro sin libros cargados):**
   - Contratos tipados `BookManifest` (`Partes → Capítulos → Secciones`) y helpers puros de navegación/estadísticas en `src/data/books/`.
   - Registro maestro `BOOKS: readonly BookManifest[] = []` (vacío intencionalmente).
   - Configuración Astro Content Layer v5+ en `src/content.config.ts` apuntando a `src/content/books/`.
3. **Sistema visual (Paleta A) y Shell fiel a `definiciones-esteticas.md`:**
   - `src/styles/tokens.css`: variables CSS completas para `[data-mode="light"]` (**Claro**) y `[data-mode="dark"]` (**Grafito**), tipografía y métricas.
   - `src/styles/global.css`: reset base, grano físico `.surface-grain`, estilos del header de 2 niveles, `TocDrawer`, columna de lectura (`max-width: 724px`), catálogo minimalista con filetes `1px`, foco visible accesible y estados responsive.
   - `BaseLayout.astro`: `<head>` con micro-script inline anti-FOUC (`gl_labs_mode` / `prefers-color-scheme` y `gl_labs_toc_pinned`), importación de `@fontsource` y `katex/dist/katex.min.css`, grano `.surface-grain` y controlador ligero de tema (botones + atajo `T` + evento `labs:theme-change`).
   - `SiteHeader.astro`: nivel superior (`labs.gaugelife.me`, `← gaugelife.me`, selector `Claro / Grafito`) y sub-barra opcional de libro (`☰ Índice [I]`, breadcrumb, contador `XX / YY` y barra de progreso de lectura de `2px`).
   - `TocDrawer.astro`: drawer colapsable (`312px` / `min(312px, 88vw)`), acordeón `Partes → Capítulos → Secciones`, filtro instantáneo, retorno condicional `← Todos los libros` (cuando `publishedBooks.length > 1`), progreso persistido por libro (`gl_labs_progress_<bookSlug>`), botón Fijar (*Pin*) en desktop `≥ 1260px` (`gl_labs_toc_pinned`) y atajos `I`, `⌘K`/`Ctrl+K` y `Esc`.
   - `BookLayout.astro`: integra `BaseLayout`, `SiteHeader` (2 niveles), `TocDrawer`, área principal de lectura y footer de navegación lineal (`← Sección anterior` / `Siguiente sección →`).
   - `CatalogHome.astro`: vista minimalista de catálogo para modo multi-libro y **estado vacío limpio ("Próximamente")** cuando `publishedBooks.length === 0`.
4. **Rutas estáticas:**
   - `/` (`src/pages/index.astro`): comportamiento condicional:
     - `0` libros publicados → `CatalogHome` en estado vacío ("Próximamente") en producción y local.
     - `1` libro publicado → redirección estática neutra (sin dependencia de proveedor de hosting) hacia `/<bookSlug>/`.
     - `> 1` libros publicados → `CatalogHome` con lista de volúmenes publicados.
   - `/catalogo` (`src/pages/catalogo.astro`): vista del catálogo siempre accesible.
   - `/[book]/` (`src/pages/[book]/index.astro`): redirección estática a la primera sección del libro (o estado sin secciones si un libro aún no tuviera ninguna).
   - `/[book]/[...section]` (`src/pages/[book]/[...section].astro`): generación estática de secciones MDX envueltas en `BookLayout` con breadcrumb, TOC, contador y navegación lineal derivados de `BookManifest`.
   - `/404` (`src/pages/404.astro`): página 404 coherente con la estética del sitio y retorno a `/` y `/catalogo`.
5. **Pruebas unitarias iniciales (Vitest):**
   - Suite para validar los helpers puros de `src/data/books/navigation.ts` cubriendo 0 libros, 1 libro, múltiples libros, cálculo de `prev`/`next`, contador global, estadísticas y casos borde.

### Qué NO entra

- Contenido editorial real: no se crean libros (ni `operadores.ts` ni archivos `.mdx` de capítulos), ni libros demo/placeholder.
- Simuladores Canvas 2D ni motor gráfico (`src/engine/`, `src/labs/`, `src/math/` permanecen vacíos con `.gitkeep`).
- Componentes de laboratorio ni de video (`OperatorWidget`, `VernierSlider`, `ReadoutGrid`, `LabDrawer`, `PresetTrigger`, `VideoCompanion`, `ChapterHero`, `HyperbolicEmblem` se construirán en fases posteriores cuando existan capítulos/simuladores).
- Reglas específicas de hosting (`public/_redirects`).

---

## 2. Archivos a Crear o Modificar

### Raíz del proyecto
- **Modificar:** `.gitignore` — agregar ignores de Node/Astro/Vitest/macOS preservando `.agents/`.
- **Crear:** `package.json` — scripts (`dev`, `build`, `preview`, `check`, `test`, `test:watch`, `verify`) y dependencias del stack.
- **Crear:** `package-lock.json` — generado por `npm install`.
- **Crear:** `astro.config.mjs` — `output: 'static'`, `site: 'https://labs.gaugelife.me'`, integración `@astrojs/mdx` y procesador `unified` (`@astrojs/markdown-remark`) con plugins `remark-math` y `rehype-katex`.
- **Crear:** `tsconfig.json` — extiende `astro/tsconfigs/strict`, alias `@/*` → `src/*`.
- **Crear:** `vitest.config.ts` — configuración de Vitest con resolución de alias `@/*`.

### `src/` y `tests/`
- **Crear:** `src/content.config.ts` — colección `books` (Astro Content Layer v5+ con loader `glob` sobre `./src/content/books` y esquema Zod tipado para frontmatter).
- **Crear:** `src/content/books/.gitkeep` — asegura que el directorio base del loader `glob` exista mientras no haya MDX.
- **Crear:** `src/data/books/types.ts` — interfaces `BookStatus`, `EmblemType`, `SectionMeta`, `ChapterMeta`, `PartMeta`, `BookManifest`, `FlatSection`, `BookStats`, `HomeMode`.
- **Crear:** `src/data/books/navigation.ts` — funciones puras de consulta, modo de home, aplanado de secciones, `prev`/`next` y estadísticas.
- **Crear:** `src/data/books/index.ts` — registro maestro `BOOKS: readonly BookManifest[] = []` y re-exports.
- **Crear:** `src/styles/tokens.css` — tokens CSS de Paleta A (Claro / Grafito), fuentes, radios y transiciones.
- **Crear:** `src/styles/global.css` — estilos globales, grano `.surface-grain`, `SiteHeader`, `TocDrawer`, `CatalogHome`, `BookLayout`, 404 y responsive.
- **Crear:** `src/layouts/BaseLayout.astro` — documento HTML base, `<head>` anti-FOUC, `@fontsource`, KaTeX CSS, grano y controlador de tema.
- **Crear:** `src/layouts/BookLayout.astro` — shell de lectura de libro con header 2 niveles, `TocDrawer`, columna centrada y footer `Anterior / Siguiente`.
- **Crear:** `src/components/shell/SiteHeader.astro` — cabecera fija en 1 o 2 niveles según contexto (catálogo vs. libro).
- **Crear:** `src/components/shell/TocDrawer.astro` — drawer lateral interactivo, buscador, pin desktop y tracking de progreso.
- **Crear:** `src/components/shell/CatalogHome.astro` — catálogo minimalista y estado vacío "Próximamente".
- **Crear:** `src/pages/index.astro` — home condicional (`empty` | `single` | `catalog`).
- **Crear:** `src/pages/catalogo.astro` — catálogo siempre accesible.
- **Crear:** `src/pages/404.astro` — página de ruta no encontrada.
- **Crear:** `src/pages/[book]/index.astro` — entrada del libro (redirección estática a primera sección).
- **Crear:** `src/pages/[book]/[...section].astro` — render estático de secciones MDX en `BookLayout`.
- **Crear:** `tests/books/navigation.test.ts` — pruebas unitarias Vitest de la lógica multi-libro y navegación.

### Limpieza de `.gitkeep` reemplazados
- **Eliminar** `.gitkeep` únicamente en las carpetas que pasan a contener archivos reales:
  - `src/components/.gitkeep`, `src/content/.gitkeep`, `src/data/.gitkeep`, `src/layouts/.gitkeep`, `src/pages/.gitkeep`, `src/styles/.gitkeep`, `tests/.gitkeep`.
- **Conservar** `.gitkeep` en capas aún vacías:
  - `public/.gitkeep`, `src/engine/.gitkeep`, `src/labs/.gitkeep`, `src/math/.gitkeep`.

---

## 3. Contratos, Interfaces Clave y Casos Borde

### 3.1 Contratos TypeScript (`src/data/books/types.ts`)

```ts
export type BookStatus = 'published' | 'draft';
export type EmblemType = 'reals' | 'calculus' | 'fields' | 'quantum';
export type HomeMode = 'empty' | 'single' | 'catalog';

export interface SectionMeta {
  slug: string;          // ej. "02-funciones/derivada" (relativo al libro)
  code: string;          // ej. "2.1"
  title: string;
  subtitle?: string;
  symbol?: string;
  hasSimulator?: boolean;
  hasVideo?: boolean;
}

export interface ChapterMeta {
  slug: string;          // ej. "02-funciones"
  code: string;          // ej. "02"
  title: string;
  symbol: string;
  sections: readonly SectionMeta[];
}

export interface PartMeta {
  code: string;          // ej. "I"
  title: string;
  emblemType: EmblemType;
  chapters: readonly ChapterMeta[];
}

export interface BookManifest {
  slug: string;          // ej. "operadores"
  vol: string;           // ej. "VOL. 01"
  title: string;
  subtitle: string;
  summary: string;
  status: BookStatus;
  emblemType: EmblemType;
  parts: readonly PartMeta[];
}
```

### 3.2 Esquema de Content Layer (`src/content.config.ts`)

- Colección `books` usando `glob({ pattern: '**/*.{md,mdx}', base: './src/content/books' })`.
- Frontmatter tipado con Zod: `title: z.string()`, `subtitle: z.string().optional()`, `draft: z.boolean().default(false)`.

### 3.3 Contratos de estado en navegador (`localStorage` y eventos)

- `gl_labs_mode`: `'light' | 'dark'` (global; fallback a `prefers-color-scheme`, default `'light'`).
- `gl_labs_toc_pinned`: `'0' | '1'` (global; solo aplica visualmente en `@media (min-width: 1260px)` y dentro de `BookLayout`).
- `gl_labs_progress_<bookSlug>`: arreglo JSON de `section.slug` visitados en ese libro.
- Evento `window` personalizado: `labs:theme-change` con `detail: { mode: 'light' | 'dark' }`.

### 3.4 Casos borde contemplados

1. **0 libros publicados (`BOOKS = []` o solo `draft`):**
   - `getHomeMode()` devuelve `'empty'`.
   - `/` y `/catalogo` renderizan `CatalogHome` con mensaje claro de estado vacío ("Próximamente").
   - `getStaticPaths()` en `[book]/index.astro` y `[book]/[...section].astro` devuelven `[]` sin error de compilación.
2. **1 libro publicado (`single`):**
   - `/` redirige estáticamente a `/<bookSlug>/` usando `<meta http-equiv="refresh">`, `window.location.replace` y enlace de respaldo accesible (compatible con cualquier hosting estático).
   - `TocDrawer` oculta `← Todos los libros`.
3. **Múltiples libros publicados (`catalog`):**
   - `/` renderiza `CatalogHome` con tarjetas minimalistas de cada volumen.
   - `TocDrawer` muestra `← Todos los libros` apuntando a `/`.
4. **Libro publicado sin archivo MDX correspondiente a una sección:**
   - `[book]/[...section].astro` lanza un error descriptivo en build-time identificando `<bookSlug>/<sectionSlug>` para evitar publicar rutas rotas en silencio.
5. **Atajos de teclado con inputs activos:**
   - Los atajos globales (`T`, `I`) se ignoran si el foco está dentro de `<input>`, `<textarea>`, `<select>` o `[contenteditable="true"]`. `⌘K` / `Ctrl+K` abre el índice y enfoca su campo de búsqueda; `Esc` cierra el drawer.
6. **`localStorage` bloqueado o corrupto (modo privado / JSON inválido):**
   - Todas las lecturas/escrituras de `localStorage` van envueltas en `try/catch` con fallback seguro.
7. **Cero FOUC y `prefers-reduced-motion`:**
   - El script inline en `<head>` fija `data-mode` antes del primer pintado; las transiciones respetan `@media (prefers-reduced-motion: reduce)`.

---

## 4. Criterios de Verificación

Durante la fase de **Construction** se ejecutarán y verificarán todos los comandos siguientes:

1. **Chequeo de tipos y plantillas Astro:** `npm run check` (`astro check && tsc --noEmit`) pasa con 0 errores.
2. **Pruebas unitarias:** `npm run test` (`vitest run`) ejecuta la suite de `tests/books/navigation.test.ts` y pasa al 100%.
3. **Build estático de producción:** `npm run build` genera `dist/` limpio con `dist/index.html`, `dist/catalogo/index.html` y `dist/404.html` sin errores.
4. **Verificación visual/funcional en vivo:** levantar el servidor local y comprobar que `/`, `/catalogo` y `/404` responden `200`/`404` correctamente, renderizan Paleta A (Claro/Grafito), la tipografía local, `.surface-grain` y el estado vacío limpio sin errores de consola.
5. **Integridad de alcance:** `git status` confirma que no existen libros de contenido real, simuladores ni archivos acoplados a hosting, y que `.agents/` sigue ignorado por `.gitignore`.
