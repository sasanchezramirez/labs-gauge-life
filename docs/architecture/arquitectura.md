# Arquitectura de Software — `labs.gaugelife.me`

Documento de arquitectura técnica para la plataforma estática de libros interactivos (_explorable explanations_) en **`labs.gaugelife.me`**. Diseñada bajo las directrices visuales de [`../ux-ui/definiciones-esteticas.md`](../ux-ui/definiciones-esteticas.md) y preparada desde el día 1 para **múltiples libros**, **simuladores Canvas 2D con rigor numérico** y **videos propios de YouTube**.

---

## 1. Stack Tecnológico

| Capa                       | Tecnología                                                                   | Justificación                                                                                                                                  |
| :------------------------- | :--------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| **Generador estático**     | **Astro** (`output: 'static'`)                                               | Compila a HTML/CSS estático puro (**0 KB de JS** en narrativa y ecuaciones). Solo envía JS donde existen simuladores o controles interactivos. |
| **Contenido y fórmulas**   | **MDX** + `remark-math` + `rehype-katex`                                     | Autoría en Markdown con $\LaTeX$ compilado a HTML/CSS en **build-time** (cero JS de MathJax/KaTeX en el navegador).                            |
| **Simuladores y gráficos** | **TypeScript estricto + Canvas 2D Vanilla**                                  | Máximo control en HiDPI, arrastre táctil y animación sin overhead ni ciclos de vida de frameworks UI (React/Vue).                              |
| **Videos**                 | **Facade / Lite YouTube Embed propio**                                       | Cero peso de terceros hasta que el lector pulsa Play; usa `youtube-nocookie.com` y se integra visualmente con la Paleta A.                     |
| **Pruebas numéricas**      | **Vitest**                                                                   | Valida algoritmos matemáticos (`src/math/`) fuera del navegador.                                                                               |
| **Fuentes y hosting**      | `@fontsource` + **AWS Amplify Gen 3** (estático `dist/`)                     | Cero dependencias externas en runtime para tipografía; despliegue 100% estático desde GitHub (ver [`./deploy-amplify.md`](./deploy-amplify.md)). |

---

## 2. Arquitectura Multi-Libro y Home Condicional

`labs.gaugelife.me` funciona como una **editorial de libros interactivos** que comparten motor matemático, estética, controles y estructura (`Libro → Partes → Capítulos → Secciones`), con simuladores y videos opcionales.

### 2.1 Estrategia de URLs (a prueba de futuro)

Incluso cuando solo exista un libro publicado, **todas sus rutas incluyen desde el inicio el `bookSlug`** para no romper enlaces ni indexación cuando se agreguen nuevos títulos:

```text
/                                   → Home condicional (ver 2.2)
/operadores/                        → Portada o entrada del libro "Atlas de Operadores"
/operadores/01-reales/traslacion    → Sección 1.1
/operadores/02-funciones/derivada   → Sección 2.1
/a-hombros-de-gigantes/...          → Futuro Libro 2
```

### 2.2 Comportamiento de la Home (`/`) según libros publicados

Controlado automáticamente desde el registro central `src/data/books/index.ts` filtrando libros con `status: 'published'`:

- **Modo 1 libro (`publishedBooks.length === 1`):**
  - La raíz `/` redirige limpiamente (redirect estático o entrada directa sin fricción) al único libro activo (`/operadores/`), evitando una pantalla intermedia vacía con una sola tarjeta.
  - En el Drawer de Índice **no** se muestra el selector de "Todos los libros" para evitar ruido innecesario.
- **Modo Multi-Libro (`publishedBooks.length > 1`):**
  - La raíz `/` renderiza automáticamente la **Home minimalista de `labs.gaugelife.me`**: una lista limpia con filetes de `1px` (hermana de `gaugelife.me`), donde cada libro muestra su código (`VOL. 01`), su emblema geométrico en miniatura, título, resumen en una línea, conteo de capítulos/simuladores/videos y acción `Explorar →`.
  - En el Drawer de Índice de cada libro aparece automáticamente el retorno discreto `← Todos los libros`.
- **Vista previa en desarrollo:** la página de catálogo puede inspeccionarse en cualquier momento en `/catalogo` (o activando un libro `draft` en local).

### 2.3 Aislamiento de estado en `localStorage`

- **Globales a todo `labs.gaugelife.me`:**
  - `gl_labs_mode`: `'light' | 'dark'` (**Claro / Grafito**).
  - `gl_labs_toc_pinned`: `'0' | '1'` (estado fijado del Drawer en desktop `≥ 1260px`).
- **Por libro:**
  - `gl_labs_progress_<bookSlug>`: arreglo JSON con los slugs de secciones visitadas en ese libro.

