Object.assign(chainHTML, {
  _renderScriptEditorMsgTab: function (tabName) {
    let cap = tabName.charAt(0).toUpperCase() + tabName.slice(1);
    let el = document.getElementById("cmScriptTab" + cap);
    let rows = (chainHTML._tempScript && chainHTML._tempScript[tabName]) || [];
    let showWeight = WEIGHT_TABS.includes(tabName);
    el.innerHTML = `
<table class="mm-table cm-chain-msg-table">
  <thead>
    <tr>
      <th class="mm-col-msg" data-help="msg" data-sort="msg">Message <span class="mm-sort-ind"></span></th>
      <th class="mm-col-num" data-help="${tabName === "deny" ? "denyMin" : "min"}" data-sort="min">Min (s) <span class="mm-sort-ind"></span></th>
      <th class="mm-col-num" data-help="${tabName === "deny" ? "denyMax" : "max"}" data-sort="max">Max (s) <span class="mm-sort-ind"></span></th>
      <th class="mm-col-num" data-help="beatMin" data-sort="beatMin">Beat Min <span class="mm-sort-ind"></span></th>
      <th class="mm-col-num" data-help="beatMax" data-sort="beatMax">Beat Max <span class="mm-sort-ind"></span></th>
      ${showWeight ? '<th class="mm-col-weight" data-help="weight" data-sort="weight">Weight <span class="mm-sort-ind"></span></th>' : ""}
      <th class="cm-col-transition" data-help="transition">Transitions</th>
      <th class="mm-col-del"></th>
    </tr>
  </thead>
  <tbody id="cmMsgBody${tabName}"></tbody>
</table>
<div id="cmMsgEmpty${tabName}" class="mm-empty-state"${rows.length > 0 ? ' style="display:none"' : ""}>No messages yet.</div>
<div class="mm-editor-footer">
  <input type="button" id="cmMsgAdd${tabName}" value="Add message">
</div>`;
    addEditorHelpButtons(el);
    wireSortHeaders(
      el,
      function () {
        return { col: chainHTML._sortCol, dir: chainHTML._sortDir };
      },
      function (s) {
        chainHTML._sortCol = s.col;
        chainHTML._sortDir = s.dir;
      },
      function () {
        chainHTML._tempScript[tabName] = chainHTML._readMsgTab(tabName);
        chainHTML._renderScriptEditorMsgTab(tabName);
      },
    );
    let displayRows = rows.slice();
    if (chainHTML._sortCol) {
      displayRows.sort(function (a, b) {
        return compareForSort(a, b, chainHTML._sortCol, chainHTML._sortDir);
      });
    }
    let tbody = document.getElementById("cmMsgBody" + tabName);
    displayRows.forEach(function (row) {
      tbody.appendChild(chainHTML._buildMsgRow(tabName, row));
    });
    updateSortIndicators(el, chainHTML._sortCol, chainHTML._sortDir);
    if (showWeight) chainHTML._updateWeightPercents(tabName);
    document.getElementById("cmMsgAdd" + tabName).addEventListener("click", function () {
      chainHTML._addMsgRow(tabName);
    });
  },

  _buildMsgRow: function (tabName, row) {
    let tr = buildMsgRow(row, {
      showWeight: WEIGHT_TABS.includes(tabName),
      showMood: false,
      showTransitions: true,
      deleteBtnClass: "cm-chain-del-btn",
      onDelete: function (trEl) {
        chainHTML._deleteMsgRow(tabName, trEl);
      },
    });
    tr._transitions = row && row.transitions ? row.transitions : chainHTML._defaultTransitions(tabName);
    chainHTML._renderTransCell(tabName, tr);
    return tr;
  },

  _tabMsgCount: function (tabName) {
    let s = chainHTML._tempScript;
    if (!s) return 0;
    if (tabName === "sequence") return (s.sequence || []).length;
    return (s[tabName] || []).length;
  },

  _updateTabBadge: function (tabName) {
    let btn = document.querySelector('#cmScriptTabBar .mm-tab[data-tab="' + tabName + '"]');
    if (!btn) return;
    let badge = btn.querySelector(".mm-tab-badge");
    if (badge) badge.textContent = chainHTML._tabMsgCount(tabName);
  },

  _updateWeightPercents: function (tabName) {
    updateWeightPercents(document.getElementById("cmMsgBody" + tabName));
  },

  _addMsgRow: function (tabName) {
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
    let tbody = document.getElementById("cmMsgBody" + tabName);
    tbody.appendChild(chainHTML._buildMsgRow(tabName, null));
    let empty = document.getElementById("cmMsgEmpty" + tabName);
    if (empty) empty.style.display = "none";
    if (WEIGHT_TABS.includes(tabName)) chainHTML._updateWeightPercents(tabName);
    chainHTML._tempScript[tabName] = chainHTML._readMsgTab(tabName);
    chainHTML._updateTabBadge(tabName);
  },

  _deleteMsgRow: function (tabName, trEl) {
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
    let tbody = document.getElementById("cmMsgBody" + tabName);
    trEl.remove();
    if (tbody.children.length === 0) {
      let empty = document.getElementById("cmMsgEmpty" + tabName);
      if (empty) empty.style.display = "";
    }
    if (WEIGHT_TABS.includes(tabName)) chainHTML._updateWeightPercents(tabName);
    chainHTML._tempScript[tabName] = chainHTML._readMsgTab(tabName);
    chainHTML._updateTabBadge(tabName);
  },

  _readMsgTab: function (tabName) {
    let rows = [];
    let tbody = document.getElementById("cmMsgBody" + tabName);
    if (!tbody) return rows;
    tbody.querySelectorAll("tr.mm-msg-row").forEach(function (tr) {
      let weightInput = tr.querySelector(".mm-input-weight");
      rows.push({
        msg: tr.querySelector(".mm-input-msg").value,
        minTime: parseFloat(tr.querySelector(".mm-input-min").value) || 0,
        maxTime: parseFloat(tr.querySelector(".mm-input-max").value) || 0,
        minBeat: parseFloat(tr.querySelector(".mm-input-beat-min").value) || 0,
        maxBeat: parseFloat(tr.querySelector(".mm-input-beat-max").value) || 0,
        weight: weightInput ? parseFloat(weightInput.value) || 0 : undefined,
        transitions: tr._transitions || chainHTML._defaultTransitions(tabName),
      });
    });
    return rows;
  },
});
