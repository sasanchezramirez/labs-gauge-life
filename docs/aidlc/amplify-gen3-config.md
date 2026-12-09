# Especificación AI-DLC: Configuración Declarativa AWS Amplify Gen 3 y Fallback 404

- **Feature:** `amplify-gen3-config`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/deploy-amplify.md`
  - `docs/aidlc/deploy-aws-amplify.md` (iteración anterior orientada a Gen 1/2)

---

## 1. Objetivo y Alcance

Migrar la configuración declarativa del repositorio al estándar oficial de **AWS Amplify Gen 3** mediante `amplify.jsonc` para resolver dos puntos observados en consola y producción:

1. Evitar que Amplify Gen 3 sobrescriba o asuma `output_directory: .amplify` (dejando `"dist"` declarado en el repositorio).
2. Servir la página visual `dist/404.html` ante rutas inexistentes mediante `"spa_fallback": "/404.html"` (en lugar de mostrar `"Not Found"` en texto plano), protegiendo `404.astro` contra indexación con `noindex`.

### Qué entra

1. **Crear `amplify.jsonc` en la raíz del repositorio:**
   - Entornos `production` y `preview`.
   - Bloque `deploy` con `install: "npm ci"`, `build: "ASTRO_TELEMETRY_DISABLED=1 npm run verify"` y `output_directory: "dist"`.
   - Propiedad `"spa_fallback": "/404.html"` en el nivel raíz.
2. **Proteger SEO en `src/pages/404.astro`:**
   - Añadir `<meta name="robots" content="noindex" />` en `<Fragment slot="head">` dentro de `BaseLayout`, evitando que los buscadores indexen rutas inexistentes si `spa_fallback` las entrega con HTTP `200`.
3. **Eliminar archivos legacy de Amplify Gen 1/2 ignorados por Gen 3:**
   - Eliminar `amplify.yml` y `customHttp.yml`.
4. **Actualizar la guía `docs/architecture/deploy-amplify.md`:**
   - Reflejar que `amplify.jsonc` ya forma parte del repositorio (eliminando la nota de archivos legacy `amplify.yml` / `customHttp.yml` y actualizando la sección 4 para explicar el funcionamiento y matiz `noindex` de `"spa_fallback": "/404.html"`).

### Qué NO entra

- Cambio a modo SSR (`output: 'server'`) ni instalación de `@aws-amplifygen3/adapter-astro`.
- Modificación de `.github/workflows/ci.yml`, `.nvmrc`, `package.json`, `src/data/` o contenido MDX.
- Dependencias npm nuevas.

---

## 2. Archivos a Crear, Modificar o Eliminar

- **Crear:** `amplify.jsonc`
- **Modificar:** `src/pages/404.astro`
- **Modificar:** `docs/architecture/deploy-amplify.md`
- **Eliminar:** `amplify.yml`, `customHttp.yml`

---

## 3. Contratos y Casos Borde

### 3.1 Contrato de `amplify.jsonc`

```jsonc
{
  "name": "labs-gauge-life",
  "env": {
    "production": {},
    "preview": {}
  },
  "deploy": {
    "install": "npm ci",
    "build": "ASTRO_TELEMETRY_DISABLED=1 npm run verify",
    "output_directory": "dist"
  },
  "spa_fallback": "/404.html"
}
```

### 3.2 Casos borde contemplados

1. **Assets estáticos inexistentes con extensión (`/assets/no-existe.js`, `.css`, `.woff2`):** en Amplify Gen 3, `spa_fallback` no intercepta peticiones con extensión de archivo, por lo que siguen devolviendo `404 Not Found` sin servir HTML por error.
2. **Rutas existentes reales (`/`, `/catalogo/`, `/libro-1/...`, `/aidlc/...`):** coinciden con archivos físicos en `dist/` y se sirven directamente sin pasar por `spa_fallback`.
3. **Rutas inexistentes sin extensión (`/ruta-inexistente`):** Amplify Gen 3 sirve `dist/404.html`; la etiqueta `<meta name="robots" content="noindex" />` en `404.astro` impide su indexación en buscadores aunque el edge devuelva HTTP `200`.
4. **Override en consola:** si en la consola de Amplify Gen 3 (`Settings → Build`) se configuró manualmente el build antes de subir `amplify.jsonc`, se documenta verificar en `Settings → Build` que `Output directory` siga en `dist` y `Build command` en `npm run verify`.

---

## 4. Criterios de Verificación

1. **Validez de `amplify.jsonc`:** parser JSON válido confirmando claves `name`, `env`, `deploy` (`output_directory === "dist"`) y `spa_fallback === "/404.html"`.
2. **Validación completa del proyecto:** `ASTRO_TELEMETRY_DISABLED=1 npm run verify` pasa con `0` errores y `0` warnings en `astro check`, `tsc --noEmit`, `vitest run` y `astro build`.
3. **Inspección de `dist/404.html`:** contiene `<meta name="robots" content="noindex">` y las rutas `/`, `/catalogo/`, `/aidlc/...` no contienen `noindex`.
4. **Limpieza:** `amplify.yml` y `customHttp.yml` eliminados del árbol del repositorio.
