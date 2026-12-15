var messages = {};

let pendingImportName = "";

function importScriptFromFile(file) {
  ImportExportHelper.importJsonFromFile(
    file,
    function (obj) {
      _migrateScriptTabKeys(obj);
      return scriptEditor._validateScriptJson(obj);
    },
    "script file",
    (parsed) => {
      ImportExportHelper.promptForName(
        "Enter a name for the imported script:",
        pendingImportName,
        Object.keys(scriptEditor.scriptList),
        "script",
        (name) => {
          scriptEditor.scriptList[name] = parsed;
          localStorage.setItem("scriptLedger", JSON.stringify(scriptEditor.scriptList));
          scriptHTML.addScriptRow(name);
          NotifMessage.display('Imported "' + name + '" successfully!');
        },
      );
    },
  );
}

var scriptEditor = {
  tempMessageStorage: {
    fap: [],
    stop: [],
    first: [],
    cum: [],
    deny: [],
    endurance: [],
  },
  tempScriptSettings: { startMsg: "", endMsg: "" },

  editingScript: false,
  editedScriptName: null,
  enabledScript: null,
  scriptList: {},
  _activeEditorTab: "fap",
  _sortCol: null,
  _sortDir: null,

  updateScriptStatusDisplay: function () {
    let el = document.getElementById("spanActiveScript");
    if (!el) return;
    el.textContent = scriptEditor.enabledScript || "None";
  },

  goToMainMenu: function () {
    document.getElementById("scriptMenu").style.display = "none";
    document.getElementById("mainwrapper").style.display = "";
    document.body.style.removeProperty("overflow");
  },

  goToScriptMenu: function () {
    document.getElementById("scriptMenu").style.display = "flex";
    document.getElementById("mainwrapper").style.display = "none";
    document.body.style.overflow = "hidden";
    scriptHTML.showListView();
  },

  enableScript: function (key) {
    if (typeof scriptEditor.scriptList[key] !== "object" && key !== null) {
      NotifMessage.displayError("Enabled script has wrong type or no longer exists.");
      scriptEditor.enabledScript = null;
      localStorage.setItem("enabledScript", JSON.stringify(null));
      return;
    }
    let previousKey = scriptEditor.enabledScript;
    if (scriptEditor.enabledScript === key) {
      scriptEditor.enabledScript = null;
      messages = Object.assign({}, scriptEditor.scriptList["Default"].data);
    } else {
      scriptEditor.enabledScript = key;
      messages = Object.assign({}, scriptEditor.scriptList[key].data);
    }
    localStorage.setItem("enabledScript", JSON.stringify(scriptEditor.enabledScript));
    if (previousKey) scriptHTML.refreshScriptRow(previousKey);
    if (key) scriptHTML.refreshScriptRow(key);
    scriptEditor.updateScriptStatusDisplay();
  },

  deleteScript: function (key) {
    if (key === "Default") return;
    let popup = new Popup('Are you sure you want to delete "' + key + '"?');
    popup.addOption("Delete", () => {
      if (scriptEditor.enabledScript === key) {
        scriptEditor.enableScript(key);
      }
      delete scriptEditor.scriptList[key];
      localStorage.setItem("scriptLedger", JSON.stringify(scriptEditor.scriptList));
      scriptHTML.removeScriptRow(key);
    });
    popup.addOption("Cancel", () => {});
  },

  exportScript: function (key) {
    ImportExportHelper.exportJsonFile(key + ".json", scriptEditor.scriptList[key]);
  },

  copyScript: function (key) {
    let popup = new Popup('Enter a name for the copy of "' + key + '":');
    let nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Script name";
    nameInput.value = key + " (copy)";
    nameInput.style.cssText =
      "display:block; margin-top:8px; width:100%; background:#1a1a28; color:#ddd; border:1px solid #444; border-radius:3px; padding:4px 8px; box-sizing:border-box;";
    popup.divPopup.appendChild(nameInput);
    popup.addOption("Copy", () => {
      let name = nameInput.value.trim();
      if (name === "") {
        NotifMessage.displayError("Please enter a name for the script.");
        return;
      }
      if (typeof scriptEditor.scriptList[name] === "object") {
        NotifMessage.displayError("A script with that name already exists.");
        return;
      }
      scriptEditor.scriptList[name] = JSON.parse(JSON.stringify(scriptEditor.scriptList[key]));
      localStorage.setItem("scriptLedger", JSON.stringify(scriptEditor.scriptList));
      scriptHTML.addScriptRow(name);
      NotifMessage.display('Created "' + name + '" as a copy of "' + key + '".');
    });
    popup.addOption("Cancel", () => {});
  },

  beginNewScript: function () {
    scriptEditor.tempMessageStorage = { fap: [], stop: [], first: [], cum: [], deny: [], endurance: [] };
    scriptEditor.tempScriptSettings = { startMsg: "", endMsg: "" };
    scriptEditor.editingScript = false;
    scriptEditor.editedScriptName = null;
    scriptEditor._activeEditorTab = "fap";
    scriptEditor._sortCol = null;
    scriptEditor._sortDir = null;
    scriptHTML.showEditorView("");
    if (scriptEditor._dirtyTracker) scriptEditor._dirtyTracker.reset();
  },

  beginEditScript: function (key) {
    scriptEditor.tempMessageStorage = JSON.parse(JSON.stringify(scriptEditor.scriptList[key].data));
    if (!scriptEditor.tempMessageStorage.endurance) scriptEditor.tempMessageStorage.endurance = [];
    // Normalize beat rate fields: migrate old beatRate to minBeat/maxBeat, ensure both exist
    ["fap", "stop", "first", "cum", "deny", "endurance"].forEach(function (cat) {
      (scriptEditor.tempMessageStorage[cat] || []).forEach(function (m) {
        if (m.beatRate !== undefined && m.minBeat === undefined) {
          m.minBeat = m.beatRate;
          m.maxBeat = m.beatRate;
          delete m.beatRate;
        }
        if (m.minBeat === undefined) m.minBeat = 0;
        if (m.maxBeat === undefined) m.maxBeat = 0;
      });
    });
    scriptEditor.tempScriptSettings = JSON.parse(
      JSON.stringify(scriptEditor.scriptList[key].settings || { startMsg: "", endMsg: "" }),
    );
    scriptEditor.editingScript = true;
    scriptEditor.editedScriptName = key;
    scriptEditor._activeEditorTab = "fap";
    scriptEditor._sortCol = null;
    scriptEditor._sortDir = null;
    scriptHTML.showEditorView(key);
    if (scriptEditor._dirtyTracker) scriptEditor._dirtyTracker.reset();
  },

  flushEditorTabToStorage: function () {
    let cat = scriptEditor._activeEditorTab;
    if (cat === "settings") {
      let el = document.getElementById("mmStartMsg");
      if (el) scriptEditor.tempScriptSettings.startMsg = el.value;
      el = document.getElementById("mmEndMsg");
      if (el) scriptEditor.tempScriptSettings.endMsg = el.value;
      return;
    }
    let rows = document.querySelectorAll("#mmMsgTableBody .mm-msg-row");
    let msgs = scriptEditor.tempMessageStorage[cat];
    rows.forEach(function (row) {
      let si = parseInt(row.getAttribute("data-storage-idx"));
      let m = msgs[si];
      if (!m) return;
      m.msg = row.querySelector(".mm-input-msg").value;
      m.minTime = parseFloat(row.querySelector(".mm-input-min").value) || 0;
      m.maxTime = parseFloat(row.querySelector(".mm-input-max").value) || 0;
      m.minBeat = parseFloat(row.querySelector(".mm-input-beat-min").value) || 0;
      m.maxBeat = parseFloat(row.querySelector(".mm-input-beat-max").value) || 0;
      let selectedMoods = Array.from(row.querySelectorAll(".mm-input-mood-cb"))
        .filter(function (cb) {
          return cb.checked;
        })
        .map(function (cb) {
          return cb.value;
        });
      if (selectedMoods.length > 0) m.mood = selectedMoods;
      else delete m.mood;
      let weightInput = row.querySelector(".mm-input-weight");
      if (weightInput) {
        let w = parseFloat(weightInput.value);
        m.weight = isNaN(w) ? 1.0 : w;
      } else {
        delete m.weight;
      }
      if (cat === "endurance") {
        let evilLongCb = row.querySelector(".mm-input-evillong");
        let lastRoundCb = row.querySelector(".mm-input-lastround");
        if (evilLongCb && evilLongCb.checked) m.evilLong = true;
        else delete m.evilLong;
        if (lastRoundCb && lastRoundCb.checked) m.lastRound = true;
        else delete m.lastRound;
      }
    });
  },

  addMessageToCategory: function (cat) {
    if (scriptEditor._dirtyTracker) scriptEditor._dirtyTracker.mark();
    scriptEditor.flushEditorTabToStorage();
    scriptEditor.tempMessageStorage[cat].push({ msg: "", minTime: 0, maxTime: 0, minBeat: 1.0, maxBeat: 1.0 });
    scriptHTML.renderMessagesForTab(cat);
    scriptHTML.renderTabBar();
    let body = document.querySelector(".mm-editor-body");
    if (body) body.scrollTop = body.scrollHeight;
  },

  deleteMessageFromCategory: function (cat, idx) {
    if (scriptEditor._dirtyTracker) scriptEditor._dirtyTracker.mark();
    scriptEditor.flushEditorTabToStorage();
    scriptEditor.tempMessageStorage[cat].splice(idx, 1);
    scriptHTML.renderMessagesForTab(cat);
    scriptHTML.renderTabBar();
  },

  validateEditorInputs: function () {
    let name = DOM.mmInputScriptName.value.trim();
    let msgEl = document.getElementById("mmValidationMsg");
    let fail = function (msg) {
      msgEl.textContent = msg;
      return false;
    };

    if (name === "") return fail("Please enter a script name.");

    if (
      typeof scriptEditor.scriptList[name] === "object" &&
      !(scriptEditor.editingScript && name === scriptEditor.editedScriptName)
    ) {
      return fail('A script named "' + name + '" already exists.');
    }

    let catLabels = { fap: "Fap", stop: "Stop", cum: "Cum", deny: "Deny", first: "First", endurance: "Endurance" };
    let requiredCats = ["fap", "stop", "cum", "deny", "first"];
    for (let i = 0; i < requiredCats.length; i++) {
      let cat = requiredCats[i];
      if (scriptEditor.tempMessageStorage[cat].length === 0) {
        return fail("Each category needs at least one message. Missing: " + catLabels[cat]);
      }
    }

    let allCats = ["fap", "stop", "cum", "deny", "first", "endurance"];
    for (let i = 0; i < allCats.length; i++) {
      let cat = allCats[i];
      let msgs = scriptEditor.tempMessageStorage[cat];
      for (let j = 0; j < msgs.length; j++) {
        let m = msgs[j];
        if (!m.msg || m.msg.trim() === "") {
          return fail(catLabels[cat] + " message " + (j + 1) + ": message text cannot be empty.");
        }
        if (isNaN(m.minTime) || m.minTime < 0) {
          return fail(catLabels[cat] + " message " + (j + 1) + ": invalid Min time.");
        }
        if (isNaN(m.maxTime) || m.maxTime < 0) {
          return fail(catLabels[cat] + " message " + (j + 1) + ": invalid Max time.");
        }
        if (m.maxTime < m.minTime) {
          return fail(catLabels[cat] + " message " + (j + 1) + ": Max must be >= Min.");
        }
        if (isNaN(m.minBeat) || m.minBeat < 0) {
          return fail(catLabels[cat] + " message " + (j + 1) + ": invalid Beat Min.");
        }
        if (isNaN(m.maxBeat) || m.maxBeat < 0) {
          return fail(catLabels[cat] + " message " + (j + 1) + ": invalid Beat Max.");
        }
        if (m.maxBeat < m.minBeat) {
          return fail(catLabels[cat] + " message " + (j + 1) + ": Beat Max must be >= Beat Min.");
        }
      }
    }

    msgEl.textContent = "";
    return true;
  },

  saveScript: function () {
    scriptEditor.flushEditorTabToStorage();
    if (!scriptEditor.validateEditorInputs()) return;

    let name = DOM.mmInputScriptName.value.trim();
    let oldName = scriptEditor.editedScriptName;

    if (scriptEditor.editingScript && oldName && oldName !== name) {
      delete scriptEditor.scriptList[oldName];
      if (scriptEditor.enabledScript === oldName) {
        scriptEditor.enabledScript = name;
        localStorage.setItem("enabledScript", JSON.stringify(name));
      }
    }

    scriptEditor.scriptList[name] = {
      type: "message",
      settings: JSON.parse(JSON.stringify(scriptEditor.tempScriptSettings)),
      data: JSON.parse(JSON.stringify(scriptEditor.tempMessageStorage)),
    };
    localStorage.setItem("scriptLedger", JSON.stringify(scriptEditor.scriptList));

    // If this is the active script, refresh messages immediately
    if (scriptEditor.enabledScript === name) {
      messages = Object.assign({}, scriptEditor.scriptList[name].data);
    }

    scriptHTML.showListView();
    NotifMessage.display("Script saved.");
  },

  _validateScriptJson: function (obj) {
    if (!obj || obj.type !== "message" || typeof obj.data !== "object") {
      NotifMessage.displayError("Invalid script file: missing type or data.");
      return false;
    }
    let required = ["fap", "stop", "first", "cum", "deny"];
    for (let i = 0; i < required.length; i++) {
      if (!Array.isArray(obj.data[required[i]])) {
        NotifMessage.displayError('Invalid script file: missing category "' + required[i] + '".');
        return false;
      }
    }
    return true;
  },
};

