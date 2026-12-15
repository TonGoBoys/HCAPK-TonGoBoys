// Shared editor helpers used by both the normal-mode script editor (scriptEditor.js)
// and the chain editor (chainEditor/*).

const WEIGHT_TABS = ["first", "fap", "stop", "step", "cum", "deny"];

const EDITOR_COLUMN_HELP = {
  msg: "The text displayed to the player during this step.\r\nTo insert a line break, type a backslash r followed by a backslash n (without spaces).",
  min: "Minimum step duration in seconds.\r\nThe actual duration is chosen randomly between Min and Max each time this message is shown.",
  max: "Maximum step duration in seconds.\r\nThe actual duration is chosen randomly between Min and Max each time this message is shown.",
  beatMin:
    "Minimum stroke speed in beats per second.\r\nThe actual speed is chosen randomly between Beat Min and Beat Max each time this message is shown.\r\nSet both to 0 to disable.",
  beatMax:
    "Maximum stroke speed in beats per second.\r\nThe actual speed is chosen randomly between Beat Min and Beat Max each time this message is shown.\r\nControls the pulse rate of the visual indicator and the intensity sent to connected devices.\r\nSet both to 0 to disable.",
  weight:
    "Controls how often this message is selected relative to others in the same tab.\r\nHigher values increase the chance. Set to 0 to temporarily disable a message.\r\nAll messages default to 1.0 (equal chance). Not available on Endurance tab.",
  mood: "Restricts which sessions this message can appear in, based on the mood determined by Time Variance.\r\n\r\nLeave all unchecked to appear in any session.\r\nGentle - Time Variance 1-3\r\nAverage - Time Variance 4-8\r\nEvil - Time Variance 9+\r\n\r\nEndurance tab only:\r\nLong evil - only shown when 6 or more rounds remain in an evil session.\r\nLast round - only shown on the final round of a gentle session.",
  denyMin:
    "Minimum step duration in seconds.\r\nThe actual duration is chosen randomly between Min and Max each time this message is shown.\r\n\r\nTip: If you want this script to immediately go to another script without showing a deny screen, set both Min and Max to 0 and set the Transition to your target script with End Chain removed.",
  denyMax:
    "Maximum step duration in seconds.\r\nThe actual duration is chosen randomly between Min and Max each time this message is shown.\r\n\r\nTip: If you want this script to immediately go to another script without showing a deny screen, set both Min and Max to 0 and set the Transition to your target script with End Chain removed.",
  transition:
    "Where the game goes after this step finishes.\r\nClick Edit to set one or more targets (another tab, a specific script, or End Chain), each with a weight that controls how often it is chosen.\r\nDel resets the transition to the default for this tab.",
  order:
    "Use the ^ and v buttons to move this step up or down in the sequence.\r\nSteps play from top to bottom in order each time the sequence runs.",
  minEdges:
    "Minimum edge count for this entry to be eligible.\r\nWhen the script picks an entry, only rows whose Min/Max Edges range contains the current edge count are considered.",
  maxEdges: "Maximum edge count for this entry to be eligible.\r\nUse a large value (e.g. 999) to mean no upper bound.",
  cumChance:
    "Percent chance per edge that the player is forced to cum, applied while the current edge count falls within this row's Min/Max Edges range.\r\nRanges should not overlap; the editor warns if they do.",
};

function addEditorHelpButtons(container) {
  container.querySelectorAll("th[data-help]").forEach(function (th) {
    let helpBtn = document.createElement("input");
    helpBtn.type = "button";
    helpBtn.value = "?";
    helpBtn.className = "helpButton mm-col-help";
    let key = th.getAttribute("data-help");
    helpBtn.addEventListener("click", function () {
      new Popup(EDITOR_COLUMN_HELP[key]);
    });
    th.appendChild(helpBtn);
  });
}

