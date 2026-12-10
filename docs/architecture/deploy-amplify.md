# Guía de Despliegue — AWS Amplify Gen 3 (`labs.gaugelife.me`)

Guía operativa adaptada exactamente a **AWS Amplify Gen 3** (la consola con `Deployments`, `Environments`, `Domains` y `Settings`) para desplegar **`labs.gaugelife.me`** desde GitHub (`sasanchezramirez/labs-gauge-life`, rama `main`) como **sitio 100% estático** en el **Plan Basic (\$0/mes)**.

---

## 1. Costos y Estrategia de Ahorro en Amplify Gen 3

En **Amplify Gen 3**, el cobro cambió de minutos sueltos a planes por nivel (**Basic \$0/mes**, Pro \$20/mes, Pro Plus \$45/mes):

| Estrategia | Cómo aplicarla en este proyecto | Impacto en costo |
| :--- | :--- | :--- |
| **Plan Basic (\$0/mes)** | Mantener la app dentro de los límites gratuitos (1 app con sus 2 entornos base: `production` y `preview`, sin agregar bases de datos ni pulsar *Upgrade*) | **\$0/mes** |
| **Sitio 100% estático** | Astro con `output: 'static'` compilando a `dist/`, sin adaptador SSR ni funciones de servidor | Cero consumo de cómputo backend |
| **CI gratuito en GitHub Actions** | `.github/workflows/ci.yml` valida `npm run verify` (`astro check`, `tsc`, `vitest`, `astro build`) en cada PR y `push` | Detecta errores gratis antes de tocar AWS |
| **Evitar despliegues innecesarios en `preview`** | En Basic vienen 2 entornos (`production` en `main` y `preview` en `*, !main`). Trabaja en local o en PRs validados con GitHub Actions y evita crear múltiples ramas remotas activas en tu repo | Mantiene tu flujo simple y dentro del límite gratuito |
| **DNS externo vía CNAME** | Conectar el subdominio `labs.gaugelife.me` desde tu proveedor DNS actual usando **Domains** en Amplify | Evita pagar **\$0.50/mes** por Hosted Zone en AWS Route 53 + certificado SSL **gratis** con ACM |

---

## 2. Archivos de Configuración en el Repositorio

- **`amplify.jsonc`:** archivo declarativo oficial de **Amplify Gen 3** en la raíz del proyecto. Declara `output_directory: "dist"`, el comando `ASTRO_TELEMETRY_DISABLED=1 npm run verify` y `"spa_fallback": "/404.html"`.
- **`.nvmrc` (`22`) y `package.json` (`engines.node >= 22.23.4`):** declaran Node 22 (requisito mínimo de Astro 7.4.14).
- **`.github/workflows/ci.yml`:** ejecuta `npm run verify` en GitHub Actions sin costo.

---

## 3. Paso a Paso en AWS Amplify Gen 3 Console

### 3.1 Validar y subir cambios a GitHub

```bash
ASTRO_TELEMETRY_DISABLED=1 npm run verify
git status
git push origin main
```

### 3.2 Conectar el repositorio (si aún no creaste la app)

1. Entra a **AWS Amplify Console** y crea una nueva app conectada a **GitHub**.
2. Autoriza únicamente el repositorio **`sasanchezramirez/labs-gauge-life`**.
3. En la configuración inicial (o inmediatamente después en **Settings → Build**), revisa los campos del build según el paso 3.3.

### 3.3 Verificar `Build` en Consola (`dist`, NO `.amplify`)

Aunque `amplify.jsonc` ya declara `"output_directory": "dist"` en el repositorio, si la app se creó antes en consola y Amplify Gen 3 guardó un *override* manual con `.amplify`, el despliegue fallará con:
`build output directory does not exist: output_directory is an adapter directory (.omega/.amplify) but it was not created`.

Para asegurarlo en la consola:

1. En el menú lateral izquierdo ve a **Settings** (arriba verás el bloque **Source** apuntando a `https://github.com/sasanchezramirez/labs-gauge-life`).
2. En el bloque **Build**, haz clic en el botón **Edit** (esquina superior derecha del bloque).
3. Configura exactamente estos valores:

| Campo | Valor |
| :--- | :--- |
| **Root directory** | `./` |
| **Install command** | `npm ci` |
| **Build command** | `npm run verify` *(o `npm run build` si prefieres solo compilar)* |
| **Output directory** | `dist` |

4. *(Opcional recomendado)* Ve a **Environment variables** en el menú lateral izquierdo y agrega:
   - `ASTRO_TELEMETRY_DISABLED` = `1`