---

## 3. Integración de Videos Propios de YouTube (`<VideoCompanion />`)

Los capítulos o secciones pueden incluir videos explicativos alojados en YouTube sin penalizar el rendimiento ni romper la estética industrial.

### Patrón _Lite Embed_ (Facade nativo)

Se implementa un componente reutilizable `<VideoCompanion />` invocable directamente desde cualquier `.mdx`:

```mdx
<VideoCompanion
  youtubeId="dQw4w9WgXcQ"
  title="Intuición geométrica del límite secante"
  duration="06:42"
  chapters={[
    { time: 0, label: "Planteamiento" },
    { time: 75, label: "Recta secante" },
    { time: 220, label: "Límite h → 0" },
  ]}
/>
```

### Funcionamiento técnico

1. **Estado inicial (0 KB de JS de YouTube):**
   - Se renderiza una tarjeta enmarcada con el mismo lenguaje de los widgets (`1px solid var(--border-strong)`, barra superior mono `VIDEO · 06:42`, relación `16:9` estricta, botón Play en **Naranja Internacional** y enlace externo discreto `Ver en YouTube ↗`).
   - Miniatura cargada con `loading="lazy"` (desde `i.ytimg.com/vi/{id}/hqdefault.jpg` o imagen local opcional para control estético total).
   - Opcionalmente soporta `collapsible={true}` para no interrumpir la lectura a quien prefiera solo texto y simulador.
2. **Al pulsar Play (o un timestamp de capítulo):**
   - Reemplaza el facade por un `<iframe>` apuntando a **`https://www.youtube-nocookie.com/embed/{youtubeId}?autoplay=1&rel=0&modestbranding=1&start={seconds}`**.
   - Atributos de seguridad y compatibilidad: `allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"`, `referrerpolicy="strict-origin-when-cross-origin"` y `allowfullscreen`.
3. **Requisitos operativos en YouTube Studio:**
   - Visibilidad **Público** u **Oculto (Unlisted)** (nunca _Privado_) y casilla _"Permitir inserción"_ activada.

---

## 4. Separación en 4 Capas de Ingeniería

```text
Contenido (.mdx + registro books/)
        │
        ▼
Shell y Primitivas UI (Astro + CSS Tokens)  ◄──►  VideoCompanion (YouTube Lite)
        │
        ▼
Simuladores por Libro (src/labs/<book>/)
        │
        ├──► Motor Gráfico Compartido (src/engine/: CanvasSurface, Viewport2D, Animator)
        └──► Núcleo Matemático Puro  (src/math/: calculus, complex, fields, quantum)
```

### 4.1 Capa de Datos y Contenido (`src/data/books/` + `src/content/books/`)

- Cada libro define su árbol tipado (`BookManifest`: `slug`, `vol`, `title`, `subtitle`, `status`, `emblemType`, `parts[] → chapters[] → sections[]`).
- Desde `BookManifest` se derivan automáticamente:
  - Las rutas estáticas en `src/pages/[book]/[...section].astro`.
  - El Drawer del Índice y su buscador instantáneo.
  - El Breadcrumb (`Cap. 02 › 2.1 Operador diferencial`) y contador global (`04 / 20`).
  - Los enlaces `← Sección anterior` y `Siguiente sección →`.

### 4.2 Núcleo Matemático Puro (`src/math/`)

Código TypeScript **100% agnóstico del DOM y del Canvas**, reutilizable entre libros y verificable con pruebas unitarias en Vitest:

- `calculus.ts`: diferencias finitas $\mathcal{O}(h)$ y $\mathcal{O}(h^2)$, integración numérica (trapecio/Simpson), $D^2$.
- `complex.ts`: operaciones en $\mathbb{C}$, magnitud, fase y exponencial compleja $e^{i\theta}$.
- `fields.ts`: campos escalares/vectoriales 2D, $\nabla$, $\nabla\cdot$, $\nabla\times$ e integrador RK4.
- `quantum.ts`: autoestados, paquetes de onda, evolución temporal unitaria y valores esperados.

### 4.3 Motor Gráfico Compartido (`src/engine/`)

Primitivas ligeras de Canvas 2D compartidas por todos los libros:

- `CanvasSurface.ts`: gestiona `devicePixelRatio`, `ResizeObserver`, `PointerEvent` (mouse + touch) y redibujo automático al cambiar `data-mode`.
- `Viewport2D.ts`: transformaciones mundo $\leftrightarrow$ píxel, clipping, grilla calibrada, retículas ($\pi/8$) y cruces de registro (`+`).
- `Animator.ts`: transiciones con `requestAnimationFrame`, cancelación al interactuar y pausa automática fuera de viewport (`IntersectionObserver`) respetando `prefers-reduced-motion`.
- `themeTokens.ts`: puente único entre las variables CSS de Paleta A y los colores de dibujo del Canvas.

