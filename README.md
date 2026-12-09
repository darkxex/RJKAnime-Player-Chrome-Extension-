# RJKAnime Player

Extensión de Chrome (Manifest V3) que extrae el enlace del video de los episodios de [jkanime.net](https://jkanime.net) y lo muestra en un cuadro de texto debajo del reproductor, para copiarlo y abrirlo en reproductores externos como VLC, Media Player Classic o MPV.

Autor: **AngelXex** · [Facebook](https://www.facebook.com/RipJKApp/)

## Características

- Se activa automáticamente en cualquier ruta de `jkanime.net` que no sea la portada, por ejemplo `https://jkanime.net/gensou-suikoden/10/`.
- Analiza los iframes del reproductor, incluso si se cargan después con JavaScript o si cambia el servidor.
- Inyecta debajo de cada reproductor un mensaje y un cuadro de texto con el enlace encontrado.
- Al hacer clic en el cuadro de texto, el enlace se copia al portapapeles.
- Descarga los iframes con las cookies de tu sesión y `Referer: https://jkanime.net/`.
- Popup con el anime, el episodio, los iframes detectados y la URL extraída.

## Instalación

La extensión no está en la Chrome Web Store, así que se instala en modo desarrollador.

1. Descarga el proyecto: pulsa **Code → Download ZIP** en este repositorio y descomprímelo, o clónalo:
   ```bash
   git clone https://github.com/darkxex/RJKAnime-Player-Chrome-Extension-.git
   ```
2. Guarda la carpeta en un lugar permanente. Chrome la lee desde ahí cada vez que se abre.
3. Abre `chrome://extensions` en Chrome (también funciona en Edge, Brave y otros navegadores basados en Chromium).
4. Activa el **Modo de desarrollador** (arriba a la derecha).
5. Pulsa **Cargar descomprimida** y elige la carpeta del proyecto, la que contiene `manifest.json`.
6. Opcional: fija la extensión con el icono del puzzle en la barra de herramientas.

Chrome mostrará un aviso de «extensiones en modo desarrollador» al abrirse. Es normal con este método de instalación.

## Cómo usarla

1. Entra a un episodio en `jkanime.net`, por ejemplo `https://jkanime.net/gensou-suikoden/10/`.
2. Espera un par de segundos. Debajo del reproductor aparecerá el mensaje *«Copia y pega este enlace en reproductores de video como VLC, Media Player Classic y MPV:»* y un cuadro de texto con el enlace.
3. Haz clic en el cuadro de texto. Verás **¡Copiado!** y el enlace quedará en el portapapeles.
4. Pega el enlace en tu reproductor:
   - **VLC:** *Medio → Abrir ubicación de red* (`Ctrl+N`).
   - **Media Player Classic:** *Archivo → Abrir archivo/URL* (`Ctrl+O`).
   - **MPV:** arrástralo a la ventana de MPV, o ejecuta `mpv "ENLACE"`.

También puedes abrir el popup de la extensión para ver el anime, el episodio, los iframes y la URL extraída. El botón **Releer página** fuerza un análisis nuevo, aunque normalmente no hace falta.

En la portada de `jkanime.net` y en otros sitios la extensión no hace nada.

### Opciones

Haz clic derecho en el icono de la extensión y elige **Opciones** para activar o desactivar la lectura de páginas.

## Cómo funciona

1. El *content script* (`src/content/content.js`) corre solo en `jkanime.net`, lee los iframes del reproductor y los descarga con tus cookies.
2. Según el tipo de enlace, busca el video en el HTML del iframe:
   - Enlaces `/jkplayer/umv...`: el valor de `<source src='...'`.
   - Resto de iframes: el primer `url: 'https://...'`.
3. Los iframes de otros dominios los descarga el *service worker* (`src/background/service-worker.js`). Una regla de `declarativeNetRequest` fija `Referer: https://jkanime.net/` en esas peticiones.
4. Un `MutationObserver` vuelve a analizar la página cuando aparece o cambia un iframe, y cuando cambia la ruta sin recargar.

## Estructura del proyecto

```
├── manifest.json
├── icons/                      # iconos de 16, 32, 48 y 128 px
└── src/
    ├── background/service-worker.js   # descarga de iframes externos y regla de Referer
    ├── content/content.js             # análisis de la página y textbox inyectado
    ├── popup/                         # popup de la extensión
    └── options/                       # página de opciones
```

## Permisos

| Permiso | Para qué se usa |
|---|---|
| `storage` | Guardar la opción de activar/desactivar y el último resultado por pestaña. |
| `activeTab` | Comunicar el popup con la pestaña activa. |
| `declarativeNetRequest` | Fijar el header `Referer` en las descargas de los iframes. |
| `host_permissions` (`http://*/*`, `https://*/*`) | Descargar el HTML de los iframes, que pueden estar en otros dominios. |

La extensión no envía datos a ningún servidor propio: todo se procesa en tu navegador.

## Limitaciones

- Depende de la estructura actual de `jkanime.net`. Si el sitio cambia el HTML de sus reproductores, la extracción puede dejar de funcionar.
- Si un iframe externo rechaza la petición, por ejemplo por validar cookies `SameSite` u otros headers, el popup mostrará «no encontrada» con el error.
- Los enlaces extraídos pueden caducar o depender de tu sesión.

## Licencia

Distribuido bajo la licencia [GNU GPL v3](LICENSE). Puedes usar, estudiar, modificar y compartir el código, siempre que las obras derivadas se distribuyan también bajo GPL v3 y con su código fuente.

Copyright © AngelXex

## Aviso

Proyecto no oficial, sin relación con jkanime.net. Úsalo respetando los derechos de autor y las leyes de tu país.

## Desarrollo

Después de cambiar el código, pulsa el botón ⟳ en la tarjeta de la extensión en `chrome://extensions` y recarga la pestaña de jkanime.
