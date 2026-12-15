Object.assign(chainHTML, {
  _renderScriptEditorSettingsSequence: function () {
    let s = chainHTML._tempScript.settings;
    let isSmooth = s.repeatBiasMode === "smooth";
    let exposed = s.exposed || {};
    let repeatsBody = `
  <div class="cm-settings-group">
    <div class="cm-settings-label">Min repeats</div>
    <div class="cm-settings-controls">
      <input type="number" id="cmSeqMinRepeats" class="mm-input mm-input-num" min="0" value="${s.minRepeats}">
    </div>
  </div>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Max repeats</div>
    <div class="cm-settings-controls">
      <input type="number" id="cmSeqMaxRepeats" class="mm-input mm-input-num" min="0" value="${s.maxRepeats}">
    </div>
  </div>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Smooth bias</div>
    <div class="cm-settings-controls">
      <label class="mm-cb-label">
        <input type="checkbox" id="cmSeqSmoothBias"${isSmooth ? " checked" : ""}>
        Bias repeat count toward fewer repeats
      </label>
    </div>
  </div>
  <div id="cmSeqBiasSection"${isSmooth ? "" : ' style="display:none"'}>
    <div class="cm-settings-group">
      <div class="cm-settings-label">Bias parameter (a)</div>
      <div class="cm-settings-controls">
        <input type="number" id="cmSeqBiasA" class="mm-input mm-input-num" min="0.1" max="10" step="0.1" value="${s.repeatBiasA}">
      </div>
    </div>
    <div class="cm-settings-group">
      <div class="cm-settings-label"></div>
      <div><div class="cm-formula-text">count = min + [a*(1-x)/(a+x)] * (max-min), x ~ Uniform[0,1]</div></div>
    </div>
    <div class="cm-settings-group">
      <div class="cm-settings-label">Samples</div>
      <div class="cm-settings-controls">
        <div id="cmSeqSamples" class="cm-sample-grid">
          <span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span>
        </div>
        <input type="button" id="cmSeqReroll" value="Re-roll">
      </div>
    </div>
  </div>`;
    let breakBody = `
  <div class="cm-settings-group">
    <div class="cm-settings-label">Message</div>
    <div class="cm-settings-controls">
      <input type="text" id="cmSeqBreakMsg" class="mm-input mm-input-msg" value="${s.breakMsg.replace(/"/g, "&quot;")}">
    </div>
  </div>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Min time</div>
    <div class="cm-settings-controls">
      <input type="number" id="cmSeqBreakMinTime" class="mm-input mm-input-num" min="0" value="${s.breakMinTime}">
      <span class="cm-settings-unit">sec</span>
    </div>
  </div>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Max time</div>
    <div class="cm-settings-controls">
      <input type="number" id="cmSeqBreakMaxTime" class="mm-input mm-input-num" min="0" value="${s.breakMaxTime}">
      <span class="cm-settings-unit">sec</span>
    </div>
  </div>`;
    let cumBody = `
  <div class="cm-settings-group">
    <div class="cm-settings-label">Chance to cum</div>
    <div>
      <div id="cmSetCumChanceVal">${s.cumChance}%</div>
      <span class="sliderControls">
        <input type="button" id="cmSetCumChanceMinus" class="buttonIncrement" value="-">
        <input type="range" id="cmSetCumChance" min="0" max="100" step="1" value="${s.cumChance}">
        <input type="button" id="cmSetCumChancePlus" class="buttonIncrement" value="+">
      </span>
    </div>
  </div>`;
    let avgBody = `
  <div class="cm-settings-group">
    <div class="cm-settings-label">Estimated time</div>
    <div class="cm-settings-controls">
      <span id="cmSeqAvgTime" class="cm-avg-time">-</span>
    </div>
  </div>`;
    DOM.cmScriptTabSettings.innerHTML = `
<div class="cm-settings-panel">
${chainHTML._settingsSectionHTML({ title: "Repeats", helpId: "cmSeqRepeatsHelp", exposeKey: "repeats", exposed: exposed.repeats, bodyHTML: repeatsBody })}
${chainHTML._settingsSectionHTML({ title: "Repeat Break", helpId: "cmSeqBreakHelp", bodyHTML: breakBody })}
${chainHTML._settingsSectionHTML({ title: "Cum", helpId: "cmSeqCumHelp", exposeKey: "cum", exposed: exposed.cum, bodyHTML: cumBody })}
${chainHTML._settingsSectionHTML({ title: "Average Time of Completion", bodyHTML: avgBody })}
</div>`;
    document.getElementById("cmSeqRepeatsHelp").addEventListener("click", () => {
      new Popup(
        "How many additional times the sequence loops after the first pass.\r\nMin and Max set the range; the count is chosen randomly each session.\r\nSet both to 0 to play the sequence once with no repeats.\r\nSmooth bias shifts the count toward fewer repeats when enabled.",
      );
    });
    document.getElementById("cmSeqBreakHelp").addEventListener("click", () => {
      new Popup(
        "A pause shown between each repeat of the sequence.\r\nMessage is the text displayed during the break. Leave blank for no text.\r\nMin time and Max time control how long the break lasts in seconds.",
      );
    });
    document.getElementById("cmSeqCumHelp").addEventListener("click", () => {
      new Popup("Sets the chance that the player is allowed to cum when this sequence ends.");
    });
    document.getElementById("cmSeqSmoothBias").addEventListener("change", function () {
      document.getElementById("cmSeqBiasSection").style.display = this.checked ? "" : "none";
      chainHTML._updateRepeatSamples();
    });
    let onRepeatSampleChange = function () {
      chainHTML._updateRepeatSamples();
    };
    DOM.cmSeqBiasA.addEventListener("input", onRepeatSampleChange);
    DOM.cmSeqMinRepeats.addEventListener("input", onRepeatSampleChange);
    DOM.cmSeqMaxRepeats.addEventListener("input", onRepeatSampleChange);
    document.getElementById("cmSeqReroll").addEventListener("click", onRepeatSampleChange);
    let cumSlider = DOM.cmSetCumChance;
    let cumVal = DOM.cmSetCumChanceVal;
    cumSlider.addEventListener("input", function () {
      cumVal.textContent = this.value + "%";
    });
    DOM.cmSetCumChanceMinus.addEventListener("click", function () {
      if (parseInt(cumSlider.value) > 0) {
        cumSlider.value = parseInt(cumSlider.value) - 1;
        cumVal.textContent = cumSlider.value + "%";
      }
    });
    DOM.cmSetCumChancePlus.addEventListener("click", function () {
      if (parseInt(cumSlider.value) < 100) {
        cumSlider.value = parseInt(cumSlider.value) + 1;
        cumVal.textContent = cumSlider.value + "%";
      }
    });
    if (isSmooth) chainHTML._updateRepeatSamples();
    chainHTML._updateAvgTime();
    chainHTML._wireExposeBlock("repeats");
    chainHTML._wireExposeBlock("cum");
  },

  _updateRepeatSamples: function () {
    let biasSection = document.getElementById("cmSeqBiasSection");
    if (!biasSection || biasSection.style.display === "none") return;
    let min = parseFloat(DOM.cmSeqMinRepeats.value) || 0;
    let max = parseFloat(DOM.cmSeqMaxRepeats.value) || 0;
    let a = parseFloat(DOM.cmSeqBiasA.value) || 1;
    document.querySelectorAll("#cmSeqSamples .cm-sample-box").forEach(function (box) {
      let x = Math.random();
      box.textContent = Math.round(min + ((a * (1 - x)) / (a + x)) * (max - min));
    });
  },

  _updateAvgTime: function () {
    let el = document.getElementById("cmSeqAvgTime");
    if (!el) return;
    let tbody = document.getElementById("cmMsgBodysequence");
    if (!tbody) {
      el.textContent = "-";
      return;
    }
    let rows = tbody.querySelectorAll("tr.mm-msg-row");
    if (rows.length === 0) {
      el.textContent = "-";
      return;
    }
    let total = 0;
    rows.forEach(function (tr) {
      let min = parseFloat(tr.querySelector(".mm-input-min").value) || 0;
      let max = parseFloat(tr.querySelector(".mm-input-max").value) || 0;
      total += (min + max) / 2;
    });
    let totalSec = Math.round(total);
    let mins = Math.floor(totalSec / 60);
    let secs = totalSec % 60;
    el.textContent = mins > 0 ? "~" + mins + " min " + secs + " sec" : "~" + secs + " sec";
  },

  _renderSequenceTab: function () {
    let el = document.getElementById("cmScriptTabSequence");
    let rows = (chainHTML._tempScript && chainHTML._tempScript.sequence) || [];
    el.innerHTML = `
<table class="mm-table cm-chain-msg-table">
  <thead>
    <tr>
      <th class="mm-col-msg" data-help="msg">Message</th>
      <th class="mm-col-num" data-help="min">Min (s)</th>
      <th class="mm-col-num" data-help="max">Max (s)</th>
      <th class="mm-col-num" data-help="beatMin">Beat Min</th>
      <th class="mm-col-num" data-help="beatMax">Beat Max</th>
      <th class="cm-col-reorder" data-help="order">Order</th>
      <th class="cm-col-transition" data-help="transition">Transitions</th>
      <th class="mm-col-del"></th>
    </tr>
  </thead>
  <tbody id="cmMsgBodysequence"></tbody>
</table>
<div id="cmMsgEmptysequence" class="mm-empty-state"${rows.length > 0 ? ' style="display:none"' : ""}>No steps yet.</div>
<div class="mm-editor-footer">
  <input type="button" id="cmMsgAddsequence" value="Add step">
</div>`;
    addEditorHelpButtons(el);
    let tbody = document.getElementById("cmMsgBodysequence");
    rows.forEach(function (row, idx) {
      tbody.appendChild(chainHTML._buildSequenceRow(row, idx, rows.length));
    });
    document.getElementById("cmMsgAddsequence").addEventListener("click", function () {
      chainHTML._addSequenceRow();
    });
    chainHTML._updateAvgTime();
    chainHTML._updateTabBadge("sequence");
  },

  _buildSequenceRow: function (row, idx, total) {
    let tr = document.createElement("tr");
    tr.className = "mm-msg-row";

    let tdMsg = document.createElement("td");
    let inputMsg = document.createElement("input");
    inputMsg.type = "text";
    inputMsg.className = "mm-input mm-input-msg";
    inputMsg.value = row ? row.msg : "";
    tdMsg.appendChild(inputMsg);

    let tdMin = document.createElement("td");
    let inputMin = document.createElement("input");
    inputMin.type = "number";
    inputMin.className = "mm-input mm-input-num mm-input-min";
    inputMin.min = "0";
    inputMin.value = row ? row.minTime : "0";
    inputMin.addEventListener("input", function () {
      chainHTML._updateAvgTime();
    });
    tdMin.appendChild(inputMin);

    let tdMax = document.createElement("td");
    let inputMax = document.createElement("input");
    inputMax.type = "number";
    inputMax.className = "mm-input mm-input-num mm-input-max";
    inputMax.min = "0";
    inputMax.value = row ? row.maxTime : "0";
    inputMax.addEventListener("input", function () {
      chainHTML._updateAvgTime();
    });
    tdMax.appendChild(inputMax);

    let tdBeatMin = document.createElement("td");
    let inputBeatMin = document.createElement("input");
    inputBeatMin.type = "number";
    inputBeatMin.className = "mm-input mm-input-num mm-input-beat-min";
    inputBeatMin.min = "0";
    inputBeatMin.max = "10";
    inputBeatMin.step = "0.1";
    inputBeatMin.value = row ? row.minBeat : "0";
    tdBeatMin.appendChild(inputBeatMin);

    let tdBeatMax = document.createElement("td");
    let inputBeatMax = document.createElement("input");
    inputBeatMax.type = "number";
    inputBeatMax.className = "mm-input mm-input-num mm-input-beat-max";
    inputBeatMax.min = "0";
    inputBeatMax.max = "10";
    inputBeatMax.step = "0.1";
    inputBeatMax.value = row ? row.maxBeat : "0";
    tdBeatMax.appendChild(inputBeatMax);

    let tdReorder = document.createElement("td");
    tdReorder.className = "cm-col-reorder";
    let btnUp = document.createElement("input");
    btnUp.type = "button";
    btnUp.value = "^";
    btnUp.className = "cm-reorder-btn";
    btnUp.disabled = idx === 0;
    btnUp.addEventListener(
      "click",
      (function (i) {
        return function () {
          chainHTML._reorderSequenceRow(i, -1);
        };
      })(idx),
    );
    let btnDown = document.createElement("input");
    btnDown.type = "button";
    btnDown.value = "v";
    btnDown.className = "cm-reorder-btn";
    btnDown.disabled = idx === total - 1;
    btnDown.addEventListener(
      "click",
      (function (i) {
        return function () {
          chainHTML._reorderSequenceRow(i, 1);
        };
      })(idx),
    );
    tdReorder.appendChild(btnUp);
    tdReorder.appendChild(btnDown);

    let tdTrans = document.createElement("td");
    tdTrans.className = "cm-col-transition";

    let tdDel = document.createElement("td");
    tdDel.className = "mm-col-del";
    let btnDel = document.createElement("input");
    btnDel.type = "button";
    btnDel.value = "x";
    btnDel.className = "cm-chain-del-btn";
    btnDel.addEventListener(
      "click",
      (function (row) {
        return function () {
          chainHTML._deleteSequenceRow(row);
        };
      })(tr),
    );
    tdDel.appendChild(btnDel);

    tr.appendChild(tdMsg);
    tr.appendChild(tdMin);
    tr.appendChild(tdMax);
    tr.appendChild(tdBeatMin);
    tr.appendChild(tdBeatMax);
    tr.appendChild(tdReorder);
    tr.appendChild(tdTrans);
    tr.appendChild(tdDel);
    tr._transitions = row && row.transitions ? row.transitions : chainHTML._defaultTransitions("sequence");
    chainHTML._renderTransCell("sequence", tr);
    return tr;
  },

  _reorderSequenceRow: function (idx, direction) {
    let rows = chainHTML._readMsgTab("sequence");
    let newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= rows.length) return;
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
    let temp = rows[idx];
    rows[idx] = rows[newIdx];
    rows[newIdx] = temp;
    chainHTML._tempScript.sequence = rows;
    chainHTML._renderSequenceTab();
  },

  _deleteSequenceRow: function (trEl) {
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
    trEl.remove();
    let rows = chainHTML._readMsgTab("sequence");
    chainHTML._tempScript.sequence = rows;
    chainHTML._renderSequenceTab();
  },

  _addSequenceRow: function () {
    if (chainHTML._scriptDirtyTracker) chainHTML._scriptDirtyTracker.mark();
    let rows = chainHTML._readMsgTab("sequence");
    rows.push({ msg: "", minTime: 0, maxTime: 0, minBeat: 0, maxBeat: 0 });
    chainHTML._tempScript.sequence = rows;
    chainHTML._renderSequenceTab();
  },
});
