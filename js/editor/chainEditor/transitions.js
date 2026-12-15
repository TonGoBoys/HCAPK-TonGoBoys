Object.assign(chainHTML, {
  _defaultTransitions: function (tabName) {
    let isCumOrDeny = tabName === "cum" || tabName === "deny";
    return isCumOrDeny
      ? [{ target: "end", label: "End Chain", weight: 1.0 }]
      : [{ target: "none", label: "No Transition", weight: 1.0 }];
  },

  _transitionSummary: function (transitions) {
    if (!transitions || transitions.length === 0) return "No Transition";
    let sorted = transitions.slice().sort(function (a, b) {
      return b.weight - a.weight;
    });
    let top = sorted
      .slice(0, 3)
      .map(function (e) {
        let lbl = e.label;
        if (e.soft) lbl += "*";
        if (e.overrides && Object.keys(e.overrides).length > 0) lbl += "+";
        return lbl;
      })
      .join(", ");
    return sorted.length > 3 ? top + ", ..." : top;
  },

  _getTargetScript: function (target) {
    if (!target || !target.startsWith("script:")) return null;
    let name = target.slice(7);
    let scripts = chainHTML._tempChain ? chainHTML._tempChain.scripts : [];
    return (
      scripts.find(function (sc) {
        return sc.name === name;
      }) || null
    );
  },

  _renderTransCell: function (tabName, tr) {
    let td = tr.querySelector(".cm-col-transition");
    if (!td) return;
    if (tabName === "first") {
      td.textContent = "-";
      return;
    }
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
          row._transitions = chainHTML._defaultTransitions(t);
          chainHTML._renderTransCell(t, row);
        };
      })(tabName, tr),
    );
    btns.appendChild(btnEdit);
    btns.appendChild(btnDel);
    td.appendChild(btns);
  },

  _openTransitionModal: function (tabName, tr) {
    chainHTML._transModalTr = tr;
    chainHTML._transModalTab = tabName;
    chainHTML._transModalEntries = JSON.parse(
      JSON.stringify(tr._transitions || chainHTML._defaultTransitions(tabName)),
    );
    let msgInput = tr.querySelector(".mm-input-msg");
    let msgText = msgInput ? msgInput.value : "";
    let title =
      "Transitions for: " + (msgText.length > 40 ? msgText.slice(0, 40) + "..." : msgText || "(empty message)");
    document.getElementById("cmTransModalTitle").textContent = title;
    chainHTML._refreshTransEntryList();
    chainHTML._refreshTransAddSelect();
    DOM.cmTransModal.style.display = "flex";
    if (chainHTML._transModalDirtyTracker) chainHTML._transModalDirtyTracker.reset();
  },

  _refreshTransEntryList: function () {
    let list = document.getElementById("cmTransEntryList");
    list.innerHTML = "";
    let entries = chainHTML._transModalEntries;
    entries.forEach(function (entry, idx) {
      let isScript = entry.target.startsWith("script:");
      let targetScript = isScript ? chainHTML._getTargetScript(entry.target) : null;
      let hasOverrides = isScript && entry.overrides && Object.keys(entry.overrides).length > 0;

      let outer = document.createElement("div");
      outer.className = "cm-trans-entry";

      let mainRow = document.createElement("div");
      mainRow.className = "cm-trans-entry-main";

      let lbl = document.createElement("span");
      lbl.className = "cm-trans-label";
      lbl.textContent = entry.label;

      let wInput = document.createElement("input");
      wInput.type = "number";
      wInput.className = "mm-input mm-input-num cm-trans-weight";
      wInput.min = "0";
      wInput.max = "10";
      wInput.step = "0.1";
      wInput.value = entry.weight;
      wInput.addEventListener("input", function () {
        chainHTML._updateTransPercents();
      });

      let pct = document.createElement("span");
      pct.className = "cm-trans-pct";

      let softWrap = document.createElement("label");
      softWrap.className = "cm-trans-soft-wrap";
      softWrap.style.visibility = isScript ? "" : "hidden";
      let softCb = document.createElement("input");
      softCb.type = "checkbox";
      softCb.className = "cm-trans-soft";
      softCb.checked = !!entry.soft;
      softCb.addEventListener("change", function () {
        chainHTML._syncTransEntryFlags();
      });
      softWrap.appendChild(softCb);
      softWrap.appendChild(document.createTextNode(" Soft"));

      let toggleBtn = document.createElement("input");
      toggleBtn.type = "button";
      toggleBtn.className = "cm-trans-override-toggle";
      if (!isScript) {
        toggleBtn.style.visibility = "hidden";
      }
      toggleBtn.value = hasOverrides ? "Override -" : "Override +";

      let btnDel = document.createElement("input");
      btnDel.type = "button";
      btnDel.value = "x";
      if (entries.length <= 1) btnDel.style.visibility = "hidden";
      btnDel.addEventListener(
        "click",
        (function (i) {
          return function () {
            if (chainHTML._transModalDirtyTracker) chainHTML._transModalDirtyTracker.mark();
            chainHTML._transModalEntries.splice(i, 1);
            chainHTML._refreshTransEntryList();
            chainHTML._refreshTransAddSelect();
          };
        })(idx),
      );

      mainRow.appendChild(lbl);
      mainRow.appendChild(wInput);
      mainRow.appendChild(pct);
      mainRow.appendChild(softWrap);
      mainRow.appendChild(toggleBtn);
      mainRow.appendChild(btnDel);
      outer.appendChild(mainRow);

      if (isScript) {
        let ovPanel = chainHTML._buildOverridePanel(entry, targetScript);
        ovPanel.style.display = hasOverrides ? "" : "none";
        outer.appendChild(ovPanel);
        toggleBtn.addEventListener("click", function () {
          let open = ovPanel.style.display !== "none";
          ovPanel.style.display = open ? "none" : "";
          toggleBtn.value = open ? "Override +" : "Override -";
        });
      }

      list.appendChild(outer);
    });
    chainHTML._updateTransPercents();
  },

  _buildOverridePanel: function (entry, targetScript) {
    let ov = entry.overrides || {};
    let ss = (targetScript && targetScript.settings) || {};
    let isRandom = !targetScript || targetScript.type === "advanced_random";
    let biasModeField = isRandom ? "biasMode" : "repeatBiasMode";
    let biasAField = isRandom ? "biasA" : "repeatBiasA";
    let defaultMode = isRandom ? ss.biasMode || "uniform" : ss.repeatBiasMode || "uniform";

    let panel = document.createElement("div");
    panel.className = "cm-trans-override-panel";

    let title = document.createElement("div");
    title.className = "cm-ov-title";
    title.textContent = "Override Settings:";
    panel.appendChild(title);

    let mmRow = document.createElement("div");
    mmRow.className = "cm-ov-row";
    if (isRandom) {
      mmRow.appendChild(chainHTML._ovLabel("Min Time (min)"));
      mmRow.appendChild(chainHTML._ovNumInput("minTime", ov.minTime, ss.minTime));
      mmRow.appendChild(chainHTML._ovLabel("Max Time (min)"));
      mmRow.appendChild(chainHTML._ovNumInput("maxTime", ov.maxTime, ss.maxTime));
    } else {
      mmRow.appendChild(chainHTML._ovLabel("Min Repeats"));
      mmRow.appendChild(chainHTML._ovNumInput("minRepeats", ov.minRepeats, ss.minRepeats, true));
      mmRow.appendChild(chainHTML._ovLabel("Max Repeats"));
      mmRow.appendChild(chainHTML._ovNumInput("maxRepeats", ov.maxRepeats, ss.maxRepeats, true));
    }
    panel.appendChild(mmRow);

    let biasRow = document.createElement("div");
    biasRow.className = "cm-ov-row";
    biasRow.appendChild(chainHTML._ovLabel("Bias Mode"));

    let modeSel = document.createElement("select");
    modeSel.className = "mm-input cm-ov-field cm-ov-bias-mode";
    modeSel.dataset.field = biasModeField;
    modeSel.dataset.defaultValue = defaultMode;
    [
      ["uniform", "Uniform"],
      ["smooth", "Smooth"],
    ].forEach(function (pair) {
      let opt = document.createElement("option");
      opt.value = pair[0];
      opt.textContent = pair[1];
      modeSel.appendChild(opt);
    });
    let ovModeVal = ov[biasModeField];
    modeSel.value = ovModeVal != null ? ovModeVal : defaultMode;
    biasRow.appendChild(modeSel);

    let biasAWrap = document.createElement("span");
    biasAWrap.className = "cm-ov-bias-a-wrap";
    biasAWrap.appendChild(chainHTML._ovLabel("Bias A"));
    let defaultA = isRandom ? ss.biasA || 1.0 : ss.repeatBiasA || 1.0;
    let biasAInput = chainHTML._ovNumInput(biasAField, ov[biasAField], defaultA);
    biasAInput.min = "0.1";
    biasAInput.max = "10";
    biasAInput.step = "0.1";
    biasAWrap.appendChild(biasAInput);

    let showBiasA = (ovModeVal != null ? ovModeVal : defaultMode) === "smooth";
    biasAWrap.style.display = showBiasA ? "" : "none";
    modeSel.addEventListener("change", function () {
      biasAWrap.style.display = modeSel.value === "smooth" ? "" : "none";
    });

    biasRow.appendChild(biasAWrap);
    panel.appendChild(biasRow);

    let cumRow = document.createElement("div");
    cumRow.className = "cm-ov-row";
    cumRow.appendChild(chainHTML._ovLabel("Cum Chance (%)"));
    let ccInput = chainHTML._ovNumInput("cumChance", ov.cumChance, ss.cumChance, true);
    ccInput.min = "0";
    ccInput.max = "100";
    ccInput.step = "1";
    let hasCumMsgs = targetScript && targetScript.cum && targetScript.cum.length > 0;
    if (!hasCumMsgs) {
      ccInput.disabled = true;
      ccInput.title = "This script has no Cum messages - add some before overriding the cum chance";
    }
    cumRow.appendChild(ccInput);
    panel.appendChild(cumRow);

    return panel;
  },

  _ovLabel: function (text) {
    let lbl = document.createElement("span");
    lbl.className = "cm-ov-label";
    lbl.textContent = text + ":";
    return lbl;
  },

  _ovNumInput: function (fieldName, currentVal, defaultVal, isInt) {
    let inp = document.createElement("input");
    inp.type = "number";
    inp.className = "mm-input mm-input-num cm-ov-field";
    inp.dataset.field = fieldName;
    if (defaultVal != null) inp.placeholder = isInt ? String(Math.round(defaultVal || 0)) : String(defaultVal);
    if (currentVal != null) inp.value = currentVal;
    return inp;
  },

  _syncTransEntryFlags: function () {
    let cbs = document.querySelectorAll("#cmTransEntryList .cm-trans-soft");
    chainHTML._transModalEntries.forEach(function (e, i) {
      if (cbs[i]) e.soft = cbs[i].checked;
    });
    chainHTML._syncTransEntryOverrides();
  },

  _syncTransEntryOverrides: function () {
    document.querySelectorAll("#cmTransEntryList .cm-trans-entry").forEach(function (div, i) {
      let entry = chainHTML._transModalEntries[i];
      if (!entry || !entry.target.startsWith("script:")) return;
      let ov = {};
      div.querySelectorAll(".cm-ov-field").forEach(function (input) {
        let field = input.dataset.field;
        if (!field || input.disabled) return;
        let val = input.value.trim();
        if (val === "") return;
        if (input.tagName === "SELECT") {
          if (val !== input.dataset.defaultValue) ov[field] = val;
        } else {
          let n = parseFloat(val);
          if (!isNaN(n)) ov[field] = n;
        }
      });
      entry.overrides = ov;
    });
  },

  _refreshTransAddSelect: function () {
    let sel = document.getElementById("cmTransAddSelect");
    sel.innerHTML = "";
    let usedTargets = new Set(
      chainHTML._transModalEntries.map(function (e) {
        return e.target;
      }),
    );
    let scripts = chainHTML._tempChain ? chainHTML._tempChain.scripts : [];
    scripts.forEach(function (s) {
      let target = "script:" + s.name;
      if (!usedTargets.has(target)) {
        let opt = document.createElement("option");
        opt.value = target;
        opt.textContent = s.name;
        sel.appendChild(opt);
      }
    });
    if (!usedTargets.has("none")) {
      let opt = document.createElement("option");
      opt.value = "none";
      let isEdgeBreak =
        chainHTML._tempScript &&
        chainHTML._tempScript.type === "advanced_edge" &&
        chainHTML._transModalTab === "breaks";
      opt.textContent = isEdgeBreak ? "Continue" : "No Transition";
      sel.appendChild(opt);
    }
    if (!usedTargets.has("end")) {
      let opt = document.createElement("option");
      opt.value = "end";
      opt.textContent = "End Chain";
      sel.appendChild(opt);
    }
  },

  _updateTransPercents: function () {
    let weights = Array.from(document.querySelectorAll("#cmTransEntryList .cm-trans-weight")).map(function (i) {
      return parseFloat(i.value) || 0;
    });
    let total = weights.reduce(function (s, w) {
      return s + w;
    }, 0);
    let pcts = document.querySelectorAll("#cmTransEntryList .cm-trans-pct");
    let warning = document.getElementById("cmTransWarning");
    let saveBtn = document.getElementById("cmTransSaveBtn");
    if (total === 0) {
      pcts.forEach(function (p) {
        p.textContent = "-";
      });
      if (warning) warning.style.display = "";
      if (saveBtn) saveBtn.disabled = true;
    } else {
      pcts.forEach(function (p, i) {
        p.textContent = ((weights[i] / total) * 100).toFixed(1) + "%";
      });
      if (warning) warning.style.display = "none";
      if (saveBtn) saveBtn.disabled = false;
    }
    chainHTML._transModalEntries.forEach(function (e, i) {
      if (weights[i] !== undefined) e.weight = weights[i];
    });
  },

  _addTransitionEntry: function () {
    let sel = document.getElementById("cmTransAddSelect");
    if (!sel || !sel.value) return;
    let target = sel.value;
    let label = sel.options[sel.selectedIndex].textContent;
    let entry = { target: target, label: label, weight: 1.0, soft: false };
    if (target.startsWith("script:")) entry.overrides = {};
    chainHTML._transModalEntries.push(entry);
    if (chainHTML._transModalDirtyTracker) chainHTML._transModalDirtyTracker.mark();
    chainHTML._refreshTransEntryList();
    chainHTML._refreshTransAddSelect();
  },

  _saveTransitionModal: function () {
    chainHTML._updateTransPercents();
    chainHTML._syncTransEntryFlags();
    chainHTML._syncTransEntryOverrides();
    let total = chainHTML._transModalEntries.reduce(function (s, e) {
      return s + e.weight;
    }, 0);
    if (total === 0) return;
    chainHTML._transModalTr._transitions = JSON.parse(JSON.stringify(chainHTML._transModalEntries));
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
    let isEdgeTab = chainHTML._tempScript && chainHTML._tempScript.type === "advanced_edge";
    if (isEdgeTab) {
      chainHTML._renderEdgeTransCell(chainHTML._transModalTab, chainHTML._transModalTr);
    } else {
      chainHTML._renderTransCell(chainHTML._transModalTab, chainHTML._transModalTr);
    }
    DOM.cmTransModal.style.display = "none";
    chainHTML._transModalTr = null;
    chainHTML._transModalTab = null;
    chainHTML._transModalEntries = null;
  },

  _cancelTransitionModal: function () {
    DOM.cmTransModal.style.display = "none";
    chainHTML._transModalTr = null;
    chainHTML._transModalTab = null;
    chainHTML._transModalEntries = null;
  },
});
