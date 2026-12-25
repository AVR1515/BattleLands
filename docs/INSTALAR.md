# Instalar BattleLands como app (PWA)

El juego es una PWA: se puede añadir a la pantalla de inicio y funciona a pantalla completa y sin conexión.
Requiere servirse por **HTTPS** (o `localhost`); abrirlo como archivo (`file://`) no instala nada.

## iPhone / iPad (Safari)
1. Abre la dirección del juego en **Safari** (no en el navegador interno de otras apps).
2. Toca **Compartir** (cuadrado con flecha hacia arriba).
3. Elige **Añadir a pantalla de inicio** → **Añadir**.
4. Ábrelo desde el icono: se ve a pantalla completa, sin barra del navegador.

## Android / Chrome, Edge (PC)
Aparece un aviso "Instalar" dentro del juego, o usa el icono de instalar de la barra de direcciones.

## Alojarlo (para tener una dirección HTTPS)
- **GitHub Pages**: en el repositorio, Settings → Pages → Source: rama `main`, carpeta `/ (root)`. La dirección será `https://<usuario>.github.io/BattleLands/`.
- Cualquier hosting estático sirve (Netlify, Cloudflare Pages…): no hay compilación.

## Actualizaciones
`sw.js` guarda los archivos y los renueva en segundo plano: tras publicar cambios, la **segunda** apertura ya trae la versión nueva. Si cambias la lista de archivos de `sw.js`, sube el número de `CACHE`.

Prueba automática: `node tests/pwa.js` (servidor local, service worker, caché y recarga sin conexión).
