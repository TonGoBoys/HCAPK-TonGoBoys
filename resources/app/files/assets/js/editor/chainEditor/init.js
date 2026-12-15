function initializeChainMenuListeners() {
  chainHTML._chainDirtyTracker = new DirtyTracker(document.getElementById("cmViewEditor"));
  chainHTML._scriptDirtyTracker = new DirtyTracker(document.getElementById("cmViewScriptEditor"));
  chainHTML._transModalDirtyTracker = new DirtyTracker(document.getElementById("cmTransModal"));

  document.getElementById("cmBtnBack").addEventListener("click", chainManager.goToMainMenu);
  document.getElementById("cmBtnImport").addEventListener("click", function () {
    DOM.cmFileInput.value = "";
    DOM.cmFileInput.click();
  });
  DOM.cmFileInput.addEventListener("change", function (e) {
    let file = e.target.files[0];
    if (!file) return;
    pendingChainImportName = file.name.replace(/\.[^.]+$/, "");
    importChainFromFile(file);
  });
  document.getElementById("cmBtnNewEndurance").addEventListener("click", function () {
    chainManager.newChain("endurance");
  });
  document.getElementById("cmBtnNewEdge").addEventListener("click", function () {
    chainManager.newChain("edge");
  });
  document.getElementById("cmBtnSave").addEventListener("click", chainManager.saveChain);
  document.getElementById("cmChainTabBar").addEventListener("click", function (e) {
    let btn = e.target.closest(".mm-tab");
    if (!btn) return;
    chainHTML._switchChainTab(btn.getAttribute("data-chain-tab"));
  });
  document.getElementById("cmBtnCancel").addEventListener("click", function () {
    confirmDiscardIfDirty(chainHTML._chainDirtyTracker, chainHTML.showListView);
  });
  document.getElementById("cmBtnAddRandom").addEventListener("click", function () {
    if (chainHTML._editingChainKey) chainManager.addScript(chainHTML._editingChainKey, "advanced_random");
  });
  document.getElementById("cmBtnAddSequence").addEventListener("click", function () {
    if (chainHTML._editingChainKey) chainManager.addScript(chainHTML._editingChainKey, "advanced_sequence");
  });
  document.getElementById("cmBtnAddSingle").addEventListener("click", function () {
    if (chainHTML._editingChainKey) chainManager.addScript(chainHTML._editingChainKey, "advanced_single");
  });
  document.getElementById("cmBtnAddEdgeScript").addEventListener("click", function () {
    if (chainHTML._editingChainKey) chainManager.addEdgeScript(chainHTML._editingChainKey);
  });
  document.getElementById("cmBtnSaveScript").addEventListener("click", function () {
    chainHTML.saveScript();
  });
  document.getElementById("cmBtnCancelScript").addEventListener("click", function () {
    confirmDiscardIfDirty(chainHTML._scriptDirtyTracker, chainHTML.cancelScript);
  });
  document.getElementById("cmTransSaveBtn").addEventListener("click", function () {
    chainHTML._saveTransitionModal();
  });
  document.getElementById("cmTransCancelBtn").addEventListener("click", function () {
    confirmDiscardIfDirty(chainHTML._transModalDirtyTracker, chainHTML._cancelTransitionModal);
  });
  document.getElementById("cmTransAddBtn").addEventListener("click", function () {
    chainHTML._addTransitionEntry();
  });
  DOM.cmScriptTabBar.addEventListener("click", function (e) {
    let btn = e.target.closest(".mm-tab");
    if (!btn) return;
    let tab = btn.getAttribute("data-tab");
    document.querySelectorAll("#cmScriptTabBar .mm-tab").forEach(function (t) {
      t.classList.remove("mm-tab--active");
    });
    btn.classList.add("mm-tab--active");
    document.querySelectorAll("#cmViewScriptEditor .cm-tab-content").forEach(function (c) {
      c.classList.remove("cm-tab-content--active");
    });
    let tabId = "cmScriptTab" + tab.charAt(0).toUpperCase() + tab.slice(1);
    let tabEl = document.getElementById(tabId);
    if (tabEl) tabEl.classList.add("cm-tab-content--active");
  });
  (function () {
    let isDragging = false,
      dragStartY = 0,
      dragStartH = 0;
    DOM.cmDiagramResizer.addEventListener("mousedown", function (e) {
      isDragging = true;
      dragStartY = e.clientY;
      dragStartH = DOM.chainDiagram.offsetHeight;
      DOM.cmDiagramResizer.classList.add("cm-diagram-resizer--dragging");
      e.preventDefault();
    });
    document.addEventListener("mousemove", function (e) {
      if (!isDragging) return;
      let diagram = DOM.chainDiagram;
      let viewEditor = DOM.cmViewEditor;
      let delta = dragStartY - e.clientY;
      let maxH = Math.max(60, viewEditor.offsetHeight - 180);
      let newH = Math.max(60, Math.min(dragStartH + delta, maxH));
      diagram.style.flex = "0 0 " + newH + "px";
    });
    document.addEventListener("mouseup", function () {
      if (!isDragging) return;
      isDragging = false;
      let resizer = DOM.cmDiagramResizer;
      if (resizer) resizer.classList.remove("cm-diagram-resizer--dragging");
    });
  })();
}

window.addEventListener("load", function () {
  chainHTML.initializeChainMenu();
  initializeChainMenuListeners();
  initializeChainList();
});
