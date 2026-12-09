# Especificación AI-DLC: Estrategia de Despliegue en AWS Amplify Hosting (Costo Mínimo)

- **Feature:** `deploy-aws-amplify`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md`
  - `package.json` (`astro@^7.4.14`, requisito `node >= 22.23.4`)
  - Repositorio remoto: `git@github.com:sasanchezramirez/labs-gauge-life.git` (rama `main`)

---

## 1. Objetivo y Alcance

Preparar el repositorio para desplegar `labs.gaugelife.me` en **AWS Amplify Hosting** en modo **100% estático (`WEB`)** desde la rama `main` de GitHub, minimizando al máximo el consumo de minutos de build, transferencia de datos y servicios auxiliares de AWS (costo \$0 en Free Tier y centavos/mes fuera de él), complementado con validación gratuita en **GitHub Actions** y una guía operativa paso a paso.

### Qué entra

1. **Fijación de versión de Node (`>= 22.23.4` requerido por Astro 7):**
   - `.nvmrc` con `22`.
   - Campo `engines` en `package.json` (`node: ">=22.23.4"`, `npm: ">=9.6.5"`).
2. **Build Specification de AWS Amplify (`amplify.yml`):**
   - Instalación/activación de Node 22 vía `nvm` en `preBuild`.
   - Instalación determinística con caché (`npm ci --cache .npm --prefer-offline`).
   - Ejecución de `ASTRO_TELEMETRY_DISABLED=1 npm run verify` (`astro check && tsc --noEmit && vitest run && astro build`) para impedir despliegues rotos.
   - Publicación de `dist/` (`baseDirectory: dist`, `files: ['**/*']`) con caché persistente de `.npm/**/*` y `node_modules/**/*` para acelerar builds y ahorrar minutos.
3. **Cabeceras HTTP de rendimiento y seguridad (`customHttp.yml`):**
   - Caché inmutable de 1 año (`public, max-age=31536000, immutable`) para `/_astro/**` (fuentes `@fontsource`, KaTeX, CSS y JS con hash), reduciendo transferencia saliente en Amplify.
   - Revalidación limpia (`public, max-age=0, must-revalidate`) para HTML.
   - Cabeceras de seguridad básicas (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) compatibles con `youtube-nocookie.com`.
4. **CI gratuito en GitHub Actions (`.github/workflows/ci.yml`):**
   - Ejecuta `npm ci` y `ASTRO_TELEMETRY_DISABLED=1 npm run verify` en `push` a `main` y en `pull_request` hacia `main`, usando `.nvmrc` y caché de `npm`, evitando gastar minutos de build de Amplify en PRs.
5. **Guía operativa de despliegue y control de costos (`docs/architecture/deploy-amplify.md`):**
   - Checklist paso a paso en AWS Amplify Console (conexión GitHub, plataforma `WEB` estática, solo rama `main`, PR previews desactivados).
   - Regla de rewrite `404` (`/<*>` → `/404.html`, estado `404 (Rewrite)`).
   - Configuración del subdominio `labs.gaugelife.me` mediante **CNAME en DNS externo** + certificado SSL gratuito de ACM (sin pagar Hosted Zone en Route 53).
   - Configuración de alerta gratuita en **AWS Budgets** (\$1 USD/mes) y tabla de costos estimados.
6. **Actualización menor en `docs/architecture/arquitectura.md`:**
   - Referenciar AWS Amplify Hosting (estático) y enlazar `deploy-amplify.md` en la sección de Stack Tecnológico.

### Qué NO entra

- Ejecución automática de `git push` ni creación de recursos en tu cuenta AWS vía CLI (la conexión OAuth de GitHub y los registros CNAME en tu proveedor DNS se hacen manualmente siguiendo la guía).
- Modos SSR/Compute de Amplify (`WEB_COMPUTE`) ni adaptadores de servidor (`@astrojs/node`, Lambda).
- Pull Request Previews en Amplify (desactivados deliberadamente para minimizar costo).
- Cambios en los libros publicados (`libro-1` y `aidlc` permanecen `published` para validar el primer deploy en vivo).
- Dependencias npm nuevas.

---

## 2. Archivos a Crear o Modificar

- **Crear:** `.nvmrc` — fija Node `22`.
- **Modificar:** `package.json` — añadir `"engines": { "node": ">=22.23.4", "npm": ">=9.6.5" }`.
- **Crear:** `amplify.yml` — build spec estático de AWS Amplify Hosting con Node 22, caché y `npm run verify`.
- **Crear:** `customHttp.yml` — cabeceras de caché inmutable para `/_astro/**` y seguridad HTTP en Amplify Hosting.
- **Crear:** `.github/workflows/ci.yml` — pipeline CI gratuito en GitHub Actions para `push` y `pull_request`.
- **Crear:** `docs/architecture/deploy-amplify.md` — guía operativa completa de deploy, DNS CNAME, 404 rewrite y control de costos.
- **Modificar:** `docs/architecture/arquitectura.md` — actualizar fila de hosting en §1 con enlace a `deploy-amplify.md`.

---

## 3. Contratos, Configuración Clave y Casos Borde

### 3.1 Compatibilidad Node 22 en AWS Amplify (`amplify.yml`)

- La imagen Amazon Linux 2023 de Amplify puede iniciar con una versión de Node inferior a `22.23.4`. El paso `preBuild` ejecuta `nvm install 22 && nvm use 22` (o carga `.nvmrc`) y valida `node -v` antes de `npm ci`, evitando fallos de build por versión incompatible con Astro 7.

### 3.2 Cabeceras y compatibilidad con `<VideoCompanion />` (`customHttp.yml`)

- `X-Frame-Options: SAMEORIGIN` protege al propio portal sin bloquear que el portal embeba iframes salientes de `https://www.youtube-nocookie.com`.
- `Referrer-Policy: strict-origin-when-cross-origin` coincide exactamente con el atributo `referrerpolicy` requerido por YouTube Embeds.

### 3.3 Casos borde contemplados

1. **Rutas inexistentes en Amplify Hosting:** sin una regla de rewrite explícita, Amplify devuelve una página 404 genérica de CloudFront/S3 en lugar de `dist/404.html`. La guía documenta la regla exacta `/<*>` → `/404.html` (`404 (Rewrite)`).
2. **Desincronización de caché entre HTML y `/_astro/*`:** los archivos en `/_astro/**` tienen hash de contenido en el nombre (seguros para `immutable`), mientras los `.html` usan `max-age=0, must-revalidate` para reflejar nuevos despliegues de inmediato.
3. **Protección de costos en cuenta personal:** al usar `WEB` estático, desactivar PR previews, cachear `node_modules`/`.npm`, mantener DNS externo vía CNAME y activar alerta de presupuesto en AWS Budgets (\$1/mes), el costo mensual esperado se mantiene en \$0 (Free Tier) o unos pocos centavos al mes posteriormente.
4. **Validación sintáctica YAML:** los tres archivos YAML (`amplify.yml`, `customHttp.yml`, `.github/workflows/ci.yml`) serán validados antes de cerrar Construcción.

---

## 4. Criterios de Verificación

1. **Verificación del proyecto:** `npm run verify` (`astro check && tsc --noEmit && vitest run && astro build`) pasa con 0 errores y 0 warnings.
2. **Integridad de configuración:**
   - `.nvmrc` contiene `22` y `package.json` declara `engines.node >= 22.23.4`.
   - `amplify.yml`, `customHttp.yml` y `.github/workflows/ci.yml` tienen sintaxis YAML válida y rutas coherentes (`baseDirectory: dist`, `npm run verify`, `/_astro/**`).
3. **Integridad de alcance:** `git status` confirma cero cambios en código fuente de `src/` o `tests/`, cero dependencias nuevas en `package.json` y `.agents/` ignorado.
