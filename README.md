# Mi sitio web con EmDash CMS (Cloudflare Workers)

Sitio web y blog construido con **EmDash CMS 1.8.0** + **Astro 7**, desplegado en **Cloudflare Workers** con **D1** (base de datos), **R2** (almacenamiento multimedia) y **KV** (sesiones).

Incluye personalizaciones propias para mejorar la experiencia de edición en el panel de administración (`/_emdash/admin`) sin modificar el núcleo de EmDash ni el esquema de datos.

---

## Qué incluye

- Portada y páginas de contenido gestionadas desde EmDash CMS
- Archivo de artículos con tiempo de lectura estimado
- Categorías, etiquetas y búsqueda de texto completo
- Feed RSS, metadatos SEO y JSON-LD
- Modo claro / oscuro
- Formulario de contacto vía Resend (`POST /api/contacto`)
- Notificaciones por webhook (`@emdash-cms/plugin-webhook-notifier`)
- **Personalización del editor de páginas en `/admin`** (secciones con color, acordeones colapsados por defecto, índice rápido pegajoso y resaltado activo)

## Rutas principales

| Página | Ruta |
|---|---|
| Inicio | `/` |
| Artículos | `/posts` |
| Artículo | `/posts/:slug` |
| Categorías | `/category/:slug` |
| Etiquetas | `/tag/:slug` |
| Búsqueda | `/search` |
| Páginas | `/pages/:slug` |
| Servicios / Sobre mí / Contacto | `/servicios`, `/sobre-mi`, `/contacto` |
| Panel de administración | `/_emdash/admin` |
| Error 404 | fallback |

---

## Infraestructura y despliegue (Cloudflare Workers)

- **Runtime:** Cloudflare Workers (`src/worker.ts`)
- **Base de datos:** D1 (binding `DB`, `session: "auto"`, `coalesce: true`)
- **Almacenamiento:** R2 (binding `MEDIA`)
- **Sesiones:** KV (binding `SESSION`)
- **Framework:** Astro `^7.5.0` + `@astrojs/cloudflare` `^14.4.11` + `@emdash-cms/cloudflare` `1.8.0`
- **CLI de despliegue:** `wrangler` (devDependency)

### Comandos principales

```bash
npm install
npm run build                    # Compila con adapter: @astrojs/cloudflare
npx wrangler deploy --dry-run    # Verifica el empaquetado sin desplegar
npx wrangler deploy              # Despliega a Cloudflare Workers
npm run typecheck                # Comprobación de tipos con Astro
```

> **Nota sobre desarrollo local (`npm run dev`):**
> En `package.json` el script `dev` ejecuta `EMDASH_LOCAL_NODE=1 astro dev --host 0.0.0.0 --port 3000`.
> Esto permite usar `@astrojs/node` + SQLite local (`./data.db`) + archivos locales (`./uploads`) en entornos donde el binario `workerd` de Cloudflare no puede ejecutarse (por ejemplo, contenedores con `SIGILL: Illegal instruction`).
> En `npm run build` y `npx wrangler deploy`, `EMDASH_LOCAL_NODE` **no** está definido, por lo que siempre se compila con `@astrojs/cloudflare`, D1 y R2.

Si quieres arrancar en modo local con SQLite desde cero:

```bash
npm run bootstrap   # emdash init && emdash seed
npm run dev
```

Si prefieres ejecutar `astro dev` directamente con el runtime de Cloudflare en tu máquina local (donde `workerd` sí funciona), basta con ejecutar `npx astro dev` sin `EMDASH_LOCAL_NODE=1`.

---

## Formulario de contacto (Resend)

El formulario envía a `POST /api/contacto` (`src/pages/api/contacto.ts`), que valida `nombre`, `email` y `mensaje` (más `empresa`, `telefono` y honeypot `web`) y realiza un `fetch` directo a la API HTTP de Resend (`https://api.resend.com/emails`).

- **Remitente por defecto:** `Web <noreply@webgae.com>` (configurable con `CONTACT_FROM`).
- **Destino por defecto:** `info@webgae.com` (configurable con `CONTACT_TO`).
- **Secreto requerido:** `RESEND_API_KEY`.

Configuración en producción (nunca subir la clave al repositorio):

```bash
npx wrangler secret put RESEND_API_KEY
```

En desarrollo local, añade `RESEND_API_KEY` (y opcionalmente `CONTACT_FROM` / `CONTACT_TO`) al archivo ignorado `.dev.vars`.

