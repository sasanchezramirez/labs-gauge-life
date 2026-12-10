# Especificación AI-DLC: Estructura Base del Libro "Viendo Operadores"

- **Feature:** `viendo-operadores`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `src/content/books/viendo-operadores/general.md` (temario maestro del autor)
  - `docs/architecture/arquitectura.md`
  - `docs/ux-ui/definiciones-esteticas.md`

---

## 1. Objetivo y Alcance

Reemplazar el esqueleto genérico `libro-1` por la estructura real navegable del libro **Viendo Operadores** (`VOL. 01`, slug `viendo-operadores`, estado `published`) derivada del temario en `general.md` (Cap. 0 al Cap. 6, **4 Partes · 7 Capítulos · 27 Secciones**), dejando cada sección lista con su `.mdx` limpio para empezar a escribir contenido.

### Qué entra

1. **Reubicación del temario `general.md`:**
   - Mover `src/content/books/viendo-operadores/general.md` → `docs/books/viendo-operadores/general.md` (sin alterar su contenido) para sacarlo del loader de Astro Content Layer (`src/content/books/`).
2. **Manifiesto `src/data/books/viendo-operadores.ts` (`VOL. 01`, `status: 'published'`):**
   - **Parte I — Fundamentos discretos y algebraicos** (`emblemType: 'reals'`):
     - **Cap. 00 · Operar con bits** (`00-operando-bits`, símbolo `0/1`):
       - `0.1` Operar con bits (`00-operando-bits/operar-con-bits`)
     - **Cap. 01 · Operar números** (`01-numeros`, símbolo `ℝ`):
       - `1.1` Cuatro operaciones básicas (`01-numeros/cuatro-operaciones-basicas`)
       - `1.2` Otras operaciones básicas (`01-numeros/otras-operaciones-basicas`, subtítulo `"Raíz, logaritmo, potencia y valor absoluto"`)
       - `1.3` Operar imaginarios (`01-numeros/operar-imaginarios`)
     - **Cap. 02 · Operar vectores y matrices** (`02-vectores-matrices`, símbolo `M`):
       - `2.1` Producto punto (`02-vectores-matrices/producto-punto`)
       - `2.2` Producto vectorial (`02-vectores-matrices/producto-vectorial`)
       - `2.3` Una matriz operando un vector (`02-vectores-matrices/matriz-operando-vector`)
       - `2.4` Invariantes operacionales (`02-vectores-matrices/invariantes-operacionales`)
   - **Parte II — Operadores sobre funciones** (`emblemType: 'calculus'`):
     - **Cap. 03 · Operar funciones** (`03-funciones`, símbolo `D`):
       - `3.1` Derivada (`03-funciones/derivada`)
       - `3.2` Más derivadas (`03-funciones/mas-derivadas`)
       - `3.3` Integral (`03-funciones/integral`)
       - `3.4` Más integrales (`03-funciones/mas-integrales`)
       - `3.5` Convolución (`03-funciones/convolucion`)
       - `3.6` Transformada de Fourier (`03-funciones/transformada-de-fourier`)
       - `3.7` Transformada de Laplace (`03-funciones/transformada-de-laplace`)
   - **Parte III — Operadores sobre campos** (`emblemType: 'fields'`):
     - **Cap. 04 · Operar campos** (`04-campos`, símbolo `∇`):
       - `4.1` Gradiente (`04-campos/gradiente`)
       - `4.2` Divergencia (`04-campos/divergencia`)
       - `4.3` Rotacional (`04-campos/rotacional`)
       - `4.4` Laplaciano (`04-campos/laplaciano`)
       - `4.5` Integrales con vectores (`04-campos/integrales-con-vectores`)
   - **Parte IV — Física cuántica y qubits** (`emblemType: 'quantum'`):
     - **Cap. 05 · Operar estados físicos** (`05-estados-fisicos`, símbolo `Ĥ`):
       - `5.1` Operador posición (`05-estados-fisicos/operador-posicion`)
       - `5.2` Operador momento (`05-estados-fisicos/operador-momento`)
       - `5.3` Hamiltoniano (`05-estados-fisicos/hamiltoniano`)
       - `5.4` Operador aniquilador (`05-estados-fisicos/operador-aniquilador`)
       - `5.5` Operador creador (`05-estados-fisicos/operador-creador`)
       - `5.6` Operar con operadores (`05-estados-fisicos/conmutador`, subtítulo `"Conmutadores y álgebra de operadores"`)
     - **Cap. 06 · Operar con qubits** (`06-qubits`, símbolo `|ψ⟩`):
       - `6.1` Operar con qubits (`06-qubits/operar-con-qubits`)
