// Service worker: guarda la última página leída de cada pestaña
// y descarga el HTML de los iframes para extraer el primer "url: 'https://..."

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.storage.sync.set({ enabled: true });
});

// fetch() no permite fijar el header Referer, así que se fuerza con una regla
// declarativeNetRequest para las peticiones que salen de esta extensión.
const REFERER = "https://jkanime.net/";

chrome.declarativeNetRequest.updateSessionRules({
  removeRuleIds: [1],
  addRules: [
    {
      id: 1,
      priority: 1,
      action: {
        type: "modifyHeaders",
        requestHeaders: [{ header: "referer", operation: "set", value: REFERER }],
      },
      condition: {
        urlFilter: "*",
        resourceTypes: ["xmlhttprequest"],
        initiatorDomains: [chrome.runtime.id],
      },
    },
  ],
});

// Coincide con: url: 'https://...'  y captura el enlace hasta antes de la comilla simple
const URL_RE = /url: '(https:\/\/[^']*)'/;

// Descarga un iframe de otro dominio enviando las cookies del navegador para ese sitio.
async function extractUrlFromSrc(src) {
  try {
    const res = await fetch(src, { credentials: "include" });
    const m = (await res.text()).match(URL_RE);
    return { url: m ? m[1] : null, source: m ? src : null };
  } catch (e) {
    return { url: null, source: null, error: `${src}: ${e.message}` };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "PAGE_READ" && sender.tab) {
    // Se guarda en session (se borra al cerrar el navegador)
    chrome.storage.session.set({ [`tab_${sender.tab.id}`]: msg.data });
  }
  if (msg.type === "EXTRACT_URL") {
    extractUrlFromSrc(msg.src).then(sendResponse);
    return true; // respuesta asíncrona
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  chrome.storage.session.remove(`tab_${tabId}`);
});
