Object.assign(chainHTML, {
  _renderScriptEditorSettings: function () {
    let s = chainHTML._tempScript.settings;
    let isSmooth = s.biasMode === "smooth";
    let isRandom = s.stopBehavior === "random";
    let exposed = s.exposed || {};
    let timingBody = `
  <div class="cm-settings-group">
    <div class="cm-settings-label">Min time</div>
    <div class="cm-settings-controls">
      <input type="number" id="cmSetMinTime" class="mm-input mm-input-num" min="1" value="${s.minTime}">
      <span class="cm-settings-unit">min</span>
    </div>
  </div>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Max time</div>
    <div class="cm-settings-controls">
      <input type="number" id="cmSetMaxTime" class="mm-input mm-input-num" min="1" value="${s.maxTime}">
      <span class="cm-settings-unit">min</span>
    </div>
  </div>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Smooth bias</div>
    <div class="cm-settings-controls">
      <label class="mm-cb-label">
        <input type="checkbox" id="cmSetSmoothBias"${isSmooth ? " checked" : ""}>
        Bias random sampling toward shorter times
      </label>
    </div>
  </div>
  <div id="cmSetBiasSection"${isSmooth ? "" : ' style="display:none"'}>
    <div class="cm-settings-group">
      <div class="cm-settings-label">Bias parameter (a)</div>
      <div class="cm-settings-controls">
        <input type="number" id="cmSetBiasA" class="mm-input mm-input-num" min="0.1" max="10" step="0.1" value="${s.biasA}">
      </div>
    </div>
    <div class="cm-settings-group">
      <div class="cm-settings-label"></div>
      <div><div class="cm-formula-text">time = min + [a*(1-x)/(a+x)] * (max-min), x ~ Uniform[0,1]</div></div>
    </div>
    <div class="cm-settings-group">
      <div class="cm-settings-label">Samples</div>
      <div class="cm-settings-controls">
        <div id="cmSetSamples" class="cm-sample-grid">
          <span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span><span class="cm-sample-box">-</span>
        </div>
        <input type="button" id="cmSetReroll" value="Re-roll">
      </div>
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
    let stopBody = `
  <div class="cm-settings-group">
    <div class="cm-settings-label">Stop behavior</div>
    <div class="cm-settings-controls">
      <label class="mm-cb-label">
        <input type="radio" name="cmSetStopBehavior" id="cmSetStopAlternating" value="alternating"${!isRandom ? " checked" : ""}>
        Alternating
      </label>
      <label class="mm-cb-label">
        <input type="radio" name="cmSetStopBehavior" id="cmSetStopRandom" value="random"${isRandom ? " checked" : ""}>
        Random
      </label>
    </div>
  </div>
  <div id="cmSetStopChanceSection"${isRandom ? "" : ' style="display:none"'}>
    <div class="cm-settings-group">
      <div class="cm-settings-label">% chance Fap step -> Stop</div>
      <div class="cm-settings-controls">
        <input type="number" id="cmSetStopChance" class="mm-input mm-input-num" min="0" max="100" value="${s.stopChance}">
        <span class="cm-settings-unit">%</span>
      </div>
    </div>
    <div class="cm-settings-group">
      <div class="cm-settings-label"></div>
      <div><span id="cmSetStopHelper" class="cm-helper-text"></span></div>
    </div>
  </div>`;
    DOM.cmScriptTabSettings.innerHTML = `
<div class="cm-settings-panel">
${chainHTML._settingsSectionHTML({ title: "Timing", helpId: "cmSetTimingHelp", exposeKey: "timing", exposed: exposed.timing, bodyHTML: timingBody })}
${chainHTML._settingsSectionHTML({ title: "Cum", helpId: "cmSetCumHelp", exposeKey: "cum", exposed: exposed.cum, bodyHTML: cumBody })}
${chainHTML._settingsSectionHTML({ title: "Stop Step Behavior", helpId: "cmSetStopHelp", bodyHTML: stopBody })}
</div>`;
    document.getElementById("cmSetTimingHelp").addEventListener("click", () => {
      new Popup(
        "Controls how long this script runs each time it is played.\r\nMin time and Max time set the duration range in minutes; the actual length is chosen randomly within that range.\r\nSmooth bias shifts the random selection toward shorter durations when enabled.",
      );
    });
    document.getElementById("cmSetCumHelp").addEventListener("click", () => {
      new Popup("Sets the chance that the player is allowed to cum when this script ends naturally.");
    });
    document.getElementById("cmSetStopHelp").addEventListener("click", () => {
      new Popup(
        "Controls when stop steps appear during this script.\r\nAlternating: a stop step follows each fap step in a strict pattern.\r\nRandom: stop steps are inserted randomly. Set the % chance of transitioning from a fap step to a stop step.",
      );
    });
    document.getElementById("cmSetSmoothBias").addEventListener("change", function () {
      document.getElementById("cmSetBiasSection").style.display = this.checked ? "" : "none";
      chainHTML._updateSamples();
    });
    let onSampleChange = function () {
      chainHTML._updateSamples();
    };
    DOM.cmSetBiasA.addEventListener("input", onSampleChange);
    DOM.cmSetMinTime.addEventListener("input", onSampleChange);
    DOM.cmSetMaxTime.addEventListener("input", onSampleChange);
    document.getElementById("cmSetReroll").addEventListener("click", onSampleChange);
    document.getElementById("cmSetStopAlternating").addEventListener("change", function () {
      document.getElementById("cmSetStopChanceSection").style.display = "none";
    });
    document.getElementById("cmSetStopRandom").addEventListener("change", function () {
      document.getElementById("cmSetStopChanceSection").style.display = "";
      chainHTML._updateStopHelper();
    });
    DOM.cmSetStopChance.addEventListener("input", function () {
      chainHTML._updateStopHelper();
    });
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
    if (isSmooth) chainHTML._updateSamples();
    if (isRandom) chainHTML._updateStopHelper();
    chainHTML._wireExposeBlock("timing");
    chainHTML._wireExposeBlock("cum");
  },

  _renderScriptEditorSettingsSingle: function () {
    let s = chainHTML._tempScript.settings;
    let exposed = s.exposed || {};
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
    DOM.cmScriptTabSettings.innerHTML = `
<div class="cm-settings-panel">
${chainHTML._settingsSectionHTML({ title: "Cum", helpId: "cmSetCumHelp", exposeKey: "cum", exposed: exposed.cum, bodyHTML: cumBody })}
</div>`;
    document.getElementById("cmSetCumHelp").addEventListener("click", () => {
      new Popup(
        "Sets the chance that the player is allowed to cum when this script ends.\r\nSet to 0 to always deny, which is typical for soft-transition scripts that return to their caller.",
      );
    });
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
    chainHTML._wireExposeBlock("cum");
  },

  _updateSamples: function () {
    let biasSection = document.getElementById("cmSetBiasSection");
    if (!biasSection || biasSection.style.display === "none") return;
    let min = parseFloat(DOM.cmSetMinTime.value) || 0;
    let max = parseFloat(DOM.cmSetMaxTime.value) || 0;
    let a = parseFloat(DOM.cmSetBiasA.value) || 1;
    document.querySelectorAll("#cmSetSamples .cm-sample-box").forEach(function (box) {
      let x = Math.random();
      box.textContent = (min + ((a * (1 - x)) / (a + x)) * (max - min)).toFixed(1);
    });
  },

  _updateStopHelper: function () {
    let input = DOM.cmSetStopChance;
    let helper = document.getElementById("cmSetStopHelper");
    if (!input || !helper) return;
    let p = parseFloat(input.value);
    helper.textContent = "Average Fap steps before a Stop: " + (p > 0 ? (100 / p).toFixed(1) : "inf");
  },
});