Prueba rápida:

```bash
curl -X POST https://my-emdash-site.ximosa.workers.dev/api/contacto \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Prueba","email":"visitor@example.com","mensaje":"Hola"}'
```

Nota: el correo propio del sistema de EmDash (enlaces mágicos, invitaciones, recuperación de contraseña) va por **Settings → Email** y es independiente de `/api/contacto`.

---

## Cambios propios en el panel de administración

Las mejoras del editor de páginas viven **fuera de `node_modules`**, en solo dos archivos propios:

| Archivo | Función |
|---|---|
| `src/middleware.ts` | Middleware de Astro (compatible con Node.js y Cloudflare Workers). Solo actúa en respuestas `200` `text/html` de `/_emdash/admin` y `/_emdash/admin/*`. Inyecta `<style id="emdash-page-sections-css">` y `<script id="emdash-page-sections-js">` antes de `</head>` y elimina `content-length`. |
| `src/lib/admin-page-sections.ts` | Exporta `ADMIN_PAGE_SECTIONS_CSS` y `ADMIN_PAGE_SECTIONS_JS`. Agrupa visualmente los campos en la vista de edición de páginas (`/^\/_emdash\/admin\/content\/pages\/[^/?#]+/`). |

### Qué hace la mejora visual

1. **Color de acento distinto por sección** (borde izquierdo, fondo sutil, cabecera y badge) con paleta ajustada para **modo claro y modo oscuro**.
2. **Cabecera clara** con icono SVG, etiqueta/kicker, nombre de sección, vista previa del contenido y contador de ítems en campos repetidores.
3. **Secciones colapsables (acordeones) — todas colapsadas por defecto** al abrir una página.
   - Los campos ocultos se esconden solo con CSS (`display: none !important`), manteniendo los inputs de React montados para no romper autoguardado ni validación.
   - Se auto-expande una sección si haces clic en el índice rápido, navegas con `?field=<slug>`, enfocas un input (`focusin`) o falla la validación nativa (`invalid`).
4. **Barra superior pegajosa (`.ep-toolbar`)** con contador de secciones abiertas, botones **Expandir todo / Colapsar todo** y chips de salto rápido por color.
5. **Resaltado activo** cuando la sección está bajo el cursor (`hover`) o tiene un campo enfocado (`focus-within`).
6. **Sin cambios en el backend:** no altera nombres/slugs de campos, esquema D1, API ni lógica de guardado/publicación. Tampoco debilita `X-Frame-Options: DENY` ni `Content-Security-Policy: frame-ancestors 'none'`.

### Secciones configuradas

| Clave | Título | Regla de agrupación por slug | Color claro | Color oscuro |
|---|---|---|---|---|
| `general` | Información básica | `title` | `#64748b` | `#94a3b8` |
| `hero` | Hero | `hero_*` | `#475bff` | `#7c8aff` |
| `index` | Panel índice | `index_*` | `#7c3aed` | `#a78bfa` |
| `cards` | Sección tarjetas | `section_*`, `cards` | `#059669` | `#34d399` |
| `dark` | Banda oscura | `dark_*`, `benefits` | `#d97706` | `#fbbf24` |
| `terminal` | Terminal | `terminal_*` | `#0891b2` | `#22d3ee` |
| `cta` | CTA | `cta_*` | `#e11d48` | `#fb7185` |
| `extra` | Contenido extra | `subtitle`, `featured_image`, `content` (y fallback) | `#0f766e` | `#2dd4bf` |

Además, si en el futuro se añaden campos con etiqueta en formato `"Prefijo · Campo"`, se agrupan automáticamente con una paleta alternativa de 5 colores (`data-ep-palette="0..4"`).

---

## Local vs producción: campos y contenidos (D1 y R2)

En local y en producción hay **dos bases de datos distintas**:

- **Local (`EMDASH_LOCAL_NODE=1`):** `data.db` (SQLite) + carpeta `uploads/` (ignorados en `.gitignore`).
- **Producción (Cloudflare Workers):** base **D1 (`DB`)** + bucket **R2 (`MEDIA`)**.

| Tipo de cambio | ¿Viaja con `git push`? | Dónde vive |
|---|---|---|
| Código, diseño, estilos | Sí | Archivos del repo |
| Colores, cabeceras y acordeones de `/admin` | Sí | `src/middleware.ts` y `src/lib/admin-page-sections.ts` |
| Campos de colecciones (esquema) | No (salvo que uses `sync-schema.mjs`) | BD (`_emdash_fields`) |
| Páginas, posts, textos, imágenes, ajustes | No | BD (`ec_pages`, etc.) + R2/uploads |

