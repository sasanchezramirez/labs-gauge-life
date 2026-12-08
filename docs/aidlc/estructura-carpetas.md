# Especificación AI-DLC: Estructura de Carpetas Base

- **Feature:** `estructura-carpetas`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md` (§4 y §6)
  - `docs/ux-ui/definiciones-esteticas.md`

---

## 1. Objetivo y Alcance

Establecer el esqueleto inicial de directorios de `labs-gauge-life` alineado con las capas de ingeniería definidas en `docs/architecture/arquitectura.md`, garantizando su trazabilidad en Git antes de inicializar Astro o escribir código de producción.

### Qué entra

- Creación de las carpetas raíz de las capas principales de plataforma, código fuente y pruebas: `public/`, `src/` (con sus 9 capas principales) y `tests/`.
- Creación de un archivo vacío `.gitkeep` (0 bytes) en cada directorio hoja para que Git versione la estructura.
- Registro explícito de las decisiones técnicas acordadas durante Inception para mantener consistencia en fases posteriores.

### Qué NO entra

- Inicialización de proyecto Node/Astro (`package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`) ni instalación de dependencias.
- Creación de código fuente (`.ts`, `.astro`, `.css`, `.mdx`) ni de `src/content.config.ts`.
- Subcarpetas específicas de libros, capítulos o sub-grupos de componentes (como `src/data/books/`, `src/content/books/operadores/`, `src/components/{shell,media,lab}/`, `src/labs/operadores/ch01-reals/`, `src/pages/[book]/`, `tests/math/`), que se añadirán de forma incremental al implementar cada funcionalidad.
- Archivos específicos de hosting como `public/_redirects`.
- Modificación de archivos existentes en `docs/` o `.agents/`.

---

## 2. Decisiones Técnicas Acordadas (Referencia para Fases Futuras)

| Decisión | Acuerdo | Impacto en fases futuras |
| :--- | :--- | :--- |
| **Gestor de paquetes** | `npm` (v11.21.3 / Node v26.14.0 en el entorno) | Se usará `npm` cuando se inicialice Astro y Vitest. |
| **Astro y Content Layer** | Astro v5+ con `src/content.config.ts` | Se adopta la convención actual de Content Layer en lugar de la ruta legacy `src/content/config.ts` citada en `arquitectura.md` §6. |
| **Hosting estático** | Por definir (configuración neutra) | No se crea `public/_redirects` ni adaptaciones específicas de Cloudflare Pages / Netlify / GitHub Pages todavía. |
| **Granularidad inicial** | Solo capas principales de `public/`, `src/` y `tests/` | Las subcarpetas por libro, capítulo o subcapa se crearán en su feature correspondiente bajo AI-DLC. |

---

## 3. Archivos y Directorios a Crear

Se crearán **11 directorios** y **11 archivos `.gitkeep`** (sin modificar ningún archivo existente):

```text
labs-gauge-life/
├── public/
│   └── .gitkeep
├── src/
│   ├── components/
│   │   └── .gitkeep
│   ├── content/
│   │   └── .gitkeep
│   ├── data/
│   │   └── .gitkeep
│   ├── engine/
│   │   └── .gitkeep
│   ├── labs/
│   │   └── .gitkeep
│   ├── layouts/
│   │   └── .gitkeep
│   ├── math/
│   │   └── .gitkeep
│   ├── pages/
│   │   └── .gitkeep
│   └── styles/
│       └── .gitkeep
└── tests/
    └── .gitkeep
```

### Mapa de responsabilidades por capa

| Directorio | Capa (`arquitectura.md`) | Responsabilidad futura |
| :--- | :--- | :--- |
| `public/` | Recursos estáticos | Assets servidos tal cual en raíz (favicons, imágenes estáticas y, si aplica según hosting, reglas de redirección). |
| `src/data/` | Capa 1 — Datos | Registros tipados de libros y árboles de navegación (`BookManifest`). |
| `src/content/` | Capa 1 — Contenido | Colecciones editoriales en MDX por libro/capítulo/sección (configuradas a futuro desde `src/content.config.ts`). |
| `src/styles/` | Capa 2 — Shell / Estilos | Tokens CSS de Paleta A (Claro / Grafito), tipografía y estilos globales. |
| `src/math/` | Capa 4 — Núcleo Matemático | Algoritmos numéricos puros en TypeScript, 100% agnósticos del DOM y Canvas. |
| `src/engine/` | Capa 3 — Motor Gráfico | Primitivas compartidas de Canvas 2D (`CanvasSurface`, `Viewport2D`, `Animator`, puente de tokens). |
| `src/components/` | Capa 2 — UI Compartida | Componentes reutilizables de Shell, Media (`VideoCompanion`) e Instrumentos de laboratorio. |
| `src/labs/` | Capa 4 — Simuladores | Simuladores interactivos organizados por libro y capítulo. |
| `src/layouts/` | Capa 2 — Plantillas | Layouts base (`BaseLayout`, `BookLayout`) con protección anti-FOUC y estructura de lectura. |
| `src/pages/` | Enrutamiento estático | Rutas estáticas (home condicional `/`, `/catalogo`, rutas multi-libro `[book]/`). |
| `tests/` | Calidad y rigor numérico | Suites unitarias de Vitest (especialmente para `src/math/`). |

---

## 4. Contratos, Convenciones y Casos Borde

### Convenciones estructurales de frontera

1. **Aislamiento del núcleo matemático:** `src/math/` no deberá importar APIs del DOM, `window`, `document` ni `src/engine/`.
2. **Separación motor vs. simulador:** `src/engine/` alojará primitivas gráficas genéricas reutilizables entre libros; la lógica específica de cada capítulo/simulador vivirá en `src/labs/`.
3. **Convención de Content Layer (Astro v5+):** cuando se inicialice Astro, el archivo de esquema se ubicará en `src/content.config.ts` (en `src/`, no dentro de `src/content/`).

### Casos borde

- **Tracking en Git de carpetas vacías:** Git ignora directorios sin archivos. Cada directorio terminal incluye un `.gitkeep` vacío (0 bytes), que podrá eliminarse en el commit en que el directorio reciba su primer archivo real.
- **No contaminación del repositorio:** no se crearán archivos temporales, `package.json` ni `node_modules/` en esta fase.
- **Preservación de artefactos existentes:** las carpetas `docs/` y `.agents/` permanecen intactas (solo se agrega esta especificación en `docs/aidlc/estructura-carpetas.md`).

---

## 5. Criterios de Verificación

Durante la fase de Construction se validará lo siguiente mediante comandos en consola:

1. **Existencia exacta del árbol:** `find public src tests -maxdepth 3` devuelve únicamente los 11 directorios y 11 archivos `.gitkeep` listados en la sección 3.
2. **Integridad de `.gitkeep`:** todos los archivos `.gitkeep` tienen tamaño `0` bytes (`find public src tests -name .gitkeep -size +0c` devuelve salida vacía).
3. **Cero desviaciones de alcance:** `git status --short` confirma que no se modificaron archivos previos en `docs/` ni `.agents/`, y que no existen archivos de configuración ni código fuente fuera de lo aprobado.
