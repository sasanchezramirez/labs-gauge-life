# Especificación AI-DLC: Navegación Periférica en Esquinas (Desktop) y Barra Auto-Hide (Mobile)

- **Feature:** `navegacion-esquinas`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/ux-ui/definiciones-esteticas.md` (§1, §2.3, §4.1, §4.2)
  - `docs/ux-ui/propuesta-glass-material.html` (Nav `1 · Esquinas` + barra `.autohide-bar` en `< 1024px`)

---

## 1. Objetivo y Alcance

Reemplazar la cápsula flotante fija superior (`.floating-nav`) por el nuevo sistema de navegación silenciosa definido en `docs/ux-ui/definiciones-esteticas.md` §4.1: **controles periféricos en Liquid Glass en las esquinas en desktop (`≥ 1024px`)**, **cabecera editorial estática** en el flujo del documento, **barra superior delgada *auto-hide* en tablet/mobile (`< 1024px`)** y **filete de progreso de lectura de `2px`** fijo en el borde superior absoluto del viewport.

### Qué entra

1. **Línea de progreso silenciosa (`.top-progress-track` / `.top-progress-fill`):**
   - Fija en `top: 0`, ancho completo, `height: 2px`, color `--output`, `z-index: 125`, `pointer-events: none` (activa en vistas de libro).
2. **Navegación periférica en esquinas en Desktop (`≥ 1024px`):**
   - **Esquina superior izquierda (`top: 20px; left: 20px`, `.nav-corners-left`):** píldora compacta Liquid Glass **`☰ Índice`** (`.corner-pill-btn.liquid-glass.js-open-toc`) en páginas de libro; se oculta suavemente cuando el índice está fijado en `≥ 1280px` (`body.has-toc.toc-pinned`). En páginas sin índice (catálogo, 404) no se renderiza botón izquierdo redundante.
   - **Esquina superior derecha (`top: 20px; right: 20px`, `.nav-corners-right`):** botón circular Liquid Glass de `40×40px` **`☾ / ☀`** (`.corner-icon-btn.liquid-glass.js-toggle-mode`) para alternar Claro / Oscuro en todas las páginas.
   - **Cabecera editorial estática (`.static-top-row`):** en el flujo normal del documento (desaparece al hacer scroll, sin caja ni borde), mostrando punto carmesí + `labs.gaugelife.me` (y `/ <Libro> · <Código>` en vistas de libro) a la izquierda y `← gaugelife.me` a la derecha.
3. **Barra superior delgada *auto-hide* en Tablet/Mobile (`< 1024px`, `.autohide-bar`):**
   - `height: 48px`, borde a borde, transparente en el tope (`scrollY <= 24`), adquiere superficie Liquid Glass (`.is-scrolled`) al bajar, se oculta suavemente (`translateY(-100%)`, `.is-hidden`) al hacer scroll descendente (`delta > 8` y `scrollY > 48`) y reaparece al subir (`delta < -6` o `scrollY <= 48`).
   - En modo libro: `☰ Índice` + breadcrumb compacto (`<Libro> · <Sección>`) a la izquierda y botón `☾ / ☀` (más `← gaugelife.me` en ancho intermedio) a la derecha.
   - En modo catálogo/404: marca `labs.gaugelife.me` a la izquierda y `← gaugelife.me` + botón `☾ / ☀` a la derecha.
4. **Actualización de controladores cliente:**
   - `BaseLayout.astro`: controlar los botones `.js-toggle-mode` (actualizando el icono `☾` en modo claro / `☀` en modo oscuro y su `aria-label`), manteniendo `gl_labs_mode`, atajo `T` y evento `labs:theme-change`, y gestionando el scroll *auto-hide* de `#autohide-bar` en todas las páginas (también en catálogo y 404).
   - `TocDrawer.astro`: vincular todos los triggers `.js-open-toc` (esquina desktop + barra mobile) manteniendo sincronizado `aria-expanded`, y actualizar `#top-progress-fill` con `requestAnimationFrame` en scroll.
5. **Limpieza CSS:** retirar estilos obsoletos de la cápsula anterior (`.floating-nav-wrap`, `.floating-nav`, `.toc-pill-btn`, `.mode-pill`, `.mode-opt`, `.nav-progress-*`).

### Qué NO entra