### Flujo recomendado

- **Código, diseño y mejoras visuales del admin:** hazlos en local y súbelos con `git push`.
- **Contenidos reales (páginas, artículos, imágenes):** edítalos directamente en el `/admin` de **producción**.
- **Nuevos campos en colecciones:** créalos en `/admin` de producción, o añádelos en `seed/seed.json` y sincronízalos con el script del proyecto (sin borrar contenido existente):

```bash
# Crea el token en el admin de producción: Ajustes → API tokens
# (permiso `admin` o `schema:manage` + `schema:read`). No lo subas a Git.
node scripts/sync-schema.mjs \
  --url https://my-emdash-site.ximosa.workers.dev \
  --token <TU_TOKEN> \
  --collection pages
```

Añade `--update-existing` si también quieres actualizar etiquetas, tipos o validaciones de campos que ya existen en producción. (Alternativa: ejecutar `npx emdash login --url https://my-emdash-site.ximosa.workers.dev` una vez para no pasar `--token`.)

### Traer datos reales de producción a local

Si quieres probar en local con los mismos contenidos que hay en producción (sin arriesgar producción):

```bash
npx wrangler d1 export DB --remote --output=backup.sql
```

Después importa `backup.sql` en tu base local (por ejemplo, en una copia de `data.db` o con `wrangler d1 execute DB --local --file=backup.sql` en tu ordenador). No subas `backup.sql` a Git.

> **Importante:** no conectes tu entorno local directamente a los bindings remotos de D1/R2 salvo que sepas lo que haces, porque cualquier guardado o borrado afectaría a la web real.

---

## Cómo conservar estos cambios al actualizar EmDash

Tus personalizaciones **no se borran al actualizar `emdash`**, porque están en `src/middleware.ts` y `src/lib/admin-page-sections.ts` (fuera de `node_modules`).

### Pasos recomendados para actualizar

1. **Actualiza `emdash` y `@emdash-cms/cloudflare` juntos a la misma versión exacta** (`@emdash-cms/cloudflare` exige la misma versión de `emdash` como peer dependency):
   ```bash
   npm install emdash@X.Y.Z @emdash-cms/cloudflare@X.Y.Z
   ```
   Si cambias de versión mayor de Astro, alinea también `@astrojs/cloudflare`, `@astrojs/react`, `@astrojs/check` y `@astrojs/node`.
2. **Verifica que el build y el empaquetado siguen limpios:**
   ```bash
   npm run build
   npx wrangler deploy --dry-run
   npm ls @astrojs/cloudflare @emdash-cms/cloudflare astro
   ```
3. **Prueba el editor de páginas** en `/_emdash/admin/content/pages/<id>`:
   - Que aparezcan la barra superior `.ep-toolbar` y las cabeceras de color.
   - Que todas las secciones empiecen colapsadas.
   - Que expandir/colapsar, salto rápido, autoguardado y modo claro/oscuro funcionen.

### Qué revisar si una actualización rompe algo visualmente

Solo suele ocurrir si EmDash renombra alguna de estas piezas internas:

- **Contenedor principal del editor:** `.emdash-editor-page`
- **Envoltorios de cada campo:** `[data-editorial-field="<slug>"]`
- **Selector de modo oscuro:** `[data-mode="dark"]`
- **Variables de color Kumo:** `--color-kumo-elevated`, `--color-kumo-base`, `--color-kumo-line`, `--color-kumo-tint`, `--color-kumo-interact`, `--color-kumo-focus`, `--text-color-kumo-default`, `--text-color-kumo-subtle`, `--text-color-kumo-strong`
- **Ruta del editor de páginas:** `/_emdash/admin/content/pages/<id>`

---

## Guía de recuperación para agentes IA

> Si en el futuro esta personalización deja de funcionar tras una actualización de EmDash (o si hay que recrearla desde cero), sigue exactamente esta especificación.

### Archivos implicados

1. `src/middleware.ts`
2. `src/lib/admin-page-sections.ts`
3. No modificar `node_modules/@emdash-cms/admin` ni `node_modules/emdash`.

### Restricciones obligatorias

