// Content script: solo corre en jkanime.net (ver manifest).
// Analiza automáticamente cada ruta que NO sea la portada, y vuelve a analizar si el
// reproductor (iframe) aparece o cambia después, o si la URL cambia sin recargar.
// Ej: https://jkanime.net/gensou-suikoden/10/  -> slug "gensou-suikoden", episodio "10"

function isHomePage() {
  return location.pathname === "/" || location.pathname === "";
}

function parseUrl() {
  const [slug, episode] = location.pathname.split("/").filter(Boolean);
  return { slug: slug ?? null, episode: episode ?? null };
}

function readPage() {
  const html = document.documentElement.outerHTML;
  return {
    url: location.href,
    ...parseUrl(),
    title: document.title,
    html,
    iframes: [...document.querySelectorAll("iframe")].map((f) => f.src).filter(Boolean),
    videos: [...document.querySelectorAll("video, video source")]
      .map((v) => v.src)
      .filter(Boolean),
    readAt: Date.now(),
  };
}

// Coincide con: url: 'https://...'  (captura hasta antes de la comilla simple)
const URL_RE = /url: '(https:\/\/[^']*)'/;

// Coincide con: <source src='...'  (captura hasta antes de la comilla simple)
const SOURCE_RE = /<source src='([^']*)'/;

// Iframes de jkanime.net: se descargan desde aquí (mismo origen), así viajan
// exactamente las mismas cookies de la sesión. Otros dominios van por el service worker.
// Los enlaces /jkplayer/umv se resuelven con <source src='...'; el resto con url: 'https://...
async function extractFromSrc(src) {
  try {
    const u = new URL(src);
    if (u.origin === location.origin) {
      const res = await fetch(src, { credentials: "include", referrer: "https://jkanime.net/" });
      const re = u.pathname.startsWith("/jkplayer/umv") ? SOURCE_RE : URL_RE;
      const m = (await res.text()).match(re);
      return { url: m ? m[1] : null, source: m ? src : null };
    }
    return await chrome.runtime.sendMessage({ type: "EXTRACT_URL", src });
  } catch (e) {
    return { url: null, source: null, error: `${src}: ${e.message}` };
  }
}

// Inyecta (o actualiza) justo debajo del iframe un mensaje y un textbox con el enlace extraído.
function injectTextbox(iframe, url) {
  let wrapper = iframe.nextElementSibling;
  if (!wrapper?.classList?.contains("jkr-box")) {
    wrapper = document.createElement("div");
    wrapper.className = "jkr-box";
    wrapper.style.cssText = "margin:8px 0;";

    const label = document.createElement("div");
    label.textContent =
      "Copia y pega este enlace en reproductores de video como VLC, Media Player Classic y MPV:";
    label.style.cssText = "margin:0 0 4px;font:13px system-ui,sans-serif;color:inherit;";

    const input = document.createElement("input");
    input.type = "text";
    input.readOnly = true;
    input.style.cssText =
      "display:block;box-sizing:border-box;width:100%;max-width:100%;" +
      "padding:6px 8px;font:13px monospace;border:1px solid #4f46e5;border-radius:6px;" +
      "background:#fff;color:#111;";
    const status = document.createElement("span");
    status.style.cssText = "margin-left:8px;color:#16a34a;font-weight:600;";
    label.append(status);

    // Al hacer clic: selecciona el texto y copia el enlace al portapapeles
    input.addEventListener("click", async () => {
      input.select();
      let ok = false;
      try {
        await navigator.clipboard.writeText(input.value);
        ok = true;
      } catch {
        ok = document.execCommand("copy"); // respaldo si el portapapeles moderno falla
      }
      status.textContent = ok ? "¡Copiado!" : "No se pudo copiar";
      status.style.color = ok ? "#16a34a" : "#dc2626";
      clearTimeout(status._t);
      status._t = setTimeout(() => (status.textContent = ""), 2000);
    });

    wrapper.append(label, input);
    iframe.insertAdjacentElement("afterend", wrapper);
  }
  wrapper.querySelector("input").value = url;
}

// Resultados por iframe (elemento -> { src, res }). Evita repetir descargas del mismo src.
let results = new Map();
let lastPath = location.pathname;

// Analiza los iframes de la página. Solo descarga los nuevos o los que cambiaron de src,
// salvo force=true (botón "Releer página").
async function analyze(force = false) {
  const data = readPage();
  data.videoUrl = null;
  data.videoUrlSource = null;
  data.videoUrlError = null;
  data.videoUrls = [];

  const current = new Set();
  for (const iframe of document.querySelectorAll("iframe")) {
    if (!iframe.src) continue;
    current.add(iframe);
    let entry = results.get(iframe);
    if (force || !entry || entry.src !== iframe.src) {
      const src = iframe.src;
      entry = { src, res: await extractFromSrc(src) };
      results.set(iframe, entry);
    }
    const res = entry.res;
    if (res?.url) {
      injectTextbox(iframe, res.url);
      data.videoUrls.push({ iframe: entry.src, url: res.url });
      if (!data.videoUrl) {
        data.videoUrl = res.url;
        data.videoUrlSource = res.source;
      }
    } else if (res?.error) {
      data.videoUrlError = res.error;
    }
  }
  for (const el of results.keys()) if (!current.has(el)) results.delete(el);
  if (data.videoUrl) data.videoUrlError = null;
  return data;
}

// --- Análisis automático ---------------------------------------------------

let running = false;
let again = false;

async function autoAnalyze() {
  if (running) {
    again = true; // llegó otro cambio mientras analizaba: repetir al terminar
    return;
  }
  running = true;
  try {
    const { enabled } = await chrome.storage.sync.get("enabled");
    if (enabled === false || isHomePage()) return;

    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      results = new Map();
    }
    const data = await analyze();
    console.log("[JKAnime Reader]", data.slug, data.episode, "→", data.videoUrl ?? "sin url", data);
    chrome.runtime.sendMessage({ type: "PAGE_READ", data });
  } finally {
    running = false;
    if (again) {
      again = false;
      autoAnalyze();
    }
  }
}

// Debounce: agrupa ráfagas de cambios del DOM en un solo análisis
let timer = null;
function scheduleAnalyze() {
  clearTimeout(timer);
  timer = setTimeout(autoAnalyze, 500);
}

// 1) Al cargar la página
autoAnalyze();

// 2) Cuando aparece un iframe nuevo o cambia el src de uno (reproductor cargado con JS)
new MutationObserver((mutations) => {
  const relevant = mutations.some(
    (m) =>
      (m.type === "attributes" && m.target.tagName === "IFRAME") ||
      [...m.addedNodes].some(
        (n) => n.nodeType === 1 && (n.tagName === "IFRAME" || n.querySelector?.("iframe"))
      )
  );
  if (relevant) scheduleAnalyze();
}).observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["src"],
});

// 3) Cuando la ruta cambia sin recargar la página (navegación tipo SPA)
setInterval(() => {
  if (location.pathname !== lastPath) scheduleAnalyze();
}, 1000);

// El popup puede pedir una relectura forzada
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "READ_PAGE") {
    if (isHomePage()) sendResponse({ home: true });
    else analyze(true).then(sendResponse);
    return true; // respuesta asíncrona
  }
});
