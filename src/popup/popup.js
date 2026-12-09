const $ = (id) => document.getElementById(id);

function render(data) {
  if (!data || data.home) {
    $("status").textContent = "Abre una página de anime/episodio (no la portada).";
    $("info").hidden = true;
    return;
  }
  $("status").textContent = data.title;
  $("slug").textContent = data.slug ?? "-";
  $("episode").textContent = data.episode ?? "-";
  $("size").textContent = `${data.html.length.toLocaleString()} caracteres`;
  $("iframes").textContent = data.iframes.length ? data.iframes.join("\n") : "ninguno";
  $("videourl").textContent =
    data.videoUrl ?? `no encontrada${data.videoUrlError ? ` (${data.videoUrlError})` : ""}`;
  $("info").hidden = false;
}

async function readCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    render(await chrome.tabs.sendMessage(tab.id, { type: "READ_PAGE" }));
  } catch {
    $("status").textContent = "Esta extensión solo funciona en jkanime.net";
    $("info").hidden = true;
  }
}

$("btn-read").addEventListener("click", readCurrentTab);
readCurrentTab();