var scriptHTML = {
  initializeScriptMenu: function () {
    let scriptMenu = document.createElement("div");
    scriptMenu.id = "scriptMenu";
    scriptMenu.className = "editor-overlay";
    document.body.appendChild(scriptMenu);

    scriptMenu.innerHTML = `
<div id="mmViewList" class="editor-view">
  <div class="mm-header">
    <h2 class="mm-title">Scripts</h2>
    <input type="button" id="mmBtnBack" value="Back to Game">
  </div>
  <div class="mm-action-bar">
    <input type="button" id="mmBtnImport" value="Import Script">
    <input type="file" id="mmFileInput" accept=".hcm,.json" style="display:none">
    <input type="button" id="mmBtnNew" value="New Script">
  </div>
  <div class="mm-list-container">
    <table class="mm-table" id="mmScriptTable">
      <thead>
        <tr>
          <th>Name</th>
          <th>Fap</th>
          <th>Stop</th>
          <th>Cum</th>
          <th>Deny</th>
          <th>First</th>
          <th>End.</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody id="mmScriptTableBody"></tbody>
    </table>
    <div id="mmEmptyState" class="mm-empty-state">No scripts yet. Import a file or create a new script.</div>
  </div>
</div>
<div id="mmViewEditor" class="editor-view" style="display:none">
  <div class="mm-header">
    <input type="text" id="mmInputScriptName" placeholder="Script name">
    <div class="mm-header-actions">
      <span id="mmValidationMsg" class="mm-validation-msg"></span>
      <input type="button" id="mmBtnSave" value="Save Script">
      <input type="button" id="mmBtnCancel" value="Cancel">
    </div>
  </div>
  <div class="mm-tab-bar" id="mmTabBar">
    <button class="mm-tab" data-cat="settings">Settings</button>
    <button class="mm-tab" data-cat="first">First <span class="mm-tab-badge">0</span></button>
    <button class="mm-tab mm-tab--active" data-cat="fap">Fap <span class="mm-tab-badge">0</span></button>
    <button class="mm-tab" data-cat="stop">Stop <span class="mm-tab-badge">0</span></button>
    <button class="mm-tab" data-cat="cum">Cum <span class="mm-tab-badge">0</span></button>
    <button class="mm-tab" data-cat="deny">Deny <span class="mm-tab-badge">0</span></button>
    <button class="mm-tab" data-cat="endurance">Endurance <span class="mm-tab-badge">0</span></button>
  </div>
  <div id="mmSettingsPanel" class="cm-settings-panel" style="display:none">
    <div class="cm-settings-section">
      <div class="cm-settings-section-title">Start Message <input type="button" id="mmStartMsgHelp" class="helpButton" value="?"/></div>
      <textarea id="mmStartMsg" class="mm-input cm-msg-textarea" placeholder="Optional start message..."></textarea>
    </div>
    <div class="cm-settings-section">
      <div class="cm-settings-section-title">End Message <input type="button" id="mmEndMsgHelp" class="helpButton" value="?"/></div>
      <textarea id="mmEndMsg" class="mm-input cm-msg-textarea" placeholder="Optional end message..."></textarea>
    </div>
  </div>
  <div class="mm-editor-body">
    <table class="mm-table mm-msg-table">
      <thead>
        <tr>
          <th class="mm-col-msg" data-help="msg" data-sort="msg">Message <span class="mm-sort-ind"></span></th>
          <th class="mm-col-num" data-help="min" data-sort="min">Min (s) <span class="mm-sort-ind"></span></th>
          <th class="mm-col-num" data-help="max" data-sort="max">Max (s) <span class="mm-sort-ind"></span></th>
          <th class="mm-col-num" data-help="beatMin" data-sort="beatMin">Beat Min <span class="mm-sort-ind"></span></th>
          <th class="mm-col-num" data-help="beatMax" data-sort="beatMax">Beat Max <span class="mm-sort-ind"></span></th>
          <th class="mm-col-weight" data-help="weight" data-sort="weight">Weight <span class="mm-sort-ind"></span></th>
          <th class="mm-col-mood" data-help="mood">Mood</th>
          <th class="mm-col-del"></th>
        </tr>
      </thead>
      <tbody id="mmMsgTableBody"></tbody>
    </table>
  </div>
  <div class="mm-editor-footer">
    <input type="button" id="mmBtnAddMsg" value="+ Add Message">
  </div>
</div>`;

    addEditorHelpButtons(scriptMenu);

    document.getElementById("mmStartMsgHelp").addEventListener("click", () => {
      new Popup(
        "Text shown to the player before the script begins. Use this to give instructions or set the scene.\r\nLeave blank to show no message.",
      );
    });
    document.getElementById("mmEndMsgHelp").addEventListener("click", () => {
      new Popup(
        "Text shown when the script finishes, replacing the default end screen text.\r\nLeave blank to use the default ending.",
      );
    });

    wireSortHeaders(
      scriptMenu,
      function () {
        return { col: scriptEditor._sortCol, dir: scriptEditor._sortDir };
      },
      function (s) {
        scriptEditor._sortCol = s.col;
        scriptEditor._sortDir = s.dir;
      },
      function () {
        scriptEditor.flushEditorTabToStorage();
        scriptHTML.renderMessagesForTab(scriptEditor._activeEditorTab);
      },
    );

    // Inject "Scripts" button and active-script indicator at the top of the Edge section
    let firstNormal = document.querySelector("#basicOptionsWrapper .gameModeNormal");

    let btn = document.createElement("div");
    btn.className = "form-group gameModeNormal";
    btn.innerHTML =
      '<div class="col-sm-4"></div><div class="col-sm-8"><input type="button" id="mainMenuToScriptMenu" value="Scripts"></div>';
    firstNormal.before(btn);

    let statusRow = document.createElement("div");
    statusRow.className = "form-group gameModeNormal";
    statusRow.innerHTML =
      '<label class="col-sm-4 control-label">Active script</label><div class="col-sm-8"><span id="spanActiveScript">None</span></div>';
    btn.before(statusRow);

    // Sync initial visibility - the radio-click handler already ran before this injection
    let edgeRadio = document.getElementById("rbGameModeNormal");
    if (edgeRadio && !edgeRadio.checked) {
      statusRow.style.display = "none";
      btn.style.display = "none";
    }
  },

  showListView: function () {
    document.getElementById("mmViewList").style.display = "flex";
    document.getElementById("mmViewEditor").style.display = "none";
    scriptHTML.refreshScriptList();
  },

  showEditorView: function (key) {
    document.getElementById("mmViewList").style.display = "none";
    document.getElementById("mmViewEditor").style.display = "flex";
    DOM.mmInputScriptName.value = key;
    document.getElementById("mmValidationMsg").textContent = "";
    scriptEditor._activeEditorTab = "fap";
    scriptHTML.renderTabBar();
    scriptHTML.renderMessagesForTab("fap");
  },

  renderTabBar: function () {
    let tabs = document.querySelectorAll("#mmTabBar .mm-tab");
    tabs.forEach(function (tab) {
      let cat = tab.getAttribute("data-cat");
      let badge = tab.querySelector(".mm-tab-badge");
      if (badge && cat !== "settings") {
        badge.textContent = (scriptEditor.tempMessageStorage[cat] || []).length;
      }
      if (cat === scriptEditor._activeEditorTab) {
        tab.classList.add("mm-tab--active");
      } else {
        tab.classList.remove("mm-tab--active");
      }
    });
  },

  renderMessagesForTab: function (cat) {
    let tbody = DOM.mmMsgTableBody;
    tbody.innerHTML = "";
    let msgs = scriptEditor.tempMessageStorage[cat] || [];
    let indices = msgs.map(function (_, i) {
      return i;
    });
    if (scriptEditor._sortCol) {
      let col = scriptEditor._sortCol,
        dir = scriptEditor._sortDir;
      indices.sort(function (a, b) {
        return compareForSort(msgs[a], msgs[b], col, dir);
      });
    }
    for (let i = 0; i < indices.length; i++) {
      let si = indices[i];
      tbody.appendChild(scriptHTML._buildMsgRow(cat, si, msgs[si]));
    }
    updateSortIndicators(document.querySelector(".mm-msg-table"), scriptEditor._sortCol, scriptEditor._sortDir);
    scriptHTML._updateWeightPercents(cat);
  },

  _updateWeightPercents: function (cat) {
    if (!WEIGHT_TABS.includes(cat)) return;
    updateWeightPercents(DOM.mmMsgTableBody);
  },

  _buildMsgRow: function (cat, idx, msg) {
    let tr = buildMsgRow(msg, {
      showWeight: WEIGHT_TABS.includes(cat),
      showMood: true,
      showEnduranceFlags: cat === "endurance",
      showTransitions: false,
      onDelete: function () {
        scriptEditor.deleteMessageFromCategory(cat, idx);
      },
    });
    tr.setAttribute("data-storage-idx", idx);
    return tr;
  },

  switchTab: function (cat) {
    scriptEditor.flushEditorTabToStorage();
    scriptEditor._activeEditorTab = cat;
    scriptHTML.renderTabBar();
    if (cat === "settings") {
      document.getElementById("mmSettingsPanel").style.display = "";
      document.querySelector("#mmViewEditor .mm-editor-body").style.display = "none";
      document.querySelector("#mmViewEditor .mm-editor-footer").style.display = "none";
      document.getElementById("mmStartMsg").value = scriptEditor.tempScriptSettings.startMsg || "";
      document.getElementById("mmEndMsg").value = scriptEditor.tempScriptSettings.endMsg || "";
    } else {
      document.getElementById("mmSettingsPanel").style.display = "none";
      document.querySelector("#mmViewEditor .mm-editor-body").style.removeProperty("display");
      document.querySelector("#mmViewEditor .mm-editor-footer").style.removeProperty("display");
      scriptHTML.renderMessagesForTab(cat);
    }
  },

  buildScriptRow: function (key) {
    let script = scriptEditor.scriptList[key];
    let isActive = scriptEditor.enabledScript === key;

    let tr = document.createElement("tr");
    tr.className = "mm-script-row" + (isActive ? " mm-script-row--active" : "");
    tr.setAttribute("data-script-key", key);

    let tdName = document.createElement("td");
    tdName.textContent = key;

    let cats = ["fap", "stop", "cum", "deny", "first", "endurance"];
    let tds = [tdName];
    for (let i = 0; i < cats.length; i++) {
      let td = document.createElement("td");
      td.textContent = (script.data[cats[i]] || []).length;
      tds.push(td);
    }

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
          scriptEditor.enableScript(k);
        };
      })(key),
    );

    tdActions.appendChild(btnToggle);

    if (key !== "Default") {
      let btnEdit = document.createElement("input");
      btnEdit.type = "button";
      btnEdit.value = "Edit";
      btnEdit.addEventListener(
        "click",
        (function (k) {
          return function () {
            scriptEditor.beginEditScript(k);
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
          scriptEditor.copyScript(k);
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
          scriptEditor.exportScript(k);
        };
      })(key),
    );
    tdActions.appendChild(btnExport);

    if (key !== "Default") {
      let btnDelete = document.createElement("input");
      btnDelete.type = "button";
      btnDelete.value = "Delete";
      btnDelete.addEventListener(
        "click",
        (function (k) {
          return function () {
            scriptEditor.deleteScript(k);
          };
        })(key),
      );
      tdActions.appendChild(btnDelete);
    }

    tds.push(tdStatus);
    tds.push(tdActions);
    for (let i = 0; i < tds.length; i++) tr.appendChild(tds[i]);
    return tr;
  },

  addScriptRow: function (key) {
    let tbody = DOM.mmScriptTableBody;
    tbody.appendChild(scriptHTML.buildScriptRow(key));
    DOM.mmEmptyState.style.display = "none";
  },

  removeScriptRow: function (key) {
    let row = document.querySelector("#mmScriptTableBody tr[data-script-key='" + CSS.escape(key) + "']");
    if (row) row.remove();
    let tbody = DOM.mmScriptTableBody;
    if (tbody.children.length === 0) {
      DOM.mmEmptyState.style.display = "";
    }
  },

  refreshScriptRow: function (key) {
    let existing = document.querySelector("#mmScriptTableBody tr[data-script-key='" + CSS.escape(key) + "']");
    if (!existing) return;
    let fresh = scriptHTML.buildScriptRow(key);
    existing.replaceWith(fresh);
  },

  refreshScriptList: function () {
    let tbody = DOM.mmScriptTableBody;
    tbody.innerHTML = "";
    let keys = Object.keys(scriptEditor.scriptList);
    // Default always appears first
    let sorted = keys.filter((k) => k === "Default").concat(keys.filter((k) => k !== "Default"));
    if (sorted.length === 0) {
      DOM.mmEmptyState.style.display = "";
    } else {
      DOM.mmEmptyState.style.display = "none";
      for (let i = 0; i < sorted.length; i++) {
        tbody.appendChild(scriptHTML.buildScriptRow(sorted[i]));
      }
    }
  },
};

