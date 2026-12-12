# Especificación AI-DLC: Publicación Incremental por Capítulo y Sección

- **Feature:** `publicacion-incremental`
- **Fase actual:** Inception (pendiente de aprobación para pasar a Construction)
- **Referencias:**
  - `docs/architecture/arquitectura.md` (§2 Arquitectura Multi-Libro y §4.1 Capa de Datos)
  - `src/data/books/types.ts`
  - `src/data/books/navigation.ts`
  - `src/data/books/viendo-operadores.ts`

---

## 1. Objetivo y Alcance

Permitir controlar la visibilidad y publicación de partes, capítulos y secciones individuales dentro de cada libro mediante `status?: 'published' | 'draft'` (por defecto `'published'` cuando se omite), ocultando por completo todo lo que esté en borrador hasta que el autor decida habilitarlo en el manifiesto del libro.

### Qué entra

1. **Modelo de estado por nivel (`src/data/books/types.ts`):**
   - Definir `ContentStatus = 'published' | 'draft'` (reutilizado por `BookStatus`).
   - Añadir `status?: ContentStatus` opcional a `PartMeta`, `ChapterMeta` y `SectionMeta` (si se omite, se interpreta como `'published'` para compatibilidad total con libros existentes).
2. **Filtrado centralizado en navegación (`src/data/books/navigation.ts` + `src/data/books/index.ts`):**
   - Añadir `getPublishedBookTree(book: BookManifest): BookManifest`:
     - Excluye partes con `status === 'draft'`.
     - Excluye capítulos con `status === 'draft'` (ocultando tanto su motivación como todas sus secciones).
     - Excluye secciones con `status === 'draft'` dentro de capítulos publicados.
     - Podado automático de contenedores vacíos: si una parte queda sin capítulos publicados (o un capítulo publicado queda sin motivación y sin secciones publicadas), no aparece en el árbol publicado.
   - `getPublishedBooks`, `flattenBookSections`, `flattenBookReadingNodes` y `getBookStats` trabajan por defecto sobre el árbol publicado (con opción `{ includeDrafts?: boolean }` para herramientas/pruebas de integridad).
   - `TocDrawer.astro`, `src/pages/[book]/index.astro` y `src/pages/[book]/[...section].astro` consumen únicamente el árbol publicado: lo que está en `draft` no genera HTML en `dist/`, no aparece en portada ni en el índice lateral, no entra en `Anterior / Siguiente`, no aparece en «En este capítulo» ni suma en los contadores (`capítulos`, `secciones`, `01 / 02`).
3. **Configuración inicial de `Viendo Operadores` (`src/data/books/viendo-operadores.ts`):**
   - Mantener publicado únicamente el **Capítulo `00 · Operar con bits`** (`Motivación` + `0.1 Operar con bits`, marcando `hasSimulator: true` en `0.1`).
   - Marcar los capítulos `01` a `06` con `status: 'draft'` (las Partes `II`, `III` y `IV` se ocultan automáticamente al no tener capítulos publicados).
   - No eliminar ningún archivo `.mdx` existente: todos permanecen intactos listos para habilitarse en un cambio de una línea.
4. **Pruebas unitarias (`tests/books/navigation.test.ts`):**
   - Verificar ocultamiento de capítulos `draft`, secciones `draft` dentro de un capítulo publicado, podado automático de partes vacías, recálculo de `prev/next` y `getBookStats`.
   - Mantener la validación de integridad de archivos `.mdx` tanto para entradas publicadas como en borrador (`{ includeDrafts: true }`) para evitar enlaces rotos al publicar más adelante.

### Qué NO entra

- No se borran archivos `.mdx` de los capítulos `01`–`06`.
- No se muestran capítulos «Próximamente» atenuados (los borradores se ocultan por completo).
- No se implementa CMS ni panel de administración; la activación es declarativa en TypeScript (`src/data/books/viendo-operadores.ts`).

---

## 2. Archivos a Modificar

- **Modificar:** `src/data/books/types.ts` — añadir `ContentStatus` y `status?: ContentStatus` en `PartMeta`, `ChapterMeta` y `SectionMeta`.
- **Modificar:** `src/data/books/navigation.ts` — añadir `getPublishedBookTree` y soporte de filtrado de borradores en `getPublishedBooks`, `flattenBookSections`, `flattenBookReadingNodes` y `getBookStats`.
- **Modificar:** `src/data/books/index.ts` — exportar `ContentStatus` y `getPublishedBookTree`.
- **Modificar:** `src/data/books/viendo-operadores.ts` — marcar capítulos `01`–`06` como `status: 'draft'` y `0.1 Operar con bits` con `hasSimulator: true`.
- **Modificar:** `src/components/shell/TocDrawer.astro` y `src/pages/[book]/index.astro` — asegurar iteración sobre `getPublishedBookTree(book)` para defensa en profundidad.
- **Modificar:** `tests/books/navigation.test.ts` — actualizar expectativas de `viendo-operadores` y añadir suite específica de publicación incremental (`draft` por capítulo, por sección y por parte).

---

## 3. Contratos y Casos Borde

```ts
export type ContentStatus = 'published' | 'draft';
export type BookStatus = ContentStatus;

export interface VisibilityOptions {
  includeDrafts?: boolean;
}

export function getPublishedBookTree(book: BookManifest): BookManifest;
```

### Casos borde contemplados

1. **Capítulo publicado con solo algunas secciones publicadas:** si mañana habilitas el Capítulo `01` pero dejas `1.2` y `1.3` en `status: 'draft'`, solo se publican `Motivación` y `1.1`, y el enlace `Siguiente` de `1.1` termina limpiamente sin enlazar a `1.2`.
2. **Parte sin capítulos publicados:** las Partes `II`, `III` y `IV` de `Viendo Operadores` desaparecen automáticamente de portada e índice hasta que al menos un capítulo dentro de ellas cambie a `published`.
3. **Acceso directo a URL en borrador:** en el build estático (`dist/`), las rutas de capítulos/secciones en `draft` no se generan, por lo que cualquier visita directa cae limpiamente en `/404.html`.
4. **Compatibilidad hacia atrás:** cualquier parte, capítulo o sección sin campo `status` sigue considerándose `'published'` (`aidlc` no requiere cambios).

---

## 4. Criterios de Verificación

1. `ASTRO_TELEMETRY_DISABLED=1 npm run verify` pasa con `0` errores, `0` warnings y `100%` de pruebas Vitest en verde.
2. En `dist/viendo-operadores/`, solo se generan `index.html`, `00-operando-bits/index.html` y `00-operando-bits/operar-con-bits/index.html` (no existen carpetas `01-numeros` a `06-qubits` en `dist/`).
3. En la portada `/viendo-operadores/` y el catálogo `/`, `Viendo Operadores` reporta `1 capítulo · 1 sección · 1 simulador` y su contador de progreso interno es `1 / 2` y `2 / 2` (`Motivación` y `0.1 Operar con bits`).
