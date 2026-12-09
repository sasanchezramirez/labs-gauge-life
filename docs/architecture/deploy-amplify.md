# Guía de Despliegue — AWS Amplify Hosting (`labs.gaugelife.me`)

Guía operativa para desplegar **`labs.gaugelife.me`** desde GitHub (`sasanchezramirez/labs-gauge-life`, rama `main`) hacia **AWS Amplify Hosting** en modo **100% estático (`WEB`)**, optimizada para **costo \$0 en Free Tier** y mínimo costo posible fuera de él.

---

## 1. Decisiones de Optimización de Costos

| Estrategia | Implementación en este repositorio | Ahorro / Impacto |
| :--- | :--- | :--- |
| **Sitio 100% estático (`WEB`)** | Astro con `output: 'static'` → publica solo `dist/` | **\$0 de cómputo/Lambda** (sin costos de SSR `WEB_COMPUTE`) |
| **Builds cortos con caché** | `amplify.yml` cachea `.npm/**/*` y `node_modules/**/*` y usa `npm ci --prefer-offline` | Builds de ~30–60 s (mínimo consumo de minutos de build) |
| **CI gratis antes de Amplify** | `.github/workflows/ci.yml` valida `npm run verify` en PRs y pushes | Evita gastar minutos de Amplify en commits rotos o pruebas |
| **Solo rama `main`** | Sin *Pull Request Previews* activados en Amplify | Cero builds redundantes por PRs abiertos |
| **Caché inmutable de assets** | `customHttp.yml` aplica `max-age=31536000, immutable` a `/_astro/**/*` | Reduce transferencia saliente (*Data Transfer Out*) |
| **DNS externo vía CNAME** | Subdominio `labs.gaugelife.me` apuntando por CNAME desde tu proveedor DNS actual | Evita pagar **\$0.50/mes** por Hosted Zone en AWS Route 53 + certificado SSL **gratis** con ACM |

### Costos de referencia de AWS Amplify Hosting (Estático `WEB`)

- **Free Tier (primeros 12 meses en cuenta AWS elegible):** 1,000 minutos de build/mes, 5 GB de almacenamiento y 15 GB de transferencia saliente/mes → **\$0/mes**.
- **Después del Free Tier (pago por uso):** ~\$0.01 por minuto de build, \$0.023 por GB almacenado/mes y \$0.15 por GB servido. Para un sitio personal estático con pocos MB y pocos despliegues al mes, el gasto suele rondar **centavos al mes**.

---

## 2. Archivos de Configuración en el Repositorio

- **`.nvmrc` (`22`) y `package.json` (`engines.node >= 22.23.4`):** fijan Node 22, obligatorio para Astro 7.
- **`amplify.yml`:** activa Node 22 con `nvm`, instala dependencias desde caché, ejecuta `npm run verify` (`astro check`, `tsc --noEmit`, `vitest run`, `astro build`) y publica `dist/`.
- **`customHttp.yml`:** configura cabeceras de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) y políticas de caché diferenciadas para `/_astro/**/*` y HTML.
- **`.github/workflows/ci.yml`:** corre `npm run verify` automáticamente en GitHub Actions en `push` y `pull_request` hacia `main`.

---

## 3. Paso a Paso en AWS Amplify Console

### 3.1 Subir los cambios a GitHub

Antes de crear la app en AWS, valida localmente y sube tu rama `main`:

```bash
npm run verify
git status
# Haz commit de tus cambios y sube a GitHub:
git push origin main
```

### 3.2 Crear la aplicación en AWS Amplify

1. Ingresa a la consola de **AWS Amplify** en la región más cercana a tu audiencia (por ejemplo, `us-east-1` N. Virginia).
2. Haz clic en **Create new app** → elige **GitHub** y autoriza el acceso (recomendado: conceder acceso **solo** al repositorio `sasanchezramirez/labs-gauge-life`).
3. Selecciona:
   - **Repository:** `sasanchezramirez/labs-gauge-life`
   - **Branch:** `main`
4. En **App settings**:
   - Verifica que Amplify detecta automáticamente el archivo **`amplify.yml`** del repositorio.
   - Verifica que el tipo de hosting es **estático (`WEB`)**, sin configuración SSR.
5. Completa el asistente con **Save and deploy**. Amplify instalará Node 22, ejecutará `npm run verify` y publicará tu sitio en una URL temporal `https://main.<app-id>.amplifyapp.com`.

### 3.3 Confirmar que PR Previews estén desactivados

En el menú lateral de tu app en Amplify: **Hosting → Previews** → confirma que los previews automáticos de Pull Requests estén **desactivados** para no consumir minutos de build extra.

---

## 4. Configurar Página `404.html` (Rewrites & Redirects)

Para que cualquier ruta inexistente responda con HTTP `404` real usando tu página `src/pages/404.astro` (en lugar de un error genérico de CloudFront):

1. En Amplify Console ve a **Hosting → Rewrites and redirects** → **Manage redirects**.
2. Agrega esta regla al final de la lista:

| Source address | Target address | Type |
| :--- | :--- | :--- |
| `/<*>` | `/404.html` | `404 (Rewrite)` |

3. Guarda los cambios y prueba visitando `/ruta-inexistente` en tu URL de Amplify.

---

## 5. Conectar el Dominio Personalizado `labs.gaugelife.me` (sin Route 53)

1. En Amplify Console ve a **Hosting → Custom domains** → **Add domain**.
2. Escribe `gaugelife.me` y haz clic en **Configure domain**.
3. **Desmarca** el dominio raíz (`gaugelife.me`) y `www` si ya viven en otro proveedor; deja **solo el subdominio**:
   - Subdominio: **`labs`** → rama **`main`**.
4. Amplify generará un certificado SSL/TLS gratuito (ACM) y te entregará **dos registros `CNAME`**:
   - **CNAME 1 (validación SSL):** `_xxxx.labs.gaugelife.me` → `_yyyy.acm-validations.aws.`
   - **CNAME 2 (tráfico web):** `labs.gaugelife.me` → `dxxxxxxxx.cloudfront.net`
5. Crea ambos registros `CNAME` en el panel DNS donde ya gestionas `gaugelife.me` (si usas Cloudflare, configura el CNAME 1 en **DNS only / nube gris** para que ACM pueda validar el certificado).
6. Espera entre 5 y 30 minutos hasta que el estado cambie a **Available** con HTTPS activo en `https://labs.gaugelife.me`.

---

## 6. Alerta Gratuita de Presupuesto (AWS Budgets)

Para garantizar tranquilidad en tu cuenta personal:

1. Abre **AWS Billing and Cost Management → Budgets → Create budget**.
2. Elige **Use a template (simplified) → Zero spend budget** (o **Monthly cost budget** de `$1.00 USD`).
3. Ingresa tu correo electrónico para recibir alerta inmediata si en algún mes aparece cualquier cargo por encima del umbral configurado.

---

## 7. Flujo Diario de Publicación

1. Desarrolla y revisa localmente con `npm run dev` y `npm run verify`.
2. Para cambios en revisión, abre Pull Request hacia `main`: **GitHub Actions** valida gratis `astro check`, `tsc`, `vitest` y `astro build` sin gastar minutos de Amplify.
3. Al hacer merge o `git push origin main`, **AWS Amplify** ejecuta automáticamente el despliegue estático en `https://labs.gaugelife.me`.