### 4.4 Componentes Compartidos y Simuladores (`src/components/` + `src/labs/`)

- **Shell:** `BookLayout.astro`, `SiteHeader.astro`, `TocDrawer.astro`, `ChapterHero.astro`, `HyperbolicEmblem.ts`, `CatalogHome.astro`.
- **Instrumentos:** `OperatorWidget.astro`, `VernierSlider.astro`, `ReadoutGrid.astro`, `LabDrawer.astro`, `PresetTrigger.astro`, `VideoCompanion.astro`.
- **Comunicación Prosa ↔ Simulador:** los `<PresetTrigger>` en MDX despachan un `CustomEvent('lab:preset')` dirigido al `id` del simulador, manteniendo la prosa completamente desacoplada de la implementación interna del Canvas.

---

## 5. Rendimiento, Accesibilidad y Calidad

- **Cero FOUC (Flash of Unstyled Theme):** micro-script inline síncrono en `<head>` lee `gl_labs_mode` / `prefers-color-scheme` y `gl_labs_toc_pinned` antes del primer pintado.
- **Dirty Rendering (0% CPU en reposo):** los simuladores estáticos solo redibujan ante eventos reales (slider, arrastre, resize, cambio de tema o animación puntual). Los simuladores con evolución continua se pausan al salir del viewport.
- **Accesibilidad:** controles con `aria-label`, `aria-expanded`, `aria-pressed`, lecturas `aria-live="polite"`, navegación completa por teclado (`I` / `⌘K` Índice, `Esc` cerrar, `T` tema) y foco visible.
- **Integridad de build:** `astro check` + `tsc --noEmit` + `vitest run` en CI antes de publicar.

---

## 6. Estructura de Carpetas del Repositorio

```text
labs-gauge-life/
├── docs/
│   ├── ux-ui/
│   │   ├── definiciones-esteticas.md
│   │   └── index.html                  # Prototipo interactivo de referencia
│   └── architecture/
│       └── arquitectura.md             # Este documento
├── public/
│   └── _redirects                      # Redirect estático opcional para modo 1 libro
├── src/
│   ├── data/
│   │   └── books/
│   │       ├── index.ts                # Registro maestro de libros (published/draft)
│   │       └── operadores.ts           # Árbol: Partes → Capítulos → Secciones
│   ├── content/
│   │   ├── config.ts                   # Esquema tipado de Content Collections (Astro)
│   │   └── books/
│   │       └── operadores/
│   │           ├── 01-reales/
│   │           └── 02-funciones/
│   │               └── 2-1-derivada.mdx
│   ├── styles/
│   │   ├── tokens.css                  # Paleta A (Claro / Grafito) y tipografía
│   │   └── global.css                  # Grano, prosa, drawer y controles vernier
│   ├── math/                           # Lógica numérica pura (0 DOM)
│   │   ├── calculus.ts
│   │   ├── complex.ts
│   │   ├── fields.ts
│   │   └── quantum.ts
│   ├── engine/                         # Motor Canvas 2D compartido
│   │   ├── CanvasSurface.ts
│   │   ├── Viewport2D.ts
│   │   ├── Animator.ts
│   │   ├── VerticalSelectorBand.ts     # Banda selectora vertical 3D reutilizable
│   │   └── themeTokens.ts
│   ├── components/
│   │   ├── shell/                      # SiteHeader, TocDrawer, ChapterHero, CatalogHome
│   │   └── media/                      # VideoCompanion (YouTube Lite Embed)
│   ├── labs/                           # Simuladores concretos en espejo 1:1 con src/content/books/
│   │   └── <libro>/
│   │       └── <capitulo>/
│   │           └── <seccion>/
│   │               ├── <Simulador>.astro
│   │               └── <Simulador>Lab.ts
│   ├── layouts/
│   │   ├── BaseLayout.astro            # Head anti-FOUC, fuentes, grano, tema
│   │   └── BookLayout.astro            # Header 2 niveles, Drawer, Hero, Footer
│   └── pages/
│       ├── index.astro                 # Home condicional (1 libro → entrada directa; >1 → catálogo)
│       ├── catalogo.astro              # Vista del catálogo de libros (siempre accesible)
│       └── [book]/
│           ├── index.astro             # Portada o redirección a la primera sección del libro
│           └── [...section].astro      # Generación estática de todas las secciones
└── tests/
    └── math/                           # Pruebas unitarias Vitest de rigor numérico
```
