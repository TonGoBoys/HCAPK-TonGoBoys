Object.assign(chainHTML, {
  _renderScriptsTable: function (chainKey) {
    let tbody = document.getElementById("cmScriptTableBody");
    tbody.innerHTML = "";
    let scripts = chainHTML._tempChain ? chainHTML._tempChain.scripts : [];
    let nonEdge = scripts.filter((s) => s.type !== "advanced_edge");
    if (scripts.length === 0) {
      document.getElementById("cmScriptEmptyState").style.display = "";
    } else {
      document.getElementById("cmScriptEmptyState").style.display = "none";
      for (let i = 0; i < scripts.length; i++) {
        tbody.appendChild(chainHTML.buildScriptRow(chainKey, i));
      }
    }
    chainHTML._updateEdgeScriptButton();
    chainHTML.renderChainDiagram(chainHTML._tempChain);
  },

  _updateEdgeScriptButton: function () {
    let btn = document.getElementById("cmBtnAddEdgeScript");
    if (!btn) return;
    let chain = chainHTML._tempChain;
    let isEdge = chain && chain.mode === "edge";
    btn.style.display = isEdge ? "" : "none";
    if (isEdge) {
      let hasEdgeScript = chain.scripts && chain.scripts.some((s) => s.type === "advanced_edge");
      btn.disabled = hasEdgeScript;
      btn.value = hasEdgeScript ? "Edge Script (set)" : "Set Edge Script";
    }
  },

  buildScriptRow: function (chainKey, idx) {
    let script = chainHTML._tempChain.scripts[idx];
    let isEdgeScript = script.type === "advanced_edge";

    let tr = document.createElement("tr");
    tr.className = "mm-script-row";
    tr.setAttribute("data-script-idx", idx);

    let tdName = document.createElement("td");
    tdName.textContent = script.name;

    let tdType = document.createElement("td");
    let typeBadge = document.createElement("span");
    let typeClass =
      script.type === "advanced_random"
        ? "cm-type--random"
        : script.type === "advanced_single"
          ? "cm-type--single"
          : script.type === "advanced_edge"
            ? "cm-type--edge"
            : "cm-type--sequence";
    let typeLabel =
      script.type === "advanced_random"
        ? "Random"
        : script.type === "advanced_single"
          ? "Single"
          : script.type === "advanced_edge"
            ? "Edge"
            : "Sequence";
    typeBadge.className = "mm-status-badge " + typeClass;
    typeBadge.textContent = typeLabel;
    tdType.appendChild(typeBadge);

    let tdStart = document.createElement("td");
    if (!isEdgeScript) {
      let radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "cmStartScript_" + chainKey;
      radio.checked = !!script.startScript;
      radio.addEventListener(
        "change",
        (function (k, i) {
          return function () {
            chainManager.setStartScript(k, i);
          };
        })(chainKey, idx),
      );
      tdStart.appendChild(radio);
    }

    let tdActions = document.createElement("td");
    tdActions.className = "mm-cell-actions";

    let btnEdit = document.createElement("input");
    btnEdit.type = "button";
    btnEdit.value = "Edit";
    btnEdit.addEventListener(
      "click",
      (function (k, i) {
        return function () {
          chainHTML.openScriptEditor(k, i);
        };
      })(chainKey, idx),
    );
    tdActions.appendChild(btnEdit);

    let btnDelete = document.createElement("input");
    btnDelete.type = "button";
    btnDelete.value = "Delete";
    btnDelete.addEventListener(
      "click",
      (function (k, i) {
        return function () {
          chainManager.deleteScript(k, i);
        };
      })(chainKey, idx),
    );
    tdActions.appendChild(btnDelete);

    tr.appendChild(tdName);
    tr.appendChild(tdType);
    tr.appendChild(tdStart);
    tr.appendChild(tdActions);
    return tr;
  },

  openScriptEditor: function (chainKey, idx) {
    if (chainHTML._tempChain.scripts[idx] && chainHTML._tempChain.scripts[idx].type === "advanced_edge") {
      chainHTML.openEdgeScriptEditor(chainKey, idx);
      return;
    }
    const RANDOM_DEFAULTS = {
      minTime: 15,
      maxTime: 30,
      biasMode: "uniform",
      biasA: 1.0,
      cumChance: 0,
      stopBehavior: "alternating",
      stopChance: 75,
    };
    const SEQUENCE_DEFAULTS = {
      cumChance: 0,
      minRepeats: 0,
      maxRepeats: 0,
      repeatBiasMode: "uniform",
      repeatBiasA: 1.0,
      breakMsg: "",
      breakMinTime: 0,
      breakMaxTime: 0,
    };
    const SINGLE_DEFAULTS = {
      cumChance: 0,
    };
    DOM.cmViewEditor.style.display = "none";
    DOM.cmViewScriptEditor.style.display = "flex";
    chainHTML._tempScript = JSON.parse(JSON.stringify(chainHTML._tempChain.scripts[idx]));
    chainHTML._editingScriptIdx = idx;
    chainHTML._sortCol = null;
    chainHTML._sortDir = null;
    let isRandom = chainHTML._tempScript.type === "advanced_random";
    let isSingle = chainHTML._tempScript.type === "advanced_single";
    let defaults = isRandom ? RANDOM_DEFAULTS : isSingle ? SINGLE_DEFAULTS : SEQUENCE_DEFAULTS;
    let s = chainHTML._tempScript.settings;
    for (let key in defaults) {
      if (s[key] === undefined) s[key] = defaults[key];
    }
    document.getElementById("cmScriptEditorTitle").textContent = chainHTML._tempScript.name;
    let tabs = isRandom
      ? ["settings", "first", "fap", "stop", "cum", "deny"]
      : isSingle
        ? ["settings", "step", "cum", "deny"]
        : ["settings", "sequence", "cum", "deny"];
    let tabBar = DOM.cmScriptTabBar;
    tabBar.innerHTML = tabs
      .map(function (t, i) {
        let cap = t.charAt(0).toUpperCase() + t.slice(1);
        let badge = t !== "settings" ? ' <span class="mm-tab-badge">' + chainHTML._tabMsgCount(t) + "</span>" : "";
        return (
          '<button class="mm-tab' +
          (i === 0 ? " mm-tab--active" : "") +
          '" data-tab="' +
          t +
          '">' +
          cap +
          badge +
          "</button>"
        );
      })
      .join("");
    let editorBody = document.querySelector("#cmViewScriptEditor .mm-editor-body");
    editorBody.innerHTML = tabs
      .map(function (t, i) {
        let cap = t.charAt(0).toUpperCase() + t.slice(1);
        return (
          '<div id="cmScriptTab' +
          cap +
          '" class="cm-tab-content' +
          (i === 0 ? " cm-tab-content--active" : "") +
          '"></div>'
        );
      })
      .join("");
    editorBody.addEventListener("input", function (e) {
      if (!e.target.classList.contains("mm-input-weight")) return;
      let tbody = e.target.closest("tbody");
      if (!tbody) return;
      let tabName = tbody.id.replace("cmMsgBody", "");
      chainHTML._updateWeightPercents(tabName);
    });
    if (isRandom) {
      chainHTML._renderScriptEditorSettings();
      ["first", "fap", "stop", "cum", "deny"].forEach(function (t) {
        chainHTML._renderScriptEditorMsgTab(t);
      });
    } else if (isSingle) {
      chainHTML._renderScriptEditorSettingsSingle();
      ["step", "cum", "deny"].forEach(function (t) {
        chainHTML._renderScriptEditorMsgTab(t);
      });
    } else {
      chainHTML._renderScriptEditorSettingsSequence();
      chainHTML._renderSequenceTab();
      ["cum", "deny"].forEach(function (t) {
        chainHTML._renderScriptEditorMsgTab(t);
      });
    }
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.reset();
  },

  saveScript: function () {
    if (chainHTML._tempScript && chainHTML._tempScript.type === "advanced_edge") {
      chainHTML.saveEdgeScript();
      return;
    }
    let isRandom = chainHTML._tempScript && chainHTML._tempScript.type === "advanced_random";
    let isSingle = chainHTML._tempScript && chainHTML._tempScript.type === "advanced_single";
    let validationError = isRandom
      ? chainHTML._validateRandomTabs()
      : isSingle
        ? chainHTML._validateSingleTabs()
        : chainHTML._validateSequenceTabs();
    let validationEl = document.getElementById("cmScriptValidationMsg");
    if (validationError) {
      if (validationEl) validationEl.textContent = validationError;
      return;
    }
    if (validationEl) validationEl.textContent = "";
    let cumChance = parseFloat(DOM.cmSetCumChance.value) || 0;
    if (isRandom) {
      let minTime = parseFloat(DOM.cmSetMinTime.value) || 1;
      let maxTime = parseFloat(DOM.cmSetMaxTime.value) || 10;
      let isSmooth = document.getElementById("cmSetSmoothBias").checked;
      let biasA = parseFloat(DOM.cmSetBiasA.value) || 1.0;
      let stopRandom = document.getElementById("cmSetStopRandom").checked;
      let stopChance = parseFloat(DOM.cmSetStopChance.value) || 0;
      chainHTML._tempScript.settings = {
        minTime: minTime,
        maxTime: maxTime,
        biasMode: isSmooth ? "smooth" : "uniform",
        biasA: biasA,
        cumChance: cumChance,
        stopBehavior: stopRandom ? "random" : "alternating",
        stopChance: stopChance,
        exposed: {
          timing: chainHTML._readExposeBlock("timing"),
          cum: chainHTML._readExposeBlock("cum"),
        },
      };
      ["first", "fap", "stop", "cum", "deny"].forEach(function (t) {
        chainHTML._tempScript[t] = chainHTML._readMsgTab(t);
      });
    } else if (isSingle) {
      chainHTML._tempScript.settings = {
        cumChance: cumChance,
        exposed: {
          cum: chainHTML._readExposeBlock("cum"),
        },
      };
      chainHTML._tempScript.step = chainHTML._readMsgTab("step");
      ["cum", "deny"].forEach(function (t) {
        chainHTML._tempScript[t] = chainHTML._readMsgTab(t);
      });
    } else {
      let minRepeats = parseInt(DOM.cmSeqMinRepeats.value) || 0;
      let maxRepeats = parseInt(DOM.cmSeqMaxRepeats.value) || 0;
      let isRepeatSmooth = document.getElementById("cmSeqSmoothBias").checked;
      let repeatBiasA = parseFloat(DOM.cmSeqBiasA.value) || 1.0;
      let breakMsg = document.getElementById("cmSeqBreakMsg").value;
      let breakMinTime = parseFloat(document.getElementById("cmSeqBreakMinTime").value) || 0;
      let breakMaxTime = parseFloat(document.getElementById("cmSeqBreakMaxTime").value) || 0;
      chainHTML._tempScript.settings = {
        cumChance: cumChance,
        minRepeats: minRepeats,
        maxRepeats: maxRepeats,
        repeatBiasMode: isRepeatSmooth ? "smooth" : "uniform",
        repeatBiasA: repeatBiasA,
        breakMsg: breakMsg,
        breakMinTime: breakMinTime,
        breakMaxTime: breakMaxTime,
        exposed: {
          repeats: chainHTML._readExposeBlock("repeats"),
          cum: chainHTML._readExposeBlock("cum"),
        },
      };
      chainHTML._tempScript.sequence = chainHTML._readMsgTab("sequence");
      ["cum", "deny"].forEach(function (t) {
        chainHTML._tempScript[t] = chainHTML._readMsgTab(t);
      });
    }
    chainHTML._tempChain.scripts[chainHTML._editingScriptIdx] = chainHTML._tempScript;
    if (chainHTML._chainDirtyTracker) chainHTML._chainDirtyTracker.mark();
    chainHTML._tempScript = null;
    chainHTML._editingScriptIdx = null;
    chainHTML._returnToChainEditor();
  },

  cancelScript: function () {
    chainHTML._tempScript = null;
    chainHTML._editingScriptIdx = null;
    chainHTML._returnToChainEditor();
  },

  _validateRandomTabs: function () {
    let cumChance = parseFloat(DOM.cmSetCumChance.value) || 0;
    let required = { first: true, fap: true, stop: false, cum: cumChance > 0, deny: cumChance < 100 };
    let tabs = ["first", "fap", "stop", "cum", "deny"];
    for (let i = 0; i < tabs.length; i++) {
      let tab = tabs[i];
      let cap = tab.charAt(0).toUpperCase() + tab.slice(1);
      let rows = chainHTML._readMsgTab(tab);
      if (required[tab] && rows.length === 0) {
        return cap + " tab: at least one message required";
      }
      for (let j = 0; j < rows.length; j++) {
        let r = rows[j];
        if (!r.msg.trim()) return cap + " tab: message text cannot be empty";
        if (r.maxTime < r.minTime) return cap + " tab: Max Time must be >= Min Time";
        if (r.maxBeat < r.minBeat) return cap + " tab: Beat Max must be >= Beat Min";
      }
    }
    return null;
  },

  _validateSequenceTabs: function () {
    let cumChance = parseFloat(DOM.cmSetCumChance.value) || 0;
    let seqRows = chainHTML._readMsgTab("sequence");
    if (seqRows.length === 0) return "Sequence tab: at least one step required";
    for (let j = 0; j < seqRows.length; j++) {
      let r = seqRows[j];
      if (!r.msg.trim()) return "Sequence tab: message text cannot be empty";
      if (r.maxTime < r.minTime) return "Sequence tab: Max Time must be >= Min Time";
      if (r.maxBeat < r.minBeat) return "Sequence tab: Beat Max must be >= Beat Min";
    }
    if (cumChance > 0) {
      let cumRows = chainHTML._readMsgTab("cum");
      if (cumRows.length === 0) return "Cum tab: at least one message required";
      for (let j = 0; j < cumRows.length; j++) {
        let r = cumRows[j];
        if (!r.msg.trim()) return "Cum tab: message text cannot be empty";
        if (r.maxTime < r.minTime) return "Cum tab: Max Time must be >= Min Time";
        if (r.maxBeat < r.minBeat) return "Cum tab: Beat Max must be >= Beat Min";
      }
    }
    let denyRows = chainHTML._readMsgTab("deny");
    if (denyRows.length === 0) return "Deny tab: at least one message required";
    for (let j = 0; j < denyRows.length; j++) {
      let r = denyRows[j];
      if (!r.msg.trim()) return "Deny tab: message text cannot be empty";
      if (r.maxTime < r.minTime) return "Deny tab: Max Time must be >= Min Time";
      if (r.maxBeat < r.minBeat) return "Deny tab: Beat Max must be >= Beat Min";
    }
    let minR = parseInt(DOM.cmSeqMinRepeats.value) || 0;
    let maxR = parseInt(DOM.cmSeqMaxRepeats.value) || 0;
    if (maxR < minR) return "Settings: Max repeats must be >= Min repeats";
    let breakMin = parseFloat(document.getElementById("cmSeqBreakMinTime").value) || 0;
    let breakMax = parseFloat(document.getElementById("cmSeqBreakMaxTime").value) || 0;
    if (breakMax < breakMin) return "Settings: Break max time must be >= min time";
    return null;
  },

  _validateSingleTabs: function () {
    let cumChance = parseFloat(DOM.cmSetCumChance.value) || 0;
    let stepRows = chainHTML._readMsgTab("step");
    if (stepRows.length === 0) return "Step tab: at least one message required";
    for (let j = 0; j < stepRows.length; j++) {
      let r = stepRows[j];
      if (!r.msg.trim()) return "Step tab: message text cannot be empty";
      if (r.maxTime < r.minTime) return "Step tab: Max Time must be >= Min Time";
      if (r.maxBeat < r.minBeat) return "Step tab: Beat Max must be >= Beat Min";
    }
    if (cumChance > 0) {
      let cumRows = chainHTML._readMsgTab("cum");
      if (cumRows.length === 0) return "Cum tab: at least one message required";
      for (let j = 0; j < cumRows.length; j++) {
        let r = cumRows[j];
        if (!r.msg.trim()) return "Cum tab: message text cannot be empty";
        if (r.maxTime < r.minTime) return "Cum tab: Max Time must be >= Min Time";
        if (r.maxBeat < r.minBeat) return "Cum tab: Beat Max must be >= Beat Min";
      }
    }
    let denyRows = chainHTML._readMsgTab("deny");
    if (denyRows.length === 0) return "Deny tab: at least one message required";
    for (let j = 0; j < denyRows.length; j++) {
      let r = denyRows[j];
      if (!r.msg.trim()) return "Deny tab: message text cannot be empty";
      if (r.maxTime < r.minTime) return "Deny tab: Max Time must be >= Min Time";
      if (r.maxBeat < r.minBeat) return "Deny tab: Beat Max must be >= Beat Min";
    }
    return null;
  },
});
