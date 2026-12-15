function initializeCharPackMenuListeners() {
  document.getElementById("cpBtnBack").addEventListener("click", charPackHTML._hideMenu);
  document.getElementById("cpBtnImport").addEventListener("click", function () {
    document.getElementById("cpFileInput").click();
  });
  document.getElementById("cpFileInput").addEventListener("change", function () {
    if (!this.files[0]) return;
    charPackManager.importPackFromZip(this.files[0]);
    this.value = "";
  });
  document.getElementById("cpBtnNew").addEventListener("click", charPackHTML.beginNewPack);
  charPackHTML._dirtyTracker = new DirtyTracker(document.getElementById("cpViewEditor"));
  document.getElementById("cpBtnCancel").addEventListener("click", function () {
    confirmDiscardIfDirty(charPackHTML._dirtyTracker, charPackHTML.showListView);
  });
  document.getElementById("cpBtnSave").addEventListener("click", charPackManager.savePack);

  document.getElementById("cpTabBar").addEventListener("click", function (e) {
    let btn = e.target.closest("[data-tab]");
    if (!btn) return;
    charPackHTML._activateTab(btn.getAttribute("data-tab"));
  });

  let charPackBtn = document.getElementById("buttonEditCharPacks");
  if (charPackBtn) {
    charPackBtn.addEventListener("click", charPackHTML._showMenu);
  }
}

function initializeCharPackList() {
  StorageVersion.migrate("characterLedgerVersion", 1, []);

  let ledger = localStorage.getItem("characterLedger");
  if (ledger) {
    try {
      charPackManager.packList = JSON.parse(ledger);
    } catch (e) {
      charPackManager.packList = {};
    }
  }

  // Always refresh Lucario from code
  charPackManager.packList["Lucario"] = DEFAULT_CHARACTER_PACK;
  localStorage.setItem("characterLedger", JSON.stringify(charPackManager.packList));

  let savedKey = "Lucario";
  let saved = localStorage.getItem("enabledCharacterPack");
  if (saved) {
    try {
      savedKey = JSON.parse(saved);
    } catch (e) {}
  }
  if (!savedKey || !charPackManager.packList[savedKey]) {
    savedKey = "Lucario";
  }

  charPackManager._isInitializing = true;
  charPackManager.enablePack(savedKey);
  charPackManager._isInitializing = false;
}

window.addEventListener("load", function () {
  charPackHTML.initializeCharPackMenu();
  initializeCharPackMenuListeners();
  initializeCharPackList();
});