- Selector de prototipo entre 3 modos de navegación (`1 · Esquinas`, `2 · Auto-hide`, `3 · Dock inferior`) ni dock inferior (`bottom-dock`).
- Cambios en `TocDrawer` interno (salvo la sincronización de múltiples botones `.js-open-toc` y `#top-progress-fill`), `ChapterHero`, `CatalogHome`, `VideoCompanion`, `tokens.css` ni archivos MDX.
- Dependencias nuevas.

---

## 2. Archivos a Modificar

- **Modificar:** `src/components/shell/SiteHeader.astro` — reemplazar la cápsula flotante por `.top-progress-track` (condicional a libro), `.nav-corners-left` (condicional a libro), `.nav-corners-right`, `.autohide-bar` y `.static-top-row`.
- **Modificar:** `src/layouts/BaseLayout.astro` — actualizar el controlador de tema para `.js-toggle-mode` (`☾ / ☀` + `aria-label` dinámico) y agregar el listener pasivo de *auto-hide* de `#autohide-bar`.
- **Modificar:** `src/layouts/BookLayout.astro` — pasar `sectionCode` (para `.static-top-row`: `<Libro> · <Código>`) además de `bookTitle`, `bookHref` y `sectionLabel` a `SiteHeader.astro`.
- **Modificar:** `src/components/shell/TocDrawer.astro` — conectar múltiples triggers `.js-open-toc` (`querySelectorAll`) y apuntar la barra de progreso de lectura a `#top-progress-fill`.
- **Modificar:** `src/styles/global.css` — reemplazar la sección 1 (`.floating-nav`) por los estilos de `.top-progress-track`, `.nav-corners-left`, `.nav-corners-right`, `.autohide-bar`, `.static-top-row` y sus breakpoints (`1024px` y `1280px`).

---

## 3. Contratos, Interfaces Clave y Casos Borde

### 3.1 Props de `SiteHeader.astro`

```ts
export interface Props {
  homeHref?: string;
  showBookBar?: boolean;
  bookTitle?: string;
  bookHref?: string;
  sectionCode?: string;
  sectionLabel?: string;
}
```

### 3.2 Casos borde contemplados

1. **Drawer fijado en desktop ancho (`≥ 1280px`):** `body.has-toc.toc-pinned .nav-corners-left` se oculta (`opacity: 0; pointer-events: none; transform: translateX(-12px)`) para no solaparse con `.toc-sheet`, y el botón de esquina derecha permanece siempre accesible.
2. **Transición responsive en `1024px`:** en `≥ 1024px` solo se ven `.nav-corners-*` y `.static-top-row`; en `< 1024px` solo se ve `.autohide-bar` y `.page-shell` agrega margen superior (`padding-top: 68px`) para que el contenido nunca quede tapado en el tope.
3. **Scroll *auto-hide* con índice abierto o en el tope:** si `body.toc-open` está activo o `window.scrollY <= 48`, `.autohide-bar` nunca se oculta; al cambiar de tamaño de ventana por encima de `1024px` se limpia `.is-hidden`.
4. **Páginas sin índice (`/` catálogo, `/catalogo`, `/404`):** no se renderizan `.top-progress-track` ni `.nav-corners-left`, evitando botones huérfanos sin `toc-sheet`, mientras `.nav-corners-right` (`☾ / ☀`), `.static-top-row` y `.autohide-bar` (mobile) funcionan completos.
5. **Accesibilidad del botón único de tema (`☾ / ☀`):** sincronizado al cargar y tras cada toggle (`T` o clic) con `aria-label` descriptivo (`"Cambiar a modo oscuro"` / `"Cambiar a modo claro"`).

---

## 4. Criterios de Verificación

1. **Chequeo de tipos y Astro:** `npm run check` (`astro check && tsc --noEmit`) pasa con 0 errores y 0 warnings.
2. **Pruebas unitarias:** `npm run test` (`vitest run`) pasa 15/15 tests.
3. **Build estático:** `npm run build` genera las 20 páginas estáticas limpiamente.
4. **Verificación de salida estática (`dist/`):** confirmar que:
   - Existen `.top-progress-track`, `.nav-corners-left`, `.nav-corners-right`, `.autohide-bar`, `.static-top-row`, `.js-open-toc` y `.js-toggle-mode` en páginas de libro.
   - En `dist/index.html` (catálogo) existen `.nav-corners-right`, `.static-top-row` y `.autohide-bar`, y **no** existen `.nav-corners-left` ni `.top-progress-track`.
   - No quedan referencias a `.floating-nav` en el HTML ni en el CSS generado.