function compareForSort(a, b, col, dir) {
  let va, vb;
  if (col === "msg") {
    va = (a.msg || "").toLowerCase();
    vb = (b.msg || "").toLowerCase();
  } else if (col === "min") {
    va = a.minTime || 0;
    vb = b.minTime || 0;
  } else if (col === "max") {
    va = a.maxTime || 0;
    vb = b.maxTime || 0;
  } else if (col === "beatMin") {
    va = a.minBeat || 0;
    vb = b.minBeat || 0;
  } else if (col === "beatMax") {
    va = a.maxBeat || 0;
    vb = b.maxBeat || 0;
  } else if (col === "weight") {
    va = a.weight !== undefined ? a.weight : 1;
    vb = b.weight !== undefined ? b.weight : 1;
  } else return 0;
  if (va < vb) return dir === "asc" ? -1 : 1;
  if (va > vb) return dir === "asc" ? 1 : -1;
  return 0;
}

function updateSortIndicators(container, sortCol, sortDir) {
  container.querySelectorAll("th[data-sort] .mm-sort-ind").forEach(function (ind) {
    ind.className = "mm-sort-ind";
    let col = ind.closest("th").getAttribute("data-sort");
    if (col === sortCol) {
      ind.classList.add(sortDir === "asc" ? "mm-sort-asc" : "mm-sort-desc");
    }
  });
}

// Wires the tri-state asc -> desc -> none -> asc cycle on every th[data-sort]
// inside `container`. State is read/written through the supplied callbacks so
// each editor can keep the sort state on whatever object it likes.
function wireSortHeaders(container, getState, setState, onChange) {
  container.querySelectorAll("th[data-sort]").forEach(function (th) {
    th.addEventListener("click", function (e) {
      if (e.target.closest(".helpButton")) return;
      let col = th.getAttribute("data-sort");
      let s = getState();
      if (s.col === col) {
        if (s.dir === "asc") setState({ col: col, dir: "desc" });
        else if (s.dir === "desc") setState({ col: null, dir: null });
        else setState({ col: col, dir: "asc" });
      } else {
        setState({ col: col, dir: "asc" });
      }
      onChange();
    });
  });
}

