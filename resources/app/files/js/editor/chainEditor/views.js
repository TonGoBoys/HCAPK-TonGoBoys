Object.assign(chainHTML, {
  initializeChainMenu: function () {
    let chainMenu = document.createElement("div");
    chainMenu.id = "chainMenu";
    chainMenu.className = "editor-overlay";
    document.body.appendChild(chainMenu);

    chainMenu.innerHTML = `
<div id="cmViewList" class="editor-view">
  <div class="mm-header">
    <h2 class="mm-title">Chains</h2>
    <input type="button" id="cmBtnBack" value="Back to Game">
  </div>
  <div class="mm-action-bar">
    <input type="button" id="cmBtnImport" value="Import Chain">
    <input type="file" id="cmFileInput" accept=".json" style="display:none">
    <input type="button" id="cmBtnNewEndurance" value="New Endurance Chain">
    <input type="button" id="cmBtnNewEdge" value="New Edge Chain">
  </div>
  <div class="mm-list-container">
    <table class="mm-table" id="cmChainTable">
      <thead>
        <tr>
          <th>Name</th>
          <th>Type</th>
          <th>Scripts</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody id="cmChainTableBody"></tbody>
    </table>
    <div id="cmEmptyState" class="mm-empty-state">No chains yet. Create a new chain to get started.</div>
  </div>
</div>
<div id="cmViewEditor" class="editor-view" style="display:none">
  <div class="mm-header">
    <h2 class="mm-title" id="cmEditorTitle"></h2>
    <div class="mm-header-actions">
      <span id="cmValidationMsg" class="mm-validation-msg"></span>
      <input type="button" id="cmBtnSave" value="Save Chain">
      <input type="button" id="cmBtnCancel" value="Cancel">
    </div>
  </div>
  <div class="mm-tab-bar" id="cmChainTabBar">
    <button class="mm-tab" data-chain-tab="settings">Settings</button>
    <button class="mm-tab mm-tab--active" data-chain-tab="scripts">Scripts</button>
  </div>
  <div id="cmChainTabSettings" class="cm-chain-tab-content" style="display:none">
    <div class="cm-settings-panel">
      <div class="cm-settings-section">
        <div class="cm-settings-section-title">Start Message <input type="button" id="cmStartMsgHelp" class="helpButton" value="?"/></div>
        <textarea id="cmStartMsg" class="mm-input cm-msg-textarea" placeholder="Optional start message..."></textarea>
      </div>
      <div class="cm-settings-section">
        <div class="cm-settings-section-title">End Message <input type="button" id="cmEndMsgHelp" class="helpButton" value="?"/></div>
        <textarea id="cmEndMsg" class="mm-input cm-msg-textarea" placeholder="Optional end message..."></textarea>
      </div>
    </div>
  </div>
  <div id="cmChainTabScripts" class="cm-chain-tab-content cm-chain-tab-content--active">
    <div class="mm-list-container">
      <table class="mm-table" id="cmScriptTable">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Start</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="cmScriptTableBody"></tbody>
      </table>
      <div id="cmScriptEmptyState" class="mm-empty-state">No scripts yet. Add a script below.</div>
    </div>
    <div class="mm-editor-footer">
      <input type="button" id="cmBtnAddRandom" value="Add Random Script">
      <input type="button" id="cmBtnAddSequence" value="Add Sequence Script">
      <input type="button" id="cmBtnAddSingle" value="Add Single Step Script">
      <input type="button" id="cmBtnAddEdgeScript" value="Set Edge Script" style="display:none">
    </div>
  </div>
  <div class="cm-diagram-resizer" id="cmDiagramResizer"></div>
  <div id="chainDiagram" class="chain-diagram-placeholder">Diagram will appear here</div>
</div>
<div id="cmViewScriptEditor" class="editor-view" style="display:none">
  <div class="mm-header">
    <h2 class="mm-title" id="cmScriptEditorTitle"></h2>
    <div class="mm-header-actions">
      <span id="cmScriptValidationMsg" class="mm-validation-msg"></span>
      <input type="button" id="cmBtnSaveScript" value="Save">
      <input type="button" id="cmBtnCancelScript" value="Cancel">
    </div>
  </div>
  <div class="mm-tab-bar" id="cmScriptTabBar">
    <button class="mm-tab mm-tab--active" data-tab="settings">Settings</button>
    <button class="mm-tab" data-tab="first">First</button>
    <button class="mm-tab" data-tab="fap">Fap</button>
    <button class="mm-tab" data-tab="stop">Stop</button>
    <button class="mm-tab" data-tab="cum">Cum</button>
    <button class="mm-tab" data-tab="deny">Deny</button>
  </div>
  <div class="mm-editor-body">
    <div id="cmScriptTabSettings" class="cm-tab-content cm-tab-content--active"></div>
    <div id="cmScriptTabFirst" class="cm-tab-content"><p class="cm-coming-soon">Coming soon</p></div>
    <div id="cmScriptTabFap" class="cm-tab-content"><p class="cm-coming-soon">Coming soon</p></div>
    <div id="cmScriptTabStop" class="cm-tab-content"><p class="cm-coming-soon">Coming soon</p></div>
    <div id="cmScriptTabCum" class="cm-tab-content"><p class="cm-coming-soon">Coming soon</p></div>
    <div id="cmScriptTabDeny" class="cm-tab-content"><p class="cm-coming-soon">Coming soon</p></div>
  </div>
</div>
<div id="cmTransModal" style="display:none">
  <div class="cm-trans-modal-inner">
    <h3 id="cmTransModalTitle" class="cm-trans-modal-title"></h3>
    <div id="cmTransEntryList"></div>
    <div id="cmTransWarning" class="cm-trans-warning" style="display:none">All weights are 0 - no transition can be selected.</div>
    <div class="cm-trans-add-row">
      <select id="cmTransAddSelect" class="mm-input cm-trans-add-select"></select>
      <input type="button" id="cmTransAddBtn" value="Add Transition">
    </div>
    <div class="cm-trans-modal-actions">
      <input type="button" id="cmTransSaveBtn" value="Save">
      <input type="button" id="cmTransCancelBtn" value="Cancel">
    </div>
  </div>
</div>`;

    document.getElementById("cmStartMsgHelp").addEventListener("click", () => {
      new Popup(
        "Text shown to the player before the chain begins. Displayed once, before the first script runs.\r\nLeave blank to show no message.",
      );
    });
    document.getElementById("cmEndMsgHelp").addEventListener("click", () => {
      new Popup(
        'Text shown when the chain finishes, replacing the default "Chain complete." message.\r\nLeave blank to use the default.',
      );
    });

    let chainsFormGroup = document.getElementById("buttonOpenChains").closest(".form-group");
    let statusRow = document.createElement("div");
    statusRow.className = "form-group gameModeAdvanced";
    statusRow.innerHTML =
      '<label class="col-sm-4 control-label">Active chain</label><div class="col-sm-8"><span id="spanActiveChain">Default</span></div>';
    chainsFormGroup.before(statusRow);

    let advancedRadio = document.getElementById("rbGameModeAdvanced");
    if (advancedRadio && !advancedRadio.checked) {
      statusRow.style.display = "none";
    }
  },

  showListView: function () {
    document.getElementById("cmViewList").style.display = "flex";
    DOM.cmViewEditor.style.display = "none";
    chainHTML._editingChainKey = null;
    chainHTML._tempChain = null;
    chainHTML.refreshChainList();
  },

  showEditorView: function (chainKey) {
    document.getElementById("cmViewList").style.display = "none";
    DOM.cmViewEditor.style.display = "flex";
    chainHTML._editingChainKey = chainKey;
    chainHTML._tempChain = JSON.parse(JSON.stringify(chainManager.chainList[chainKey]));
    if (!chainHTML._tempChain.settings) {
      chainHTML._tempChain.settings = { startMsg: "", endMsg: "" };
    }
    document.getElementById("cmEditorTitle").textContent = chainKey;
    document.getElementById("cmValidationMsg").textContent = "";
    chainHTML._diagramPanX = 0;
    chainHTML._diagramPanY = 0;
    chainHTML._diagramScale = 1.0;
    chainHTML._activeChainTab = null;
    chainHTML._switchChainTab("scripts");
    chainHTML._renderScriptsTable(chainKey);
    chainHTML._updateEdgeScriptButton();
    if (chainHTML._chainDirtyTracker) chainHTML._chainDirtyTracker.reset();
  },

  _flushChainSettings: function () {
    if (!chainHTML._tempChain) return;
    let el = document.getElementById("cmStartMsg");
    if (el) chainHTML._tempChain.settings.startMsg = el.value;
    el = document.getElementById("cmEndMsg");
    if (el) chainHTML._tempChain.settings.endMsg = el.value;
    if (chainHTML._tempChain.mode === "edge") {
      let minEl = document.getElementById("cmEdgeMinTarget");
      let maxEl = document.getElementById("cmEdgeMaxTarget");
      let showEl = document.getElementById("cmEdgeShowCount");
      if (minEl) chainHTML._tempChain.settings.minTargetEdges = parseInt(minEl.value) || 1;
      if (maxEl) chainHTML._tempChain.settings.maxTargetEdges = parseInt(maxEl.value) || 1;
      if (showEl) chainHTML._tempChain.settings.showEdgeCount = showEl.checked;
      let edgeExposed = chainHTML._readExposeBlock("edgeTarget");
      if (edgeExposed) {
        if (!chainHTML._tempChain.settings.exposed) chainHTML._tempChain.settings.exposed = {};
        chainHTML._tempChain.settings.exposed.edgeTarget = edgeExposed;
      }
    }
  },

  _switchChainTab: function (tab) {
    if (chainHTML._activeChainTab === "settings") {
      chainHTML._flushChainSettings();
    }
    chainHTML._activeChainTab = tab;
    document.querySelectorAll("#cmChainTabBar .mm-tab").forEach(function (b) {
      b.classList.toggle("mm-tab--active", b.getAttribute("data-chain-tab") === tab);
    });
    let onSettings = tab === "settings";
    document.getElementById("cmChainTabSettings").style.display = onSettings ? "flex" : "none";
    document.getElementById("cmChainTabScripts").style.display = onSettings ? "none" : "contents";
    DOM.cmDiagramResizer.style.display = onSettings ? "none" : "";
    DOM.chainDiagram.style.display = onSettings ? "none" : "";
    if (onSettings) {
      let chain = chainHTML._tempChain || {};
      let s = chain.settings || {};
      document.getElementById("cmStartMsg").value = s.startMsg || "";
      document.getElementById("cmEndMsg").value = s.endMsg || "";
      chainHTML._renderEdgeChainSettings(chain);
    }
  },

  _returnToChainEditor: function () {
    DOM.cmViewScriptEditor.style.display = "none";
    DOM.cmViewEditor.style.display = "flex";
    chainHTML.renderChainDiagram(chainHTML._tempChain);
  },

  buildChainRow: function (key) {
    let chain = chainManager.chainList[key];
    let isActive = chainManager.enabledChain === key;

    let tr = document.createElement("tr");
    tr.className = "mm-script-row" + (isActive ? " mm-script-row--active" : "");
    tr.setAttribute("data-chain-key", key);

    let tdName = document.createElement("td");
    tdName.textContent = key;

    let tdType = document.createElement("td");
    let typeBadge = document.createElement("span");
    let isEdgeChain = chain.mode === "edge";
    typeBadge.className = "mm-status-badge " + (isEdgeChain ? "cm-type--edge" : "cm-type--sequence");
    typeBadge.textContent = isEdgeChain ? "Edge" : "Endurance";
    tdType.appendChild(typeBadge);

    let tdCount = document.createElement("td");
    tdCount.textContent = chain.scripts.length;

    let tdStatus = document.createElement("td");
    let badge = document.createElement("span");
    badge.className = "mm-status-badge " + (isActive ? "mm-status--active" : "mm-status--inactive");
    badge.textContent = isActive ? "Active" : "Inactive";
    tdStatus.appendChild(badge);

    let tdActions = document.createElement("td");
    tdActions.className = "mm-cell-actions";

    let btnToggle = document.createElement("input");
    btnToggle.type = "button";
    btnToggle.value = isActive ? "Disable" : "Enable";
    btnToggle.addEventListener(
      "click",
      (function (k) {
        return function () {
          chainManager.enableChain(k);
        };
      })(key),
    );
    tdActions.appendChild(btnToggle);

    if (key !== "Classic" && key !== "Fast and Slow" && key !== "Edge Levels") {
      let btnEdit = document.createElement("input");
      btnEdit.type = "button";
      btnEdit.value = "Edit";
      btnEdit.addEventListener(
        "click",
        (function (k) {
          return function () {
            chainHTML.showEditorView(k);
          };
        })(key),
      );
      tdActions.appendChild(btnEdit);
    }

    let btnCopy = document.createElement("input");
    btnCopy.type = "button";
    btnCopy.value = "Copy";
    btnCopy.addEventListener(
      "click",
      (function (k) {
        return function () {
          chainManager.copyChain(k);
        };
      })(key),
    );
    tdActions.appendChild(btnCopy);

    let btnExport = document.createElement("input");
    btnExport.type = "button";
    btnExport.value = "Export";
    btnExport.addEventListener(
      "click",
      (function (k) {
        return function () {
          chainManager.exportChain(k);
        };
      })(key),
    );
    tdActions.appendChild(btnExport);

    if (key !== "Classic" && key !== "Fast and Slow" && key !== "Edge Levels") {
      let btnDelete = document.createElement("input");
      btnDelete.type = "button";
      btnDelete.value = "Delete";
      btnDelete.addEventListener(
        "click",
        (function (k) {
          return function () {
            chainManager.deleteChain(k);
          };
        })(key),
      );
      tdActions.appendChild(btnDelete);
    }

    tr.appendChild(tdName);
    tr.appendChild(tdType);
    tr.appendChild(tdCount);
    tr.appendChild(tdStatus);
    tr.appendChild(tdActions);
    return tr;
  },

  addChainRow: function (key) {
    let tbody = DOM.cmChainTableBody;
    tbody.appendChild(chainHTML.buildChainRow(key));
    DOM.cmEmptyState.style.display = "none";
  },

  removeChainRow: function (key) {
    let row = document.querySelector("#cmChainTableBody tr[data-chain-key='" + CSS.escape(key) + "']");
    if (row) row.remove();
    let tbody = DOM.cmChainTableBody;
    if (tbody.children.length === 0) {
      DOM.cmEmptyState.style.display = "";
    }
  },

  refreshChainRow: function (key) {
    let existing = document.querySelector("#cmChainTableBody tr[data-chain-key='" + CSS.escape(key) + "']");
    if (!existing) return;
    existing.replaceWith(chainHTML.buildChainRow(key));
  },

  refreshChainList: function () {
    let tbody = DOM.cmChainTableBody;
    tbody.innerHTML = "";
    let keys = Object.keys(chainManager.chainList);
    const PINNED = ["Classic", "Fast and Slow", "Edge Levels"];
    let sorted = PINNED.filter((k) => keys.includes(k)).concat(keys.filter((k) => !PINNED.includes(k)));
    if (sorted.length === 0) {
      DOM.cmEmptyState.style.display = "";
    } else {
      DOM.cmEmptyState.style.display = "none";
      for (let i = 0; i < sorted.length; i++) {
        tbody.appendChild(chainHTML.buildChainRow(sorted[i]));
      }
    }
  },
});