5. Guarda los cambios, entra a **Deployments** en el menú lateral izquierdo y ejecuta **Redeploy** sobre el entorno **`production`** (rama `main`).
6. Cuando termine en verde, verifica tu sitio en la URL temporal asignada bajo **Settings → Environments → `production`** (por ejemplo, `https://labs-gauge-life.amplify.app`).

> **Nota sobre Node 22:** Si en **Logs** observas que el contenedor de build de Gen 3 usó una versión de Node inferior a `22.23.4`, añade en **Environment variables** la variable soportada por la imagen o antepón `nvm install 22 && nvm use 22 && ` al **Install command** si `nvm` está disponible en el runner.

### 3.4 Verificar el entorno `preview` (Plan Basic)

En **Settings → Environments** verás dos entornos incluidos en el plan Basic:
- **`production`:** sigue la rama `main`.
- **`preview`:** sigue `*, !main` (cualquier otra rama del repositorio).

No hagas clic en **Upgrade to add more environments** (eso te pasaría al plan Pro de \$20/mes). Para mantenerte en \$0/mes, conserva únicamente estos dos entornos y trabaja directo sobre ramas temporales que borres tras el merge (o haz push directo a `main` una vez validado en local).

---

## 4. Página `404` y `amplify.jsonc`

1. Por defecto en sitios estáticos, **Amplify Gen 3** devuelve `"Not Found"` en texto plano para cualquier ruta sin archivo físico aunque exista `dist/404.html`.
2. Para mostrar la página visual de error del portal (`src/pages/404.astro`), [`amplify.jsonc`](../../amplify.jsonc) configura:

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

3. **Cómo funciona `"spa_fallback": "/404.html"`:**
   - Rutas existentes en `dist/` (`/`, `/catalogo/`, `/viendo-operadores/...`, `/aidlc/...`) se sirven con normalidad.
   - Archivos faltantes con extensión (`.js`, `.css`, `.woff2`) siguen devolviendo `404 Not Found`.
   - Rutas inexistentes sin extensión muestran tu página visual `/404.html`.
   - Como `spa_fallback` entrega `/404.html` con estado HTTP `200`, `src/pages/404.astro` incluye `<meta name="robots" content="noindex" />` para impedir su indexación en buscadores.
4. Si necesitas redirecciones puntuales (`301`/`302`), en Gen 3 se declaran bajo `"routes"` en `amplify.jsonc`. Los assets generados en `dist/_astro/` ya incluyen hash de contenido para caché segura.

---

## 5. Conectar el Dominio Personalizado `labs.gaugelife.me` (sin Route 53)

1. En el menú lateral izquierdo de tu app en Amplify Gen 3, haz clic en **Domains**.
2. Selecciona **Add custom domain** (o **Add domain**).
3. Introduce `labs.gaugelife.me` (o configura `gaugelife.me` mapeando únicamente el subdominio `labs` al entorno **`production`** / rama `main`, sin tocar el dominio raíz ni `www` si viven en otro proveedor).
4. Amplify provisionará automáticamente un certificado SSL/TLS gratuito en ACM y te entregará **dos registros `CNAME`**:
   - **CNAME 1 (validación SSL):** `_xxxx.labs.gaugelife.me` → `_yyyy.acm-validations.aws.`
   - **CNAME 2 (enrutamiento CloudFront):** `labs.gaugelife.me` → `dxxxxxxxx.cloudfront.net`
5. Agrega ambos `CNAME` en el panel DNS donde ya gestionas `gaugelife.me` *(si usas Cloudflare, deja al menos el CNAME 1 de validación en modo **DNS only / nube gris**)*.
6. Espera entre 5 y 30 minutos hasta que en **Domains** aparezca activo con HTTPS en `https://labs.gaugelife.me`.

---

## 6. Alerta Gratuita de Presupuesto (AWS Budgets)

Como capa extra de seguridad para tu cuenta personal:

1. Entra a **AWS Billing and Cost Management → Budgets → Create budget**.
2. Selecciona **Use a template (simplified) → Zero spend budget** (o **Monthly cost budget** de `$1.00 USD`).
3. Registra tu correo para recibir alerta inmediata ante cualquier cargo inesperado.

---

## 7. Flujo Diario de Publicación

1. Desarrolla y prueba localmente con `npm run dev` y `npm run verify`.
2. Sube cambios a `main` (`git push origin main`):
   - **GitHub Actions** corre `npm run verify` automáticamente.
   - **AWS Amplify Gen 3 (`production`)** compila `dist/` y actualiza `https://labs.gaugelife.me`.
3. Revisa logs o haz rollback desde **Deployments** y **Logs** en el menú lateral izquierdo de Amplify.