function buildMsgRow(data, options) {
  let tr = document.createElement("tr");
  tr.className = "mm-msg-row";

  let msgInput = document.createElement("input");
  msgInput.type = "text";
  msgInput.className = "mm-input mm-input-msg";
  msgInput.value = data ? data.msg : "";
  let tdMsg = document.createElement("td");
  tdMsg.appendChild(msgInput);

  let minInput = document.createElement("input");
  minInput.type = "number";
  minInput.className = "mm-input mm-input-num mm-input-min";
  minInput.min = "0";
  minInput.value = data ? data.minTime : "0";
  let tdMin = document.createElement("td");
  tdMin.appendChild(minInput);

  let maxInput = document.createElement("input");
  maxInput.type = "number";
  maxInput.className = "mm-input mm-input-num mm-input-max";
  maxInput.min = "0";
  maxInput.value = data ? data.maxTime : "0";
  let tdMax = document.createElement("td");
  tdMax.appendChild(maxInput);

  let beatMinInput = document.createElement("input");
  beatMinInput.type = "number";
  beatMinInput.className = "mm-input mm-input-num mm-input-beat-min";
  beatMinInput.min = "0";
  beatMinInput.max = "10";
  beatMinInput.step = "0.1";
  beatMinInput.value = data && data.minBeat !== undefined ? data.minBeat : "0";
  let tdBeatMin = document.createElement("td");
  tdBeatMin.appendChild(beatMinInput);

  let beatMaxInput = document.createElement("input");
  beatMaxInput.type = "number";
  beatMaxInput.className = "mm-input mm-input-num mm-input-beat-max";
  beatMaxInput.min = "0";
  beatMaxInput.max = "10";
  beatMaxInput.step = "0.1";
  beatMaxInput.value = data && data.maxBeat !== undefined ? data.maxBeat : "0";
  let tdBeatMax = document.createElement("td");
  tdBeatMax.appendChild(beatMaxInput);

  tr.appendChild(tdMsg);
  tr.appendChild(tdMin);
  tr.appendChild(tdMax);
  tr.appendChild(tdBeatMin);
  tr.appendChild(tdBeatMax);

  if (options.showWeight) {
    let weightInput = document.createElement("input");
    weightInput.type = "number";
    weightInput.className = "mm-input mm-input-num mm-input-weight";
    weightInput.min = "0";
    weightInput.max = "10";
    weightInput.step = "0.1";
    weightInput.value = data && data.weight !== undefined ? data.weight : 1.0;
    let weightPct = document.createElement("span");
    weightPct.className = "mm-weight-pct";
    weightPct.textContent = "-%";
    let tdWeight = document.createElement("td");
    tdWeight.className = "mm-col-weight";
    tdWeight.appendChild(weightInput);
    tdWeight.appendChild(weightPct);
    tr.appendChild(tdWeight);
  }

  if (options.showMood) {
    let moodDiv = document.createElement("div");
    moodDiv.className = "mm-mood-checkboxes";
    [
      ["gentle", "Gentle"],
      ["average", "Average"],
      ["evil", "Evil"],
    ].forEach(function (pair) {
      let label = document.createElement("label");
      label.className = "mm-mood-cb-label";
      let cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "mm-input-mood-cb";
      cb.value = pair[0];
      cb.checked = !!(data && data.mood && data.mood.includes(pair[0]));
      label.appendChild(cb);
      label.appendChild(document.createTextNode(" " + pair[1]));
      moodDiv.appendChild(label);
    });
    let tdMood = document.createElement("td");
    tdMood.appendChild(moodDiv);
    if (options.showEnduranceFlags) {
      let evilLongLabel = document.createElement("label");
      evilLongLabel.className = "mm-cb-label";
      let evilLongCb = document.createElement("input");
      evilLongCb.type = "checkbox";
      evilLongCb.className = "mm-input-evillong";
      evilLongCb.checked = !!(data && data.evilLong);
      evilLongLabel.appendChild(evilLongCb);
      evilLongLabel.appendChild(document.createTextNode(" Long evil"));
      let lastRoundLabel = document.createElement("label");
      lastRoundLabel.className = "mm-cb-label";
      let lastRoundCb = document.createElement("input");
      lastRoundCb.type = "checkbox";
      lastRoundCb.className = "mm-input-lastround";
      lastRoundCb.checked = !!(data && data.lastRound);
      lastRoundLabel.appendChild(lastRoundCb);
      lastRoundLabel.appendChild(document.createTextNode(" Last round"));
      let extraDiv = document.createElement("div");
      extraDiv.style.cssText =
        "display:flex;flex-direction:column;gap:2px;margin-top:4px;border-top:1px solid #2a2a3a;padding-top:3px;";
      extraDiv.appendChild(evilLongLabel);
      extraDiv.appendChild(lastRoundLabel);
      tdMood.appendChild(extraDiv);
    }
    tr.appendChild(tdMood);
  }

  if (options.showTransitions) {
    let tdTrans = document.createElement("td");
    tdTrans.className = "cm-col-transition";
    tr.appendChild(tdTrans);
  }

  let tdDel = document.createElement("td");
  tdDel.className = "mm-col-del";
  let btnDel = document.createElement("input");
  btnDel.type = "button";
  btnDel.value = "x";
  if (options.deleteBtnClass) btnDel.className = options.deleteBtnClass;
  btnDel.addEventListener("click", function () {
    options.onDelete(tr);
  });
  tdDel.appendChild(btnDel);
  tr.appendChild(tdDel);

  return tr;
}

class DirtyTracker {
  constructor(containerEl) {
    this._dirty = false;
    let self = this;
    let onMark = function () {
      self._dirty = true;
    };
    containerEl.addEventListener("input", onMark);
    containerEl.addEventListener("change", onMark);
  }
  isDirty() {
    return this._dirty;
  }
  mark() {
    this._dirty = true;
  }
  reset() {
    this._dirty = false;
  }
}

function confirmDiscardIfDirty(tracker, onDiscard) {
  if (!tracker || !tracker.isDirty()) {
    onDiscard();
    return;
  }
  let popup = new Popup("You have unsaved changes. Discard them?");
  popup.addOption("Discard", onDiscard);
  popup.addOption("Keep editing", function () {});
}

function updateWeightPercents(tbody) {
  if (!tbody) return;
  let inputs = Array.from(tbody.querySelectorAll(".mm-input-weight"));
  let pcts = Array.from(tbody.querySelectorAll(".mm-weight-pct"));
  let weights = inputs.map(function (i) {
    return parseFloat(i.value) || 0;
  });
  let total = weights.reduce(function (s, w) {
    return s + w;
  }, 0);
  pcts.forEach(function (p, i) {
    p.textContent = total === 0 ? "-%" : ((weights[i] / total) * 100).toFixed(1) + "%";
  });
}
