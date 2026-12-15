Object.assign(chainHTML, {
  _renderEdgeChainSettings: function (chain) {
    let existing = document.getElementById("cmEdgeSettingsSection");
    if (existing) existing.remove();
    if (!chain || chain.mode !== "edge") return;
    let s = chain.settings || {};
    let exposed = s.exposed || {};
    let panel = document.getElementById("cmChainTabSettings");
    if (!panel) return;
    let section = document.createElement("div");
    section.id = "cmEdgeSettingsSection";
    section.className = "cm-settings-section";
    section.innerHTML = `
<div class="cm-settings-section-header">
  <div class="cm-settings-section-title">Edge Target</div>
  ${chainHTML._exposeToggleHTML("edgeTarget", exposed.edgeTarget)}
</div>
${chainHTML._exposeFieldsHTML("edgeTarget", exposed.edgeTarget)}
<div class="cm-settings-group">
  <div class="cm-settings-label">Min target edges</div>
  <div class="cm-settings-controls">
    <input type="number" id="cmEdgeMinTarget" class="mm-input mm-input-num" min="1" value="${s.minTargetEdges || 1}">
  </div>
</div>
<div class="cm-settings-group">
  <div class="cm-settings-label">Max target edges</div>
  <div class="cm-settings-controls">
    <input type="number" id="cmEdgeMaxTarget" class="mm-input mm-input-num" min="1" value="${s.maxTargetEdges || 1}">
  </div>
</div>
<div class="cm-settings-group">
  <div class="cm-settings-label">Show edge count</div>
  <div class="cm-settings-controls">
    <label class="mm-cb-label">
      <input type="checkbox" id="cmEdgeShowCount"${s.showEdgeCount !== false ? " checked" : ""}>
      Show current edge count to player (target stays hidden)
    </label>
  </div>
</div>`;
    panel.querySelector(".cm-settings-panel").appendChild(section);
    chainHTML._wireExposeBlock("edgeTarget");
  },

  openEdgeScriptEditor: function (chainKey, idx) {
    DOM.cmViewEditor.style.display = "none";
    DOM.cmViewScriptEditor.style.display = "flex";
    chainHTML._tempScript = JSON.parse(JSON.stringify(chainHTML._tempChain.scripts[idx]));
    chainHTML._editingScriptIdx = idx;
    document.getElementById("cmScriptEditorTitle").textContent = chainHTML._tempScript.name;
    let tabs = ["breaks", "cumchances", "cum", "deny"];
    let tabLabels = { breaks: "Breaks", cumchances: "Cum Chances", cum: "Cum", deny: "Deny" };
    let tabBar = DOM.cmScriptTabBar;
    tabBar.innerHTML = tabs
      .map(function (t, i) {
        let label = tabLabels[t];
        let dataKey = t === "cumchances" ? "cumChances" : t;
        let count = Array.isArray(chainHTML._tempScript[dataKey]) ? chainHTML._tempScript[dataKey].length : 0;
        return (
          '<button class="mm-tab' +
          (i === 0 ? " mm-tab--active" : "") +
          '" data-tab="' +
          t +
          '">' +
          label +
          ' <span class="mm-tab-badge">' +
          count +
          "</span></button>"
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
    chainHTML._renderEdgeBreaksTab();
    chainHTML._renderEdgeCumChancesTab();
    chainHTML._renderEdgeEntryTab("cum");
    chainHTML._renderEdgeEntryTab("deny");
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.reset();
  },

  _edgeEntryDefaultTransitions: function (tabName) {
    if (tabName === "breaks") return [{ target: "none", label: "Continue", weight: 1.0 }];
    return [{ target: "end", label: "End Chain", weight: 1.0 }];
  },

  _buildEdgeEntryRow: function (tabName, row) {
    let tr = document.createElement("tr");
    tr.className = "mm-msg-row";

    function numInput(cls, val, min, max, step) {
      let inp = document.createElement("input");
      inp.type = "number";
      inp.className = "mm-input mm-input-num " + cls;
      inp.min = min != null ? min : "0";
      if (max != null) inp.max = max;
      if (step != null) inp.step = step;
      inp.value = val != null ? val : "0";
      return inp;
    }

    let tdMinEdges = document.createElement("td");
    tdMinEdges.appendChild(numInput("mm-input-min-edges", row ? row.minEdges : 1, "1"));
    let tdMaxEdges = document.createElement("td");
    tdMaxEdges.appendChild(numInput("mm-input-max-edges", row ? row.maxEdges : 999, "1"));

    let tdMsg = document.createElement("td");
    let msgInput = document.createElement("input");
    msgInput.type = "text";
    msgInput.className = "mm-input mm-input-msg";
    msgInput.value = row ? row.msg || "" : "";
    tdMsg.appendChild(msgInput);

    let tdMin = document.createElement("td");
    tdMin.appendChild(numInput("mm-input-min", row ? row.minTime : 0, "0"));
    let tdMax = document.createElement("td");
    tdMax.appendChild(numInput("mm-input-max", row ? row.maxTime : 0, "0"));
    let tdBMin = document.createElement("td");
    tdBMin.appendChild(numInput("mm-input-beat-min", row ? row.minBeat : 0, "0", "10", "0.1"));
    let tdBMax = document.createElement("td");
    tdBMax.appendChild(numInput("mm-input-beat-max", row ? row.maxBeat : 0, "0", "10", "0.1"));

    let tdWeight = document.createElement("td");
    tdWeight.className = "mm-col-weight";
    let wInput = document.createElement("input");
    wInput.type = "number";
    wInput.className = "mm-input mm-input-num mm-input-weight";
    wInput.min = "0";
    wInput.max = "10";
    wInput.step = "0.1";
    wInput.value = row && row.weight != null ? row.weight : 1.0;
    wInput.addEventListener("input", function () {
      let tbody = wInput.closest("tbody");
      if (tbody) updateWeightPercents(tbody);
    });
    let wPct = document.createElement("span");
    wPct.className = "mm-weight-pct";
    wPct.textContent = "-%";
    tdWeight.appendChild(wInput);
    tdWeight.appendChild(wPct);

    let tdTrans = document.createElement("td");
    tdTrans.className = "cm-col-transition";

    let tdDel = document.createElement("td");
    tdDel.className = "mm-col-del";
    let btnDel = document.createElement("input");
    btnDel.type = "button";
    btnDel.value = "x";
    btnDel.className = "cm-chain-del-btn";
    btnDel.addEventListener("click", function () {
      if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
      tr.remove();
      let tbody = document.querySelector("#cmEdgeEntryBody" + tabName.charAt(0).toUpperCase() + tabName.slice(1));
      if (tbody) updateWeightPercents(tbody);
      chainHTML._updateEdgeTabBadge(tabName);
    });
    tdDel.appendChild(btnDel);

    tr.appendChild(tdMinEdges);
    tr.appendChild(tdMaxEdges);
    tr.appendChild(tdMsg);
    tr.appendChild(tdMin);
    tr.appendChild(tdMax);
    tr.appendChild(tdBMin);
    tr.appendChild(tdBMax);
    tr.appendChild(tdWeight);
    tr.appendChild(tdTrans);
    tr.appendChild(tdDel);

    tr._transitions = row && row.transitions ? row.transitions : chainHTML._edgeEntryDefaultTransitions(tabName);
    chainHTML._renderEdgeTransCell(tabName, tr);
    return tr;
  },

  _renderEdgeTransCell: function (tabName, tr) {
    let td = tr.querySelector(".cm-col-transition");
    if (!td) return;
    td.innerHTML = "";
    let summary = document.createElement("div");
    summary.className = "cm-trans-summary";
    summary.textContent = chainHTML._transitionSummary(tr._transitions);
    td.appendChild(summary);
    let btns = document.createElement("div");
    btns.className = "cm-trans-cell-btns";
    let btnEdit = document.createElement("input");
    btnEdit.type = "button";
    btnEdit.value = "Edit";
    btnEdit.addEventListener(
      "click",
      (function (t, row) {
        return function () {
          chainHTML._openTransitionModal(t, row);
        };
      })(tabName, tr),
    );
    let btnDel = document.createElement("input");
    btnDel.type = "button";
    btnDel.value = "Del";
    btnDel.addEventListener(
      "click",
      (function (t, row) {
        return function () {
          if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
          row._transitions = chainHTML._edgeEntryDefaultTransitions(t);
          chainHTML._renderEdgeTransCell(t, row);
        };
      })(tabName, tr),
    );
    btns.appendChild(btnEdit);
    btns.appendChild(btnDel);
    td.appendChild(btns);
  },

  _renderEdgeEntryTab: function (tabName) {
    let capFirst = tabName.charAt(0).toUpperCase() + tabName.slice(1);
    let el = document.getElementById("cmScriptTab" + capFirst);
    if (!el) return;
    let rows = (chainHTML._tempScript && chainHTML._tempScript[tabName]) || [];
    let bodyId = "cmEdgeEntryBody" + capFirst;
    let minHelp = tabName === "deny" ? "denyMin" : "min";
    let maxHelp = tabName === "deny" ? "denyMax" : "max";
    el.innerHTML = `
<table class="mm-table cm-chain-msg-table">
  <thead>
    <tr>
      <th class="mm-col-num" data-help="minEdges">Min Edges</th>
      <th class="mm-col-num" data-help="maxEdges">Max Edges</th>
      <th class="mm-col-msg" data-help="msg">Message</th>
      <th class="mm-col-num" data-help="${minHelp}">Min (s)</th>
      <th class="mm-col-num" data-help="${maxHelp}">Max (s)</th>
      <th class="mm-col-num" data-help="beatMin">Beat Min</th>
      <th class="mm-col-num" data-help="beatMax">Beat Max</th>
      <th class="mm-col-weight" data-help="weight">Weight</th>
      <th class="cm-col-transition" data-help="transition">Transitions</th>
      <th class="mm-col-del"></th>
    </tr>
  </thead>
  <tbody id="${bodyId}"></tbody>
</table>
<div id="cmEdgeEntryEmpty${capFirst}" class="mm-empty-state"${rows.length > 0 ? ' style="display:none"' : ""}>No entries yet.</div>
<div class="mm-editor-footer">
  <input type="button" id="cmEdgeEntryAdd${capFirst}" value="Add entry">
</div>`;
    addEditorHelpButtons(el);
    let tbody = document.getElementById(bodyId);
    rows.forEach(function (row) {
      tbody.appendChild(chainHTML._buildEdgeEntryRow(tabName, row));
    });
    if (rows.length > 0) updateWeightPercents(tbody);
    document.getElementById("cmEdgeEntryAdd" + capFirst).addEventListener("click", function () {
      if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
      tbody.appendChild(chainHTML._buildEdgeEntryRow(tabName, null));
      document.getElementById("cmEdgeEntryEmpty" + capFirst).style.display = "none";
      updateWeightPercents(tbody);
      chainHTML._updateEdgeTabBadge(tabName);
    });
  },

  _renderEdgeBreaksTab: function () {
    let el = document.getElementById("cmScriptTabBreaks");
    if (!el) return;
    let rows = (chainHTML._tempScript && chainHTML._tempScript.breaks) || [];
    el.innerHTML = `
<table class="mm-table cm-chain-msg-table">
  <thead>
    <tr>
      <th class="mm-col-num" data-help="minEdges">Min Edges</th>
      <th class="mm-col-num" data-help="maxEdges">Max Edges</th>
      <th class="mm-col-msg" data-help="msg">Message</th>
      <th class="mm-col-num" data-help="min">Min (s)</th>
      <th class="mm-col-num" data-help="max">Max (s)</th>
      <th class="mm-col-num" data-help="beatMin">Beat Min</th>
      <th class="mm-col-num" data-help="beatMax">Beat Max</th>
      <th class="mm-col-weight" data-help="weight">Weight</th>
      <th class="cm-col-transition" data-help="transition">Transitions</th>
      <th class="mm-col-del"></th>
    </tr>
  </thead>
  <tbody id="cmEdgeBreaksBody"></tbody>
</table>
<div id="cmEdgeBreaksEmpty" class="mm-empty-state"${rows.length > 0 ? ' style="display:none"' : ""}>No breaks yet.</div>
<div class="mm-editor-footer">
  <input type="button" id="cmEdgeBreaksAdd" value="Add break">
</div>`;
    addEditorHelpButtons(el);
    let tbody = document.getElementById("cmEdgeBreaksBody");
    rows.forEach(function (row) {
      tbody.appendChild(chainHTML._buildEdgeEntryRow("breaks", row));
    });
    if (rows.length > 0) updateWeightPercents(tbody);
    document.getElementById("cmEdgeBreaksAdd").addEventListener("click", function () {
      if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
      tbody.appendChild(chainHTML._buildEdgeEntryRow("breaks", null));
      document.getElementById("cmEdgeBreaksEmpty").style.display = "none";
      updateWeightPercents(tbody);
      chainHTML._updateEdgeTabBadge("breaks");
    });
  },

  _renderEdgeCumChancesTab: function () {
    let el = document.getElementById("cmScriptTabCumchances");
    if (!el) return;
    let rows = (chainHTML._tempScript && chainHTML._tempScript.cumChances) || [];
    let exposed =
      (chainHTML._tempScript && chainHTML._tempScript.settings && chainHTML._tempScript.settings.exposed) || {};
    el.innerHTML = `
<div class="cm-settings-panel">
<div class="cm-settings-section">
  <div class="cm-settings-section-header cm-settings-section-header--toggle-only">
    ${chainHTML._exposeToggleHTML("cumChances", exposed.cumChances)}
  </div>
  ${chainHTML._exposeFieldsHTML("cumChances", exposed.cumChances)}
</div>
</div>
<table class="mm-table">
  <thead>
    <tr>
      <th class="mm-col-num" data-help="minEdges">Min Edges</th>
      <th class="mm-col-num" data-help="maxEdges">Max Edges</th>
      <th class="mm-col-num" data-help="cumChance">Cum Chance (%)</th>
      <th class="mm-col-del"></th>
    </tr>
  </thead>
  <tbody id="cmEdgeCumChancesBody"></tbody>
</table>
<div id="cmEdgeCumChancesEmpty" class="mm-empty-state"${rows.length > 0 ? ' style="display:none"' : ""}>No cum chance ranges yet.</div>
<div class="mm-validation-msg" id="cmEdgeCumChancesOverlapWarn" style="display:none;color:#cc4444;">Warning: Overlapping edge ranges detected.</div>
<div class="mm-editor-footer">
  <input type="button" id="cmEdgeCumChancesAdd" value="Add range">
</div>`;
    addEditorHelpButtons(el);
    let tbody = DOM.cmEdgeCumChancesBody;
    rows.forEach(function (row) {
      tbody.appendChild(chainHTML._buildCumChanceRow(row));
    });
    document.getElementById("cmEdgeCumChancesAdd").addEventListener("click", function () {
      if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
      tbody.appendChild(chainHTML._buildCumChanceRow(null));
      document.getElementById("cmEdgeCumChancesEmpty").style.display = "none";
      chainHTML._updateEdgeTabBadge("cumchances");
    });
    chainHTML._wireExposeBlock("cumChances");
  },

  _buildCumChanceRow: function (row) {
    let tr = document.createElement("tr");
    tr.className = "mm-msg-row";

    function numInput(cls, val, min, max) {
      let inp = document.createElement("input");
      inp.type = "number";
      inp.className = "mm-input mm-input-num " + cls;
      inp.min = min != null ? min : "0";
      if (max != null) inp.max = max;
      inp.value = val != null ? val : "0";
      inp.addEventListener("input", function () {
        chainHTML._checkCumChanceOverlap();
      });
      return inp;
    }

    let tdMin = document.createElement("td");
    tdMin.appendChild(numInput("cm-cc-min-edges", row ? row.minEdges : 1, "1"));
    let tdMax = document.createElement("td");
    tdMax.appendChild(numInput("cm-cc-max-edges", row ? row.maxEdges : 999, "1"));
    let tdChance = document.createElement("td");
    tdChance.appendChild(numInput("cm-cc-chance", row ? row.chance : 50, "0", "100"));

    let tdDel = document.createElement("td");
    tdDel.className = "mm-col-del";
    let btnDel = document.createElement("input");
    btnDel.type = "button";
    btnDel.value = "x";
    btnDel.className = "cm-chain-del-btn";
    btnDel.addEventListener("click", function () {
      if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
      tr.remove();
      chainHTML._checkCumChanceOverlap();
      chainHTML._updateEdgeTabBadge("cumchances");
    });
    tdDel.appendChild(btnDel);

    tr.appendChild(tdMin);
    tr.appendChild(tdMax);
    tr.appendChild(tdChance);
    tr.appendChild(tdDel);
    return tr;
  },

  _checkCumChanceOverlap: function () {
    let tbody = DOM.cmEdgeCumChancesBody;
    let warn = document.getElementById("cmEdgeCumChancesOverlapWarn");
    if (!tbody || !warn) return false;
    let ranges = [];
    tbody.querySelectorAll("tr.mm-msg-row").forEach(function (tr) {
      ranges.push({
        min: parseInt(tr.querySelector(".cm-cc-min-edges").value) || 0,
        max: parseInt(tr.querySelector(".cm-cc-max-edges").value) || 0,
      });
    });
    let overlap = false;
    for (let i = 0; i < ranges.length && !overlap; i++) {
      for (let j = i + 1; j < ranges.length && !overlap; j++) {
        if (ranges[i].min <= ranges[j].max && ranges[j].min <= ranges[i].max) {
          overlap = true;
        }
      }
    }
    warn.style.display = overlap ? "" : "none";
    return overlap;
  },

  _readEdgeEntries: function (tabName) {
    let capFirst = tabName.charAt(0).toUpperCase() + tabName.slice(1);
    let bodyId = tabName === "breaks" ? "cmEdgeBreaksBody" : "cmEdgeEntryBody" + capFirst;
    let tbody = document.getElementById(bodyId);
    if (!tbody) return [];
    let rows = [];
    tbody.querySelectorAll("tr.mm-msg-row").forEach(function (tr) {
      let wInput = tr.querySelector(".mm-input-weight");
      rows.push({
        minEdges: parseInt(tr.querySelector(".mm-input-min-edges").value) || 1,
        maxEdges: parseInt(tr.querySelector(".mm-input-max-edges").value) || 999,
        msg: tr.querySelector(".mm-input-msg").value || "",
        minTime: parseFloat(tr.querySelector(".mm-input-min").value) || 0,
        maxTime: parseFloat(tr.querySelector(".mm-input-max").value) || 0,
        minBeat: parseFloat(tr.querySelector(".mm-input-beat-min").value) || 0,
        maxBeat: parseFloat(tr.querySelector(".mm-input-beat-max").value) || 0,
        weight: wInput ? parseFloat(wInput.value) || 0 : 1.0,
        transitions: tr._transitions || chainHTML._edgeEntryDefaultTransitions(tabName),
      });
    });
    return rows;
  },

  _readCumChances: function () {
    let tbody = DOM.cmEdgeCumChancesBody;
    if (!tbody) return [];
    let rows = [];
    tbody.querySelectorAll("tr.mm-msg-row").forEach(function (tr) {
      rows.push({
        minEdges: parseInt(tr.querySelector(".cm-cc-min-edges").value) || 1,
        maxEdges: parseInt(tr.querySelector(".cm-cc-max-edges").value) || 999,
        chance: parseInt(tr.querySelector(".cm-cc-chance").value) || 0,
      });
    });
    return rows;
  },

  _updateEdgeTabBadge: function (tabName) {
    let btn = document.querySelector('#cmScriptTabBar .mm-tab[data-tab="' + tabName + '"]');
    if (!btn) return;
    let badge = btn.querySelector(".mm-tab-badge");
    if (!badge) return;
    let dataKey = tabName === "cumchances" ? "cumChances" : tabName;
    let script = chainHTML._tempScript;
    badge.textContent = script && Array.isArray(script[dataKey]) ? script[dataKey].length : 0;
  },

  saveEdgeScript: function () {
    if (chainHTML._checkCumChanceOverlap()) {
      NotifMessage.displayError("Cum Chances have overlapping edge ranges. Fix them before saving.");
      return;
    }
    let script = chainHTML._tempScript;
    script.breaks = chainHTML._readEdgeEntries("breaks");
    script.cumChances = chainHTML._readCumChances();
    script.cum = chainHTML._readEdgeEntries("cum");
    script.deny = chainHTML._readEdgeEntries("deny");
    let cumChancesExposed = chainHTML._readExposeBlock("cumChances");
    if (cumChancesExposed) {
      if (!script.settings) script.settings = {};
      if (!script.settings.exposed) script.settings.exposed = {};
      script.settings.exposed.cumChances = cumChancesExposed;
    }
    chainHTML._tempChain.scripts[chainHTML._editingScriptIdx] = script;
    if (chainHTML._chainDirtyTracker) chainHTML._chainDirtyTracker.mark();
    chainHTML._tempScript = null;
    chainHTML._editingScriptIdx = null;
    chainHTML._returnToChainEditor();
  },
});
