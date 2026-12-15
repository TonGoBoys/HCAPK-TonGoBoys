const DEFAULT_CHAIN = {
  type: "chain",
  settings: { startMsg: "", endMsg: "" },
  scripts: [],
};

let pendingChainImportName = "";

function importChainFromFile(file) {
  ImportExportHelper.importJsonFromFile(file, chainManager._validateChainJson, "chain file", (parsed) => {
    ImportExportHelper.promptForName(
      "Enter a name for the imported chain:",
      pendingChainImportName,
      Object.keys(chainManager.chainList),
      "chain",
      (name) => {
        chainManager.chainList[name] = parsed;
        localStorage.setItem("chainLedger", JSON.stringify(chainManager.chainList));
        chainHTML.addChainRow(name);
        NotifMessage.display('Imported "' + name + '" successfully!');
      },
    );
  });
}

var chainHTML = {};

var chainManager = {
  chainList: {},
  enabledChain: "Classic",

  goToChainMenu: function () {
    document.getElementById("chainMenu").style.display = "flex";
    document.getElementById("mainwrapper").style.display = "none";
    document.body.style.overflow = "hidden";
    chainHTML.showListView();
  },

  goToMainMenu: function () {
    document.getElementById("chainMenu").style.display = "none";
    document.getElementById("mainwrapper").style.display = "";
    document.body.style.removeProperty("overflow");
  },

  enableChain: function (key) {
    if (typeof chainManager.chainList[key] !== "object") {
      NotifMessage.displayError("Enabled chain has wrong type or no longer exists.");
      chainManager.enabledChain = "Classic";
      localStorage.setItem("enabledChain", JSON.stringify("Classic"));
      chainHTML.refreshChainList();
      chainManager.updateChainStatusDisplay();
      return;
    }
    let previousKey = chainManager.enabledChain;
    if (chainManager.enabledChain === key && key !== "Classic" && key !== "Fast and Slow") {
      chainManager.enabledChain = "Classic";
    } else {
      chainManager.enabledChain = key;
    }
    let newKey = chainManager.enabledChain;
    localStorage.setItem("enabledChain", JSON.stringify(newKey));
    let toRefresh = new Set([previousKey, key, newKey].filter(Boolean));
    toRefresh.forEach((k) => chainHTML.refreshChainRow(k));
    chainManager.updateChainStatusDisplay();
  },

  deleteChain: function (key) {
    if (key === "Classic" || key === "Fast and Slow" || key === "Edge Levels") return;
    let popup = new Popup('Are you sure you want to delete "' + key + '"?');
    popup.addOption("Delete", () => {
      if (chainManager.enabledChain === key) {
        chainManager.enableChain(key);
      }
      delete chainManager.chainList[key];
      localStorage.setItem("chainLedger", JSON.stringify(chainManager.chainList));
      chainHTML.removeChainRow(key);
    });
    popup.addOption("Cancel", () => {});
  },

  copyChain: function (key) {
    let popup = new Popup('Enter a name for the copy of "' + key + '":');
    let nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Chain name";
    nameInput.value = key + " (copy)";
    nameInput.style.cssText =
      "display:block; margin-top:8px; width:100%; background:#1a1a28; color:#ddd; border:1px solid #444; border-radius:3px; padding:4px 8px; box-sizing:border-box;";
    popup.divPopup.appendChild(nameInput);
    popup.addOption("Copy", () => {
      let name = nameInput.value.trim();
      if (name === "") {
        NotifMessage.displayError("Please enter a name for the chain.");
        return;
      }
      if (typeof chainManager.chainList[name] === "object") {
        NotifMessage.displayError("A chain with that name already exists.");
        return;
      }
      chainManager.chainList[name] = JSON.parse(JSON.stringify(chainManager.chainList[key]));
      localStorage.setItem("chainLedger", JSON.stringify(chainManager.chainList));
      chainHTML.addChainRow(name);
    });
    popup.addOption("Cancel", () => {});
  },

  newChain: function (mode) {
    mode = mode || "endurance";
    let modeLabel = mode === "edge" ? "Edge Chain" : "Endurance Chain";
    let popup = new Popup("Enter a name for the new " + modeLabel + ":");
    let nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Chain name";
    nameInput.style.cssText =
      "display:block; margin-top:8px; width:100%; background:#1a1a28; color:#ddd; border:1px solid #444; border-radius:3px; padding:4px 8px; box-sizing:border-box;";
    popup.divPopup.appendChild(nameInput);
    popup.addOption("Create", () => {
      let name = nameInput.value.trim();
      if (name === "") {
        NotifMessage.displayError("Please enter a name for the chain.");
        return;
      }
      if (typeof chainManager.chainList[name] === "object") {
        NotifMessage.displayError("A chain with that name already exists.");
        return;
      }
      let settings = { startMsg: "", endMsg: "" };
      if (mode === "edge") {
        settings.minTargetEdges = 5;
        settings.maxTargetEdges = 10;
        settings.targetBiasMode = "uniform";
        settings.targetBiasA = 1.0;
        settings.showEdgeCount = true;
      }
      chainManager.chainList[name] = { type: "chain", mode: mode, settings: settings, scripts: [] };
      localStorage.setItem("chainLedger", JSON.stringify(chainManager.chainList));
      chainHTML.addChainRow(name);
      chainHTML.showEditorView(name);
    });
    popup.addOption("Cancel", () => {});
  },

  addScript: function (chainKey, type) {
    let popup = new Popup("Enter a name for the new script:");
    let nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = "Script name";
    nameInput.style.cssText =
      "display:block; margin-top:8px; width:100%; background:#1a1a28; color:#ddd; border:1px solid #444; border-radius:3px; padding:4px 8px; box-sizing:border-box;";
    popup.divPopup.appendChild(nameInput);
    popup.addOption("Add", () => {
      let name = nameInput.value.trim();
      if (name === "") {
        NotifMessage.displayError("Please enter a name for the script.");
        return;
      }
      let scripts = chainHTML._tempChain.scripts;
      let isFirst = scripts.filter((s) => s.type !== "advanced_edge").length === 0;
      let isEdgeChain = chainHTML._tempChain.mode === "edge";
      let entry = {
        type: type,
        name: name,
        startScript: isFirst,
        settings: {},
      };
      let loopDeny = isEdgeChain
        ? [
            {
              msg: "...",
              minTime: 0,
              maxTime: 0,
              minBeat: 0,
              maxBeat: 0,
              weight: 1,
              transitions: [{ target: "script:" + name, label: name, weight: 1.0 }],
            },
          ]
        : [];
      if (type === "advanced_random") {
        entry.first = [];
        entry.fap = [];
        entry.stop = [];
        entry.cum = [];
        entry.deny = loopDeny;
      } else if (type === "advanced_single") {
        entry.step = [];
        entry.cum = [];
        entry.deny = loopDeny;
      } else {
        entry.sequence = [];
        entry.cum = [];
        entry.deny = loopDeny;
      }
      scripts.push(entry);
      if (chainHTML._chainDirtyTracker) chainHTML._chainDirtyTracker.mark();
      chainHTML._renderScriptsTable(chainKey);
    });
    popup.addOption("Cancel", () => {});
  },

  addEdgeScript: function (chainKey) {
    let scripts = chainHTML._tempChain.scripts;
    if (scripts.some((s) => s.type === "advanced_edge")) {
      NotifMessage.displayError("This chain already has an Edge Script.");
      return;
    }
    let entry = {
      type: "advanced_edge",
      name: "Edge Script",
      startScript: false,
      breaks: [],
      cumChances: [{ minEdges: 1, maxEdges: 999, chance: 50 }],
      cum: [],
      deny: [],
    };
    scripts.push(entry);
    if (chainHTML._chainDirtyTracker) chainHTML._chainDirtyTracker.mark();
    chainHTML._renderScriptsTable(chainKey);
  },

  deleteScript: function (chainKey, idx) {
    let scripts = chainHTML._tempChain.scripts;
    let scriptName = scripts[idx] ? scripts[idx].name : "this script";
    let popup = new Popup('Are you sure you want to delete "' + scriptName + '"?');
    popup.addOption("Delete", () => {
      let wasStart = scripts[idx] && scripts[idx].startScript;
      scripts.splice(idx, 1);
      if (wasStart && scripts.length > 0) {
        scripts[0].startScript = true;
      }
      if (chainHTML._chainDirtyTracker) chainHTML._chainDirtyTracker.mark();
      chainHTML._renderScriptsTable(chainKey);
    });
    popup.addOption("Cancel", () => {});
  },

  setStartScript: function (chainKey, idx) {
    let scripts = chainHTML._tempChain.scripts;
    if (scripts[idx] && scripts[idx].type === "advanced_edge") return;
    for (let i = 0; i < scripts.length; i++) {
      scripts[i].startScript = i === idx;
    }
    chainHTML._renderScriptsTable(chainKey);
  },

  saveChain: function () {
    chainHTML._flushChainSettings();
    let key = chainHTML._editingChainKey;
    if (!key) return;
    let scripts = chainHTML._tempChain.scripts;
    let nonEdgeScripts = scripts.filter((s) => s.type !== "advanced_edge");
    if (nonEdgeScripts.length > 0 && !nonEdgeScripts.some((s) => s.startScript)) {
      nonEdgeScripts[0].startScript = true;
    }
    chainManager.chainList[key] = chainHTML._tempChain;
    localStorage.setItem("chainLedger", JSON.stringify(chainManager.chainList));
    chainHTML.showListView();
  },

  exportChain: function (key) {
    ImportExportHelper.exportJsonFile(key + ".json", chainManager.chainList[key]);
  },

  _validateChainJson: function (obj) {
    if (!obj || obj.type !== "chain" || !Array.isArray(obj.scripts)) {
      NotifMessage.displayError("Invalid chain file: missing type or scripts.");
      return false;
    }
    if (obj.mode && obj.mode !== "endurance" && obj.mode !== "edge") {
      NotifMessage.displayError("Invalid chain file: unknown chain mode.");
      return false;
    }
    return true;
  },

  updateChainStatusDisplay: function () {
    let el = document.getElementById("spanActiveChain");
    if (!el) return;
    el.textContent = chainManager.enabledChain || "Classic";
  },
};