3. **Esqueleto de 27 archivos `.mdx` en `src/content/books/viendo-operadores/`:**
   - Frontmatter limpio (`title` y `subtitle` cuando aplica) más comentario MDX placeholder, listos para redactar sin contenido inventado.
4. **Limpieza del esqueleto anterior (`libro-1`):**
   - Eliminar `src/data/books/libro-1.ts` y los archivos temporales `src/content/books/viendo-operadores/{00-operando-bits/seccion-1.mdx,02-capitulo-2/*,03-capitulo-3/*}` (además de carpetas vacías de `libro-1` si existen en disco).
   - Actualizar `src/data/books/index.ts` para exportar `[VIENDO_OPERADORES, AIDLC_BOOK]`.
5. **Actualización de pruebas y referencias documentales:**
   - Actualizar `tests/books/navigation.test.ts` para validar `[viendo-operadores, aidlc]` (`4` partes, `7` capítulos, `27` secciones en `viendo-operadores`, más integridad 1:1 manifiesto ↔ `.mdx` en disco).
   - Actualizar menciones de ejemplo `/libro-1/` → `/viendo-operadores/` en `docs/architecture/deploy-amplify.md`.

### Qué NO entra

- Redacción de contenido editorial, fórmulas o simuladores dentro de las 27 secciones `.mdx` de `viendo-operadores`.
- Cambios en `src/content.config.ts` (al mover `general.md` a `docs/books/viendo-operadores/general.md`, el esquema actual funciona sin cambios).
- Cambios en el libro `aidlc`, en estilos CSS o en componentes del Shell.

---

## 2. Archivos a Crear, Modificar o Eliminar

- **Mover:** `src/content/books/viendo-operadores/general.md` → `docs/books/viendo-operadores/general.md`
- **Crear:** `src/data/books/viendo-operadores.ts`
- **Crear:** 27 archivos `.mdx` en `src/content/books/viendo-operadores/` (`00-operando-bits/`, `01-numeros/`, `02-vectores-matrices/`, `03-funciones/`, `04-campos/`, `05-estados-fisicos/`, `06-qubits/`)
- **Eliminar:** `src/data/books/libro-1.ts` y archivos residuales de secciones genéricas (`00-operando-bits/seccion-1.mdx`, `02-capitulo-2/*`, `03-capitulo-3/*`, y carpeta `src/content/books/libro-1/` si queda en disco)
- **Modificar:** `src/data/books/index.ts`, `tests/books/navigation.test.ts`, `docs/architecture/deploy-amplify.md`

---

## 3. Contratos y Casos Borde

1. **Rutas limpias y estables:** slugs en minúsculas, sin tildes ni caracteres especiales, manteniendo orden numérico en carpeta de capítulo (`00-` a `06-`) para mantener consistencia en URLs (`/viendo-operadores/03-funciones/derivada`).
2. **Navegación lineal completa:** `0.1` enlaza como siguiente a `1.1`, `1.3` enlaza a `2.1`, ..., `5.6` enlaza a `6.1`; el contador del sidebar muestra `1 / 27` hasta `27 / 27`.
3. **Coherencia con las 4 firmas del emblema $\mathbb{D}$:** cada parte activa su firma visual en el medallón óptico del Hero (`reals`, `calculus`, `fields`, `quantum`), y el libro muestra la firma `calculus` en el catálogo.
4. **Cero entradas huérfanas:** `src/content/books/` contiene únicamente archivos `.mdx` válidos con frontmatter completo (`title`).

---

## 4. Criterios de Verificación

1. **Chequeo de tipos, pruebas y build:** `ASTRO_TELEMETRY_DISABLED=1 npm run verify` pasa con `0` errores, `0` warnings, todas las pruebas Vitest en verde (validando las `27` secciones de `viendo-operadores` + `6` de `aidlc`), y `astro build` generando todas las rutas estáticas:
   - `/` (catálogo con `Viendo Operadores` y `Guía Práctica de AI-DLC`)
   - `/catalogo/`, `/404.html`, `/viendo-operadores/` + **27 secciones**, `/aidlc/` + **6 secciones** → **38 páginas estáticas totales**.
2. **Validación en `dist/`:** comprobar que `/viendo-operadores/index.html` redirige a `/viendo-operadores/00-operando-bits/operar-con-bits`, que esa primera sección muestra `1 / 27` y enlaza a `1.1 Cuatro operaciones básicas`, y que ya no existen rutas `/libro-1/` en `dist/`.
3. **Integridad de `general.md`:** confirmar que `docs/books/viendo-operadores/general.md` conserva intacto su contenido original y no queda ningún `.md` sin frontmatter dentro de `src/content/books/`.
