var ExposedSettings = (function () {
  var STORAGE_KEY = "exposedOverrides";

  function _loadAll() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function _saveAll(all) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all || {}));
  }

  function getOverridesForChain(chainName) {
    if (!chainName) return {};
    var all = _loadAll();
    return all[chainName] || {};
  }

  function _getChain() {
    if (typeof chainManager === "undefined") return null;
    var key = chainManager.enabledChain;
    if (!key) return null;
    var chain = chainManager.chainList && chainManager.chainList[key];
    if (!chain) return null;
    return { key: key, chain: chain };
  }

  function _ensureChainEntry(all, key) {
    if (!all[key]) all[key] = { scripts: {}, chain: {} };
    if (!all[key].scripts) all[key].scripts = {};
    if (!all[key].chain) all[key].chain = {};
    return all[key];
  }

  function _setChainOverride(field, value) {
    var ctx = _getChain();
    if (!ctx) return;
    var all = _loadAll();
    var entry = _ensureChainEntry(all, ctx.key);
    if (value == null || value === "") {
      delete entry.chain[field];
    } else {
      entry.chain[field] = value;
    }
    _saveAll(all);
  }

  function _setScriptOverride(scriptIdx, field, value) {
    var ctx = _getChain();
    if (!ctx) return;
    var all = _loadAll();
    var entry = _ensureChainEntry(all, ctx.key);
    var key = String(scriptIdx);
    if (!entry.scripts[key]) entry.scripts[key] = {};
    if (value == null || value === "") {
      delete entry.scripts[key][field];
    } else {
      entry.scripts[key][field] = value;
    }
    _saveAll(all);
  }

  function _setScriptCumChanceBand(scriptIdx, bandIdx, value) {
    var ctx = _getChain();
    if (!ctx) return;
    var all = _loadAll();
    var entry = _ensureChainEntry(all, ctx.key);
    var key = String(scriptIdx);
    if (!entry.scripts[key]) entry.scripts[key] = {};
    if (!entry.scripts[key].cumChances) entry.scripts[key].cumChances = {};
    entry.scripts[key].cumChances[String(bandIdx)] = value;
    _saveAll(all);
  }

  function _resetChain() {
    var ctx = _getChain();
    if (!ctx) return;
    var all = _loadAll();
    delete all[ctx.key];
    _saveAll(all);
  }

  function _scriptOv(idx) {
    var ctx = _getChain();
    if (!ctx) return {};
    var ov = getOverridesForChain(ctx.key);
    return (ov.scripts && ov.scripts[String(idx)]) || {};
  }

  function _chainOv() {
    var ctx = _getChain();
    if (!ctx) return {};
    var ov = getOverridesForChain(ctx.key);
    return ov.chain || {};
  }

  function _escape(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function _helpButton(helpText) {
    var btn = document.createElement("input");
    btn.type = "button";
    btn.className = "helpButton";
    btn.value = "?";
    btn.addEventListener("click", function () {
      new Popup(helpText || "");
    });
    return btn;
  }

  function _row(title, helpText) {
    var row = document.createElement("div");
    row.className = "exposedSettingRow";
    var titleEl = document.createElement("div");
    titleEl.className = "exposedSettingTitle";
    var span = document.createElement("span");
    span.textContent = title || "(untitled)";
    titleEl.appendChild(span);
    if (helpText) titleEl.appendChild(_helpButton(helpText));
    row.appendChild(titleEl);
    var controls = document.createElement("div");
    controls.className = "exposedSettingControls";
    row.appendChild(controls);
    return { row: row, controls: controls };
  }

  function _numberInput(value, min, step, onChange) {
    var inp = document.createElement("input");
    inp.type = "number";
    if (min != null) inp.min = String(min);
    if (step != null) inp.step = String(step);
    inp.value = String(value);
    inp.addEventListener("input", function () {
      var v = parseFloat(inp.value);
      onChange(isNaN(v) ? null : v);
    });
    return inp;
  }

  function _labeledInput(label, inp) {
    var wrap = document.createElement("label");
    var txt = document.createElement("span");
    txt.textContent = label;
    wrap.appendChild(txt);
    wrap.appendChild(inp);
    return wrap;
  }

  function _buildSamplesSection(opts) {
    var wrap = document.createElement("div");
    wrap.className = "exposedSamples";
    var label = document.createElement("div");
    label.className = "exposedSamplesLabel";
    label.textContent = "Example values (preview only - the actual run picks one new value):";
    var grid = document.createElement("div");
    grid.className = "cm-sample-grid";
    var boxes = [];
    var count = opts.sampleCount || 8;
    for (var i = 0; i < count; i++) {
      var b = document.createElement("span");
      b.className = "cm-sample-box";
      b.textContent = "-";
      grid.appendChild(b);
      boxes.push(b);
    }
    var reroll = document.createElement("input");
    reroll.type = "button";
    reroll.value = "Re-roll";
    var update = function () {
      var min = opts.getMin();
      var max = opts.getMax();
      var a = opts.getA();
      if (isNaN(min) || isNaN(max) || isNaN(a) || a <= 0) {
        for (var j = 0; j < boxes.length; j++) boxes[j].textContent = "-";
        return;
      }
      for (var k = 0; k < boxes.length; k++) {
        var x = Math.random();
        var v = min + ((a * (1 - x)) / (a + x)) * (max - min);
        boxes[k].textContent = opts.decimals === 0 ? String(Math.round(v)) : v.toFixed(1);
      }
    };
    reroll.addEventListener("click", update);
    wrap.appendChild(label);
    wrap.appendChild(grid);
    wrap.appendChild(reroll);
    return { section: wrap, update: update };
  }

  function _renderBiasedRangeControls(controls, idx, opts) {
    var minInput = _numberInput(opts.minVal, opts.numMin, opts.numStep, function (v) {
      _setScriptOverride(idx, opts.minField, v);
      samples.update();
    });
    var maxInput = _numberInput(opts.maxVal, opts.numMin, opts.numStep, function (v) {
      _setScriptOverride(idx, opts.maxField, v);
      samples.update();
    });
    controls.appendChild(_labeledInput(opts.minLabel, minInput));
    controls.appendChild(_labeledInput(opts.maxLabel, maxInput));

    var biasField = _numberInput(opts.aVal, 0.1, 0.1, function (v) {
      _setScriptOverride(idx, opts.aField, v);
      samples.update();
    });
    var biasWrap = _labeledInput("Bias a", biasField);

    var samples = _buildSamplesSection({
      getMin: function () {
        return parseFloat(minInput.value);
      },
      getMax: function () {
        return parseFloat(maxInput.value);
      },
      getA: function () {
        return parseFloat(biasField.value);
      },
      decimals: opts.decimals,
      sampleCount: 8,
    });

    var isSmooth = opts.modeVal === "smooth";
    biasWrap.style.display = isSmooth ? "" : "none";
    samples.section.style.display = isSmooth ? "" : "none";

    var smoothCb = document.createElement("input");
    smoothCb.type = "checkbox";
    smoothCb.checked = isSmooth;
    smoothCb.addEventListener("change", function () {
      _setScriptOverride(idx, opts.modeField, smoothCb.checked ? "smooth" : "uniform");
      biasWrap.style.display = smoothCb.checked ? "" : "none";
      samples.section.style.display = smoothCb.checked ? "" : "none";
      if (smoothCb.checked) samples.update();
    });
    var smoothLabel = document.createElement("label");
    var smoothTxt = document.createElement("span");
    smoothTxt.textContent = "Smooth bias";
    smoothLabel.appendChild(smoothCb);
    smoothLabel.appendChild(smoothTxt);
    controls.appendChild(smoothLabel);
    controls.appendChild(biasWrap);
    controls.appendChild(samples.section);
    if (isSmooth) samples.update();
  }

  function _renderTimingControls(controls, idx, settings, ov) {
    var minVal = ov.minTime != null ? ov.minTime : settings.minTime || 1;
    var maxVal = ov.maxTime != null ? ov.maxTime : settings.maxTime || minVal;
    var modeVal = ov.biasMode != null ? ov.biasMode : settings.biasMode || "uniform";
    var aVal = ov.biasA != null ? ov.biasA : settings.biasA || 1.0;
    _renderBiasedRangeControls(controls, idx, {
      minVal: minVal,
      maxVal: maxVal,
      modeVal: modeVal,
      aVal: aVal,
      minField: "minTime",
      maxField: "maxTime",
      modeField: "biasMode",
      aField: "biasA",
      minLabel: "Min (min)",
      maxLabel: "Max (min)",
      numMin: 1,
      numStep: 1,
      decimals: 1,
    });
  }

  function _renderRepeatsControls(controls, idx, settings, ov) {
    var minVal = ov.minRepeats != null ? ov.minRepeats : settings.minRepeats || 0;
    var maxVal = ov.maxRepeats != null ? ov.maxRepeats : settings.maxRepeats || minVal;
    var modeVal = ov.repeatBiasMode != null ? ov.repeatBiasMode : settings.repeatBiasMode || "uniform";
    var aVal = ov.repeatBiasA != null ? ov.repeatBiasA : settings.repeatBiasA || 1.0;
    _renderBiasedRangeControls(controls, idx, {
      minVal: minVal,
      maxVal: maxVal,
      modeVal: modeVal,
      aVal: aVal,
      minField: "minRepeats",
      maxField: "maxRepeats",
      modeField: "repeatBiasMode",
      aField: "repeatBiasA",
      minLabel: "Min repeats",
      maxLabel: "Max repeats",
      numMin: 0,
      numStep: 1,
      decimals: 0,
    });
  }

  function _renderCumControls(controls, idx, settings, ov) {
    var val = ov.cumChance != null ? ov.cumChance : settings.cumChance || 0;
    var display = document.createElement("span");
    display.textContent = val + "%";
    display.style.minWidth = "40px";
    var slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "100";
    slider.step = "1";
    slider.value = String(val);
    slider.addEventListener("input", function () {
      var v = parseInt(slider.value);
      display.textContent = v + "%";
      _setScriptOverride(idx, "cumChance", v);
    });
    var minus = document.createElement("input");
    minus.type = "button";
    minus.className = "buttonIncrement";
    minus.value = "-";
    minus.addEventListener("click", function () {
      var v = parseInt(slider.value) - 1;
      if (v < 0) v = 0;
      slider.value = String(v);
      display.textContent = v + "%";
      _setScriptOverride(idx, "cumChance", v);
    });
    var plus = document.createElement("input");
    plus.type = "button";
    plus.className = "buttonIncrement";
    plus.value = "+";
    plus.addEventListener("click", function () {
      var v = parseInt(slider.value) + 1;
      if (v > 100) v = 100;
      slider.value = String(v);
      display.textContent = v + "%";
      _setScriptOverride(idx, "cumChance", v);
    });
    var sliderWrap = document.createElement("span");
    sliderWrap.className = "sliderControls";
    sliderWrap.appendChild(minus);
    sliderWrap.appendChild(slider);
    sliderWrap.appendChild(plus);
    controls.appendChild(display);
    controls.appendChild(sliderWrap);
  }

  function _renderEdgeCumChancesControls(controls, idx, bands, ov) {
    var bandOv = (ov && ov.cumChances) || {};
    var grid = document.createElement("div");
    grid.className = "exposedCumBands";
    bands.forEach(function (band, bandIdx) {
      var minE = band.minEdges != null ? band.minEdges : 1;
      var maxE = band.maxEdges != null ? band.maxEdges : 999;
      var label = "Edges " + minE + (maxE >= 999 ? "+" : "-" + maxE);
      var current = bandOv[String(bandIdx)] != null ? bandOv[String(bandIdx)] : band.chance || 0;

      var row = document.createElement("div");
      row.className = "exposedCumBandRow";

      var nameEl = document.createElement("div");
      nameEl.className = "exposedCumBandLabel";
      nameEl.textContent = label;
      row.appendChild(nameEl);

      var display = document.createElement("span");
      display.textContent = current + "%";
      display.style.minWidth = "40px";

      var slider = document.createElement("input");
      slider.type = "range";
      slider.min = "0";
      slider.max = "100";
      slider.step = "1";
      slider.value = String(current);
      slider.addEventListener("input", function () {
        var v = parseInt(slider.value);
        display.textContent = v + "%";
        _setScriptCumChanceBand(idx, bandIdx, v);
      });

      var minus = document.createElement("input");
      minus.type = "button";
      minus.className = "buttonIncrement";
      minus.value = "-";
      minus.addEventListener("click", function () {
        var v = parseInt(slider.value) - 1;
        if (v < 0) v = 0;
        slider.value = String(v);
        display.textContent = v + "%";
        _setScriptCumChanceBand(idx, bandIdx, v);
      });

      var plus = document.createElement("input");
      plus.type = "button";
      plus.className = "buttonIncrement";
      plus.value = "+";
      plus.addEventListener("click", function () {
        var v = parseInt(slider.value) + 1;
        if (v > 100) v = 100;
        slider.value = String(v);
        display.textContent = v + "%";
        _setScriptCumChanceBand(idx, bandIdx, v);
      });

      var sliderWrap = document.createElement("span");
      sliderWrap.className = "sliderControls";
      sliderWrap.appendChild(minus);
      sliderWrap.appendChild(slider);
      sliderWrap.appendChild(plus);

      row.appendChild(display);
      row.appendChild(sliderWrap);
      grid.appendChild(row);
    });
    controls.appendChild(grid);
  }

  function _renderEdgeTargetControls(controls, settings, ov) {
    var minVal = ov.minTargetEdges != null ? ov.minTargetEdges : settings.minTargetEdges || 1;
    var maxVal = ov.maxTargetEdges != null ? ov.maxTargetEdges : settings.maxTargetEdges || minVal;
    controls.appendChild(
      _labeledInput(
        "Min edges",
        _numberInput(minVal, 1, 1, function (v) {
          _setChainOverride("minTargetEdges", v);
        }),
      ),
    );
    controls.appendChild(
      _labeledInput(
        "Max edges",
        _numberInput(maxVal, 1, 1, function (v) {
          _setChainOverride("maxTargetEdges", v);
        }),
      ),
    );
  }

  function _render() {
    var listEl = document.getElementById("divExposedSettingsList");
    if (!listEl) return;
    listEl.innerHTML = "";

    var ctx = _getChain();
    if (!ctx) {
      var empty = document.createElement("div");
      empty.className = "exposedEmpty";
      empty.textContent = "No chain selected.";
      listEl.appendChild(empty);
      return;
    }
    var chain = ctx.chain;
    var titleEl = document.getElementById("divExposedSettingsTitle");
    if (titleEl) titleEl.textContent = ctx.key;

    var rowCount = 0;
    var chainSettings = chain.settings || {};
    var chainExposed = (chainSettings.exposed && chainSettings.exposed.edgeTarget) || null;
    if (chain.mode === "edge" && chainExposed && chainExposed.enabled) {
      var r = _row(chainExposed.title || "Edge Target", chainExposed.help);
      _renderEdgeTargetControls(r.controls, chainSettings, _chainOv());
      listEl.appendChild(r.row);
      rowCount++;
    }

    var scripts = chain.scripts || [];
    for (var i = 0; i < scripts.length; i++) {
      var sc = scripts[i];
      if (!sc) continue;
      var s = sc.settings || {};
      var ex = s.exposed || {};
      var ov = _scriptOv(i);

      if (sc.type === "advanced_edge") {
        if (ex.cumChances && ex.cumChances.enabled) {
          var bands = sc.cumChances || [];
          if (bands.length > 0) {
            var recc = _row(ex.cumChances.title || "Cum Chances", ex.cumChances.help);
            _renderEdgeCumChancesControls(recc.controls, i, bands, ov);
            listEl.appendChild(recc.row);
            rowCount++;
          }
        }
        continue;
      }

      if (ex.timing && ex.timing.enabled) {
        var rt = _row(ex.timing.title || "Timing", ex.timing.help);
        _renderTimingControls(rt.controls, i, s, ov);
        listEl.appendChild(rt.row);
        rowCount++;
      }
      if (ex.repeats && ex.repeats.enabled) {
        var rr = _row(ex.repeats.title || "Repeats", ex.repeats.help);
        _renderRepeatsControls(rr.controls, i, s, ov);
        listEl.appendChild(rr.row);
        rowCount++;
      }
      if (ex.cum && ex.cum.enabled) {
        var rc = _row(ex.cum.title || "Cum chance", ex.cum.help);
        _renderCumControls(rc.controls, i, s, ov);
        listEl.appendChild(rc.row);
        rowCount++;
      }
    }

    if (rowCount === 0) {
      var none = document.createElement("div");
      none.className = "exposedEmpty";
      none.textContent = "No adjustable settings for this chain.";
      listEl.appendChild(none);
    }
  }

  function open() {
    var modal = document.getElementById("divExposedSettingsModal");
    if (!modal) return;
    _render();
    modal.style.display = "";
  }

  function close() {
    var modal = document.getElementById("divExposedSettingsModal");
    if (modal) modal.style.display = "none";
  }

  function init() {
    var openBtn = document.getElementById("buttonAdvExposed");
    if (openBtn) openBtn.addEventListener("click", open);
    var helpBtn = document.getElementById("buttonAdvExposedHelp");
    if (helpBtn)
      helpBtn.addEventListener("click", function () {
        new Popup(
          "Settings the chain author chose to expose for player adjustment. Pick a chain first; only that chain's adjustable settings appear here.",
        );
      });
    var doneBtn = document.getElementById("buttonExposedDone");
    if (doneBtn) doneBtn.addEventListener("click", close);
    var resetBtn = document.getElementById("buttonExposedReset");
    if (resetBtn)
      resetBtn.addEventListener("click", function () {
        _resetChain();
        _render();
      });
    var modal = document.getElementById("divExposedSettingsModal");
    if (modal)
      modal.addEventListener("click", function (e) {
        if (e.target === modal) close();
      });
  }

  return {
    init: init,
    open: open,
    close: close,
    getOverridesForChain: getOverridesForChain,
    _render: _render,
  };
})();