function initializeScriptMenuListeners() {
  document.getElementById("mmBtnBack").addEventListener("click", scriptEditor.goToMainMenu);
  document.getElementById("mmBtnImport").addEventListener("click", function () {
    DOM.mmFileInput.value = "";
    DOM.mmFileInput.click();
  });
  DOM.mmFileInput.addEventListener("change", function (e) {
    let file = e.target.files[0];
    if (!file) return;
    pendingImportName = file.name.replace(/\.[^.]+$/, "");
    importScriptFromFile(file);
  });
  document.getElementById("mmBtnNew").addEventListener("click", scriptEditor.beginNewScript);

  scriptEditor._dirtyTracker = new DirtyTracker(document.getElementById("mmViewEditor"));
  document.getElementById("mmBtnCancel").addEventListener("click", function () {
    confirmDiscardIfDirty(scriptEditor._dirtyTracker, scriptHTML.showListView);
  });
  document.getElementById("mmBtnSave").addEventListener("click", scriptEditor.saveScript);
  document.getElementById("mmBtnAddMsg").addEventListener("click", function () {
    scriptEditor.addMessageToCategory(scriptEditor._activeEditorTab);
  });

  document.getElementById("mmTabBar").addEventListener("click", function (e) {
    let tab = e.target.closest(".mm-tab");
    if (!tab) return;
    let cat = tab.getAttribute("data-cat");
    if (cat) scriptHTML.switchTab(cat);
  });

  document.getElementById("mainMenuToScriptMenu").addEventListener("click", scriptEditor.goToScriptMenu);

  DOM.mmMsgTableBody.addEventListener("input", function (e) {
    if (e.target.classList.contains("mm-input-weight")) {
      scriptHTML._updateWeightPercents(scriptEditor._activeEditorTab);
    }
  });
}

