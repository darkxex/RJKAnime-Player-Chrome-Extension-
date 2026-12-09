const enabledEl = document.getElementById("enabled");
const statusEl = document.getElementById("status");

chrome.storage.sync.get("enabled").then(({ enabled }) => {
  enabledEl.checked = enabled ?? true;
});

document.getElementById("save").addEventListener("click", async () => {
  await chrome.storage.sync.set({ enabled: enabledEl.checked });
  statusEl.textContent = "Guardado ✔";
  setTimeout(() => (statusEl.textContent = ""), 1500);
});