- **No cambiar** nombres/slugs de campos, esquema D1, API ni lógica de envío/guardado/autoguardado.
- **No insertar nodos hermanos entre** los elementos `[data-editorial-field]` hijos de React (rompería la reconciliación de React). En su lugar:
  - Aplicar atributos `data-ep-*` sobre los propios contenedores `[data-editorial-field]`.
  - Inyectar el `<button type="button" class="ep-section-header">` *dentro* del primer campo del grupo y colocarlo arriba con CSS (`display: flex; flex-direction: column; order: -10`).
  - Inyectar `.ep-toolbar` dentro de `.emdash-editor-page` y colocarla arriba con CSS (`order: -10`).
- **Todas las secciones deben iniciar colapsadas** por defecto (`collapsedState` en `true`).
- Al colapsar, **ocultar con CSS** (`display: none !important`), nunca desmontar del DOM.
- **Proteger el `MutationObserver`** con una bandera `isSyncing`, ignorar mutaciones dentro de `[data-ep-ui]` y actualizar `textContent` solo si el texto cambió (evita bucles infinitos).
- **Soportar navegación SPA** escuchando `history.pushState`, `history.replaceState` y `popstate`, ejecutando limpieza (`cleanup()`) de `[data-ep-ui]` y atributos `data-ep-*` al salir de `/_emdash/admin/content/pages/:id`.
- **Mantener modo claro/oscuro** usando las variables `--color-kumo-*` y `[data-mode="dark"]`.
- **Mantener accesibilidad y móvil**: `@media (prefers-reduced-motion: reduce)`, `scroll-margin-top: 7.5rem` y ajustes para `max-width: 640px`.
- **Compatibilidad dual**: `src/middleware.ts` y `src/lib/admin-page-sections.ts` no deben usar APIs exclusivas de Node.js para funcionar igual en Cloudflare Workers.
- **No debilitar** las cabeceras de seguridad `X-Frame-Options: DENY` ni `Content-Security-Policy: frame-ancestors 'none'` en `/_emdash/*`.

### Contrato de inyección (`src/middleware.ts`)

- Interceptar solo si `pathname === "/_emdash/admin"` o `pathname.startsWith("/_emdash/admin/")`.
- Actuar solo si `response.status === 200` y `content-type` incluye `text/html`.
- Insertar `<style id="emdash-page-sections-css">...</style><script id="emdash-page-sections-js">...</script>` justo antes de `</head>`.
- Eliminar la cabecera `content-length` de la respuesta modificada.

### Cómo diagnosticar si dejó de funcionar

1. Comprobar que el HTML de `/_emdash/admin/setup` contiene `emdash-page-sections-css` y `emdash-page-sections-js` (si no, revisar `src/middleware.ts`).
2. Inspeccionar el DOM real de `/_emdash/admin/content/pages/<id>` (o el bundle de `@emdash-cms/admin/dist/`) y comprobar los nombres actuales de `.emdash-editor-page`, `[data-editorial-field]`, `[data-mode="dark"]` y `--color-kumo-*`.
3. Verificar que `ADMIN_PAGE_SECTIONS_JS` no contiene la secuencia literal `</script` y `ADMIN_PAGE_SECTIONS_CSS` no contiene `</style`.
4. Verificar que el JS inyectado es válido:
   ```bash
   npx tsx -e "import { ADMIN_PAGE_SECTIONS_JS } from './src/lib/admin-page-sections'; new Function(ADMIN_PAGE_SECTIONS_JS); console.log('JS OK');"
   ```
5. Ejecutar `npm run build` y `npx wrangler deploy --dry-run` (y recordar conservar `src/worker.ts` y los bindings `DB`, `MEDIA`, `SESSION` de `wrangler.jsonc`, así como cualquier handler `scheduled` o Cron Trigger si existe en el repo de GitHub).

### Checklist rápido para un prompt a otro agente IA

Si necesitas pedirle a un agente que lo repare, basta con decirle:

> «Lee el `README.md`, en especial las secciones **Cambios propios en el panel de administración** y **Guía de recuperación para agentes IA**. Tras actualizar EmDash, revisa si los selectores de `@emdash-cms/admin` cambiaron y actualiza `src/lib/admin-page-sections.ts` (y `src/middleware.ts` si hiciera falta) manteniendo todas las secciones colapsadas por defecto, compatibilidad claro/oscuro, sin tocar `node_modules` ni el esquema D1, y verifica con `npm run build` y `npx wrangler deploy --dry-run`.»