function initializeChainList() {
  StorageVersion.migrate("chainLedgerVersion", 1, []);

  let ledger = localStorage.getItem("chainLedger");
  if (ledger) {
    try {
      chainManager.chainList = JSON.parse(ledger);
    } catch (e) {
      chainManager.chainList = {};
    }
  }

  // Always refresh built-in chains from code so updates are picked up
  chainManager.chainList["Classic"] = JSON.parse(JSON.stringify(DEFAULT_CLASSIC_CHAIN));
  chainManager.chainList["Fast and Slow"] = JSON.parse(JSON.stringify(DEFAULT_FAST_SLOW_CHAIN));
  chainManager.chainList["Edge Levels"] = JSON.parse(JSON.stringify(DEFAULT_EDGE_LEVELS_CHAIN));
  localStorage.setItem("chainLedger", JSON.stringify(chainManager.chainList));

  let enabledKey = null;
  let enabled = localStorage.getItem("enabledChain");
  if (enabled) {
    try {
      enabledKey = JSON.parse(enabled);
    } catch (e) {}
  }

  if (enabledKey && chainManager.chainList[enabledKey]) {
    chainManager.enabledChain = enabledKey;
  } else {
    chainManager.enabledChain = "Classic";
  }
  localStorage.setItem("enabledChain", JSON.stringify(chainManager.enabledChain));
  chainManager.updateChainStatusDisplay();
}