function _migrateScriptTabKeys(scriptData) {
  const rename = { go: "fap", finish: "cum", noCum: "deny" };
  if (!scriptData || !scriptData.data) return;
  let changed = false;
  for (let [oldKey, newKey] of Object.entries(rename)) {
    if (scriptData.data[oldKey] !== undefined) {
      scriptData.data[newKey] = scriptData.data[oldKey];
      delete scriptData.data[oldKey];
      changed = true;
    }
  }
  return changed;
}

function initializeScriptList() {
  StorageVersion.migrate("scriptLedgerVersion", 1, [
    {
      from: 0,
      to: 1,
      run: function () {
        if (!localStorage.getItem("scriptLedger") && localStorage.getItem("modLedger")) {
          localStorage.setItem("scriptLedger", localStorage.getItem("modLedger"));
          localStorage.removeItem("modLedger");
        }
        if (!localStorage.getItem("enabledScript") && localStorage.getItem("enabledMessageMod")) {
          localStorage.setItem("enabledScript", localStorage.getItem("enabledMessageMod"));
          localStorage.removeItem("enabledMessageMod");
        }
      },
    },
  ]);

  let ledger = localStorage.getItem("scriptLedger");
  if (ledger) {
    try {
      scriptEditor.scriptList = JSON.parse(ledger);
    } catch (e) {
      scriptEditor.scriptList = {};
    }
  }

  // Migrate any scripts still using old tab keys (go/finish/noCum -> fap/cum/deny)
  let needsSave = false;
  for (let key of Object.keys(scriptEditor.scriptList)) {
    if (_migrateScriptTabKeys(scriptEditor.scriptList[key])) needsSave = true;
  }
  if (needsSave) localStorage.setItem("scriptLedger", JSON.stringify(scriptEditor.scriptList));

  // Always refresh Default from code so updates are picked up
  scriptEditor.scriptList["Default"] = DEFAULT_SCRIPT;
  localStorage.setItem("scriptLedger", JSON.stringify(scriptEditor.scriptList));

  let enabledKey = null;
  let enabled = localStorage.getItem("enabledScript");
  if (enabled) {
    try {
      enabledKey = JSON.parse(enabled);
    } catch (e) {}
  }

  if (enabledKey && scriptEditor.scriptList[enabledKey]) {
    scriptEditor.enableScript(enabledKey);
  } else {
    scriptEditor.enableScript("Default");
  }
}

window.addEventListener("load", function () {
  scriptHTML.initializeScriptMenu();
  initializeScriptMenuListeners();
  initializeScriptList();
});
