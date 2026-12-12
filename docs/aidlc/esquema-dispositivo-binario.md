# Especificación AI-DLC: Esquema Interactivo del Dispositivo con Zoom (`0.1 Operar con bits`)

- **Feature:** `esquema-dispositivo-binario`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md` (§4 Separación en 4 Capas y convención espejo `src/labs/<libro>/<capítulo>/<sección>/`)
  - `docs/ux-ui/definiciones-esteticas.md` (Tinta + Carmesí, diseño editorial abierto sin cajas anidadas)
  - `src/content/books/viendo-operadores/00-operando-bits/operar-con-bits.mdx`

---

## 1. Objetivo y Alcance

Crear un esquema interactivo sin contenedor visual que se adapta automáticamente a la perspectiva del dispositivo del lector (**teléfono en móvil**, **portátil/PC en escritorio**), con cotas arquitectónicas clickeables hacia **Cámara**, **CPU** y **Batería**. Al hacer clic en cualquier cota, el plano realiza un **zoom in-situ** hacia ese componente y despliega su explicación abierta (editable directamente desde `operar-con-bits.mdx` mediante slots con nombre; inicialmente con *Lorem ipsum*).

### Qué entra

1. **Componente interactivo en espejo 1:1 (`src/labs/viendo-operadores/00-operando-bits/operar-con-bits/DeviceBinaryExplorer.astro`):**
   - **Adaptación automática por viewport (sin flash SSR):**
     - **Móvil (`< 768px`):** silueta arquitectónica de **teléfono vertical** con marco de pantalla y 3 cotas fieles al boceto:
       - Parte superior central (círculo punteado en lente) → cota **`Ver cámara`**.
       - Centro del dispositivo → cota **`Ver CPU`**.
       - Parte inferior central → cota **`Ver batería`**.
     - **Escritorio (`≥ 768px`):** silueta arquitectónica de **portátil/PC** (pantalla abierta + base/teclado en perspectiva) con 3 cotas fieles al boceto:
       - Borde superior central de la pantalla (círculo punteado en webcam) → cota **`Ver cámara`**.
       - Base inferior izquierda → cota **`Ver batería`**.
       - Base inferior derecha → cota **`Ver CPU`**.
   - **Zoom in-situ suave (SVG vectorial nítido a cualquier escala):**
     - Al hacer clic en una cota o en su punto de anclaje:
       - El plano SVG acerca suavemente (`transform: translate + scale` con curva `--ease-spring`) el componente seleccionado y revela un micro-detalle geométrico interno (anillos de lente en Cámara, matriz/pines en CPU, celdas en Batería) en **Tinta + Carmesí**.
       - Se despliega la zona abierta de detalle editorial (al costado en escritorio / debajo en móvil, separada solo por filete `1px solid var(--rule)`, sin tarjeta envolvente ni modal bloqueante) con:
         - Título del componente y botón discreto **`← Volver`** (también accesible con tecla `Esc`).
         - Píldoras rápidas (`Cámara`, `CPU`, `Batería`) para saltar entre componentes sin tener que salir primero.
         - Contenido proveniente de los slots MDX (`slot="camara"`, `slot="cpu"`, `slot="bateria"`).
   - **Accesibilidad y rendimiento:**
     - Cotas interactivas con `<button>`, foco visible (`:focus-visible`), `aria-expanded`, `aria-controls`, `Escape` para regresar a la vista general y respeto estricto a `prefers-reduced-motion: reduce`.
     - 0% CPU en reposo y compatibilidad total con tema Claro y Oscuro mediante tokens CSS (`--input`, `--output`, `--rule-strong`, `--text-muted`).
2. **Estilos editoriales abiertos (`src/styles/global.css`):**
   - Estilos para `.device-explorer`, `.device-stage` (sin tarjeta ni sombra pesada), cotas interactivas, transición de zoom, micro-detalles internos y panel de lectura abierto `.device-detail`.
3. **Integración MDX con slots editables (`src/content/books/viendo-operadores/00-operando-bits/operar-con-bits.mdx`):**
   - Importar y renderizar `<DeviceBinaryExplorer>` debajo del párrafo final existente con tres bloques `<Fragment slot="camara">`, `<Fragment slot="cpu">` y `<Fragment slot="bateria">` poblados inicialmente con *Lorem ipsum* listos para ser reemplazados por prosa real y fórmulas $\LaTeX$.

### Qué NO entra

- Textos reales definitivos de Cámara, CPU y Batería (se deja *Lorem ipsum* por solicitud explícita del autor).
- Modales bloqueantes, tarjetas anidadas, librerías externas de diagramación o detección invasiva de User-Agent del navegador (la adaptación responde limpiamente al ancho de viewport CSS `< 768px` / `≥ 768px`).

---

## 2. Archivos a Crear o Modificar

- **Crear:** `src/labs/viendo-operadores/00-operando-bits/operar-con-bits/DeviceBinaryExplorer.astro`
- **Modificar:** `src/styles/global.css` — añadir estilos abiertos del explorador de dispositivo y zoom responsivo.
- **Modificar:** `src/content/books/viendo-operadores/00-operando-bits/operar-con-bits.mdx` — insertar `<DeviceBinaryExplorer>` con slots `camara`, `cpu` y `bateria` en *Lorem ipsum*.

---

## 3. Contratos y Casos Borde

### 3.1 Contrato del componente Astro

```astro
<DeviceBinaryExplorer>
  <Fragment slot="camara">...</Fragment>
  <Fragment slot="cpu">...</Fragment>
  <Fragment slot="bateria">...</Fragment>
</DeviceBinaryExplorer>
```

Identificadores internos: `'camara' | 'cpu' | 'bateria'`.

### 3.2 Casos borde contemplados

1. **Cambio de tamaño de ventana (móvil ↔ escritorio) durante el zoom:** al pasar el umbral de `768px` mientras hay un componente ampliado, el estado activo (`camara` / `cpu` / `bateria`) se conserva intacto y el zoom se aplica automáticamente sobre la geometría correspondiente al viewport actual.
2. **Pantallas muy estrechas (`320px–400px`):** el `viewBox` del esquema móvil reserva margen derecho suficiente para que las etiquetas `Ver cámara`, `Ver CPU` y `Ver batería` nunca se recorten ni generen scroll horizontal.
3. **Contraste Claro / Oscuro:** todos los trazos usan variables CSS semánticas (`--input`, `--output`, `--text-muted`, `--rule-strong`), adaptándose automáticamente al alternar `data-mode`.
4. **Teclado y `prefers-reduced-motion`:** navegar con `Tab` + `Enter` amplía el componente, `Esc` vuelve a la vista general, y con movimiento reducido el encuadre cambia sin animación.

---

## 4. Criterios de Verificación

1. `ASTRO_TELEMETRY_DISABLED=1 npm run verify` pasa con `0` errores, `0` warnings y `100%` de pruebas Vitest en verde.
2. El HTML generado en `dist/viendo-operadores/00-operando-bits/operar-con-bits/index.html` contiene ambos planos responsivos (móvil y escritorio), las cotas `Ver cámara`, `Ver CPU`, `Ver batería` y los tres bloques de contenido (`camara`, `cpu`, `bateria`).
3. Sin nuevas dependencias npm ni contenedores tipo tarjeta alrededor del esquema.
