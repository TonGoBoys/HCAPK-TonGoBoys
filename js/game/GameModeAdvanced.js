var GameModeAdvanced = (function () {
  var _chain = null;
  var _chainKey = null;
  var _currentScript = null;
  var _quickTestTimeScale = 1.0;
  var _maxDuration = 0;
  var _chainStart = 0;
  var _scriptStart = 0;
  var _scriptDuration = null;
  var _seqIndex = 0;
  var _seqRepeatsRemaining = 0;
  var _softStack = [];
  var _currentOverrides = {};
  var _playerScriptOverrides = {};
  var _playerChainOverrides = {};
  var _timeTracker = null;

  // Edge chain state
  var _isEdgeChain = false;
  var _edgeScript = null;
  var _edgeCount = 0;
  var _targetEdges = 0;
  var _edgeBreakActive = false;
  var _interruptedReturnFn = null;

  // ─── Public ────────────────────────────────────────────────────────────────

  function startGame() {
    _quickTestTimeScale = 1.0;
    var advUncapped = document.getElementById("cbAdvMaxDurationUncapped").checked;
    _maxDuration = advUncapped ? 0 : parseInt(document.getElementById("rangeAdvMaxDuration").value) * 60;

    if (debugConsole.quickTestMode) {
      _quickTestTimeScale = 10;
      _maxDuration = 30;
    }
    _softStack = [];
    _currentOverrides = {};
    _playerScriptOverrides = {};
    _playerChainOverrides = {};

    var controlStroke = document.getElementById("optionStrokeControl").value;
    if (controlStroke) {
      FlashManager.setEnabled(true);
      FlashManager.setSound(document.getElementById("cbStrokeControlTick").checked);
      var flashMode = parseInt(controlStroke);
      if (!isNaN(flashMode)) FlashManager.setMode(flashMode);
    } else {
      FlashManager.setEnabled(false);
    }

    var key = chainManager.enabledChain || "Default";
    _chain = chainManager.chainList[key];
    _chainKey = key;

    if (!_chain || !_chain.scripts || _chain.scripts.length === 0) {
      _chain = chainManager.chainList["Default"];
      _chainKey = "Default";
    }

    if (!_chain || !_chain.scripts || _chain.scripts.length === 0) {
      _endChain("No scripts found in chain.");
      return;
    }

    var playerOv = typeof ExposedSettings !== "undefined" ? ExposedSettings.getOverridesForChain(_chainKey) : {};
    _playerScriptOverrides = playerOv.scripts || {};
    _playerChainOverrides = playerOv.chain || {};

    var startScript = _chain.scripts.find(function (s) {
      return s.startScript && s.type !== "advanced_edge";
    });
    if (!startScript)
      startScript = _chain.scripts.find(function (s) {
        return s.type !== "advanced_edge";
      });
    if (!startScript) startScript = _chain.scripts[0];

    _chainStart = Date.now();

    var edgeCountEl = document.getElementById("divEdgeCount");
    if (edgeCountEl) edgeCountEl.style.display = "none";

    // Edge chain setup
    _isEdgeChain = _chain.mode === "edge";
    _edgeScript = null;
    _edgeCount = 0;
    _edgeBreakActive = false;
    _interruptedReturnFn = null;
    if (_isEdgeChain) {
      _edgeScript =
        _chain.scripts.find(function (s) {
          return s.type === "advanced_edge";
        }) || null;
      var cs = _chain.settings || {};
      var co = _playerChainOverrides;
      var eMin = co.minTargetEdges != null ? co.minTargetEdges : cs.minTargetEdges || 1;
      var eMax = co.maxTargetEdges != null ? co.maxTargetEdges : cs.maxTargetEdges || eMin;
      var eBias = cs.targetBiasMode || "uniform";
      var eBiasA = cs.targetBiasA || 1.0;
      if (eBias === "smooth") {
        var ex = Math.random();
        _targetEdges = Math.round(eMin + ((eBiasA * (1 - ex)) / (eBiasA + ex)) * (eMax - eMin));
      } else {
        _targetEdges = Math.round(eMin + Math.random() * (eMax - eMin));
      }
      _targetEdges = Math.max(1, _targetEdges);
      _updateEdgeCountDisplay();
    }

    _startScript(startScript, _playerOverridesFor(startScript));

    _timeTracker = new TimeTracker();
  }

  function cleanup() {
    if (_timeTracker) {
      _timeTracker.disable();
      _timeTracker = null;
    }
  }

  function _playerOverridesFor(script) {
    if (!script || !_chain) return {};
    var idx = _chain.scripts.indexOf(script);
    if (idx < 0) return {};
    return _playerScriptOverrides[String(idx)] || {};
  }

  function _mergeOverrides(playerOv, transitionOv) {
    var out = {};
    if (playerOv) {
      for (var k in playerOv) out[k] = playerOv[k];
    }
    if (transitionOv) {
      for (var j in transitionOv) out[j] = transitionOv[j];
    }
    return out;
  }

  // ─── Script lifecycle ──────────────────────────────────────────────────────

  function _startScript(script, overrides) {
    if (!script || script.type === "advanced_edge") return;
    _currentScript = script;
    _currentOverrides = overrides || {};

    if (script.type === "advanced_random") {
      var s = script.settings || {};
      var ov = _currentOverrides;
      var min = ov.minTime != null ? ov.minTime : s.minTime || 0;
      var max = ov.maxTime != null ? ov.maxTime : s.maxTime || min;
      var mode = ov.biasMode != null ? ov.biasMode : s.biasMode || "uniform";
      var a = ov.biasA != null ? ov.biasA : s.biasA || 1.0;

      if (mode === "smooth") {
        var x = Math.random();
        var y = (a * (1 - x)) / (a + x);
        _scriptDuration = (min + y * (max - min)) * 60 * _quickTestTimeScale * 1000;
      } else {
        _scriptDuration = (min + Math.random() * (max - min)) * 60 * _quickTestTimeScale * 1000;
      }

      _scriptStart = Date.now();
      _runFirst();
    } else if (script.type === "advanced_single") {
      _scriptDuration = null;
      _runSingleStep();
    } else {
      _seqIndex = 0;
      _seqRepeatsRemaining = _calcRepeats(script, _currentOverrides);
      _scriptDuration = null;
      _runSequenceStep();
    }
  }

  // ─── Random script steps ───────────────────────────────────────────────────

  function _runSingleStep() {
    var script = _currentScript;
    if (_isMaxDurationExceeded()) {
      _runCumOrDeny(script);
      return;
    }
    var pool = script.step;
    if (!pool || pool.length === 0) {
      _runCumOrDeny(script);
      return;
    }
    var msg = weightedRandom(pool);
    GameController.updateMainDisplay(State.STATE_GO, msg);
    ProgressBarManager.setTimeout(function () {
      ImageManager.stopVideoIfLooped();
      _runCumOrDeny(script);
    }, _randomTime(msg));
  }

  function _runFirst() {
    var pool = _currentScript.first;
    if (!pool || pool.length === 0) {
      _runFap();
      return;
    }

    var msg = weightedRandom(pool);
    GameController.updateMainDisplay(State.STATE_FIRST, msg);
    ProgressBarManager.setTimeout(_runStop, _randomTime(msg));
  }

  function _runFap() {
    var script = _currentScript;

    if (_isMaxDurationExceeded() || _isScriptDurationExceeded()) {
      _runCumOrDeny(script);
      return;
    }

    var pool = script.fap;
    if (!pool || pool.length === 0) {
      _runCumOrDeny(script);
      return;
    }

    var msg = weightedRandom(pool);
    GameController.updateMainDisplay(State.STATE_GO, msg);

    ProgressBarManager.setTimeout(function () {
      ImageManager.stopVideoIfLooped();
      var entry = _rollTransitionEntry(msg);
      _handleTransition(entry, "fap");
    }, _randomTime(msg));
  }

  function _runStop() {
    var script = _currentScript;

    if (_isMaxDurationExceeded() || _isScriptDurationExceeded()) {
      _runCumOrDeny(script);
      return;
    }

    var pool = script.stop;
    if (!pool || pool.length === 0) {
      _runFap();
      return;
    }

    var msg = weightedRandom(pool);
    GameController.updateMainDisplay(State.STATE_STOP, msg);

    ProgressBarManager.setTimeout(function () {
      ImageManager.stopVideoIfLooped();
      var entry = _rollTransitionEntry(msg);
      _handleTransition(entry, "stop");
    }, _randomTime(msg));
  }

  // Returns true if a "script:" jump was found and dispatched. Returns false if
  // the target was not a script jump OR the named script was not found — the
  // caller must then handle its own fallback.
  // returnFn: pushed onto _softStack to resume after the called script ends.
  //   Pass null to skip the soft-stack push (edge variant).
  // extraStackFields: optional fields merged into the soft-stack frame
  //   (used by _runSequenceStep to override seqIndex with seqIndex+1).
  function _handleScriptJump(entry, returnFn, extraStackFields) {
    if (!entry.target || entry.target.indexOf("script:") !== 0) return false;
    var next = _findScript(entry.target.slice(7));
    if (!next) return false;

    if (returnFn && entry.soft) {
      var frame = {
        script: _currentScript,
        scriptStart: _scriptStart,
        scriptDuration: _scriptDuration,
        seqIndex: _seqIndex,
        overrides: _currentOverrides,
        returnFn: returnFn,
      };
      if (extraStackFields) {
        for (var k in extraStackFields) frame[k] = extraStackFields[k];
      }
      _softStack.push(frame);
    }
    _startScript(next, _mergeOverrides(_playerOverridesFor(next), entry.overrides));
    return true;
  }

  function _handleTransition(entry, fromPhase) {
    if (entry.target === "end") {
      _endChain();
      return;
    }
    var returnFn = fromPhase === "fap" ? _runStop : _runFap;
    if (_handleScriptJump(entry, returnFn)) return;
    // script: target with missing script falls back to _runFap (preserves prior behavior).
    if (entry.target.indexOf("script:") === 0) {
      _runFap();
      return;
    }
    // "none"
    if (fromPhase === "stop") {
      _runFap();
    } else {
      _decideStopOrFap();
    }
  }

  function _decideStopOrFap() {
    var s = _currentScript.settings || {};
    var behavior = s.stopBehavior || "alternating";

    if (behavior === "alternating") {
      _runStop();
    } else {
      var chance = (s.stopChance || 0) / 100;
      if (Math.random() < chance) {
        _runStop();
      } else {
        _runFap();
      }
    }
  }

  // ─── Sequence script steps ─────────────────────────────────────────────────

  function _runSequenceStep() {
    var script = _currentScript;

    if (_isMaxDurationExceeded()) {
      _runCumOrDeny(script);
      return;
    }

    var seq = script.sequence || [];
    if (_seqIndex >= seq.length) {
      if (_seqRepeatsRemaining > 0) {
        _seqRepeatsRemaining--;
        _runSequenceBreak(script);
      } else {
        _runCumOrDeny(script);
      }
      return;
    }

    var msg = seq[_seqIndex];
    GameController.updateMainDisplay(State.STATE_GO, msg);

    ProgressBarManager.setTimeout(function () {
      ImageManager.stopVideoIfLooped();

      var entry = _rollTransitionEntry(msg);
      if (entry.target === "end") {
        _endChain();
        return;
      }
      if (_handleScriptJump(entry, _runSequenceStep, { seqIndex: _seqIndex + 1 })) return;

      _seqIndex++;
      _runSequenceStep();
    }, _randomTime(msg));
  }

  function _runSequenceBreak(script) {
    if (_isMaxDurationExceeded()) {
      _runCumOrDeny(script);
      return;
    }

    var s = script.settings || {};
    var minT = s.breakMinTime || 0;
    var maxT = s.breakMaxTime || 0;

    if (minT === 0 && maxT === 0) {
      _seqIndex = 0;
      _runSequenceStep();
      return;
    }

    var msg = { msg: s.breakMsg || "", minTime: minT, maxTime: maxT };
    GameController.updateMainDisplay(State.STATE_STOP, msg);

    ProgressBarManager.setTimeout(function () {
      ImageManager.stopVideoIfLooped();
      _seqIndex = 0;
      _runSequenceStep();
    }, _randomTime(msg));
  }

  // ─── Cum / Deny ────────────────────────────────────────────────────────────

  function _runCumOrDeny(script) {
    var s = script.settings || {};
    var cc = _currentOverrides.cumChance != null ? _currentOverrides.cumChance : s.cumChance || 0;
    var adjustedChance = cc / 100;

    if (Math.random() < adjustedChance) {
      var pool = script.cum;
      _runFinish(pool && pool.length > 0 ? weightedRandom(pool) : null, true);
    } else {
      var denyPool = script.deny;
      _runFinish(denyPool && denyPool.length > 0 ? weightedRandom(denyPool) : null, false);
    }
  }

  function _runFinish(msg, isCum) {
    if (isCum) {
      GameController.setCharHead("cum");
      document.getElementById("labelCumbar").textContent = "CUM!";
      GameController.updateMainDisplay(State.STATE_FINISH, msg);
    } else {
      GameController.setCharHead("deny");
      GameController.updateMainDisplay(State.STATE_CANCEL, msg);
    }

    var delay = msg ? _randomTime(msg) : 5000;
    var schedule = isCum ? ProgressBarManager.setTimeoutCumbar : ProgressBarManager.setTimeout;

    schedule(function () {
      ImageManager.stopVideoIfLooped();
      if (!msg) {
        _endChain();
        return;
      }
      var entry = _rollTransitionEntry(msg);
      if (!_handleScriptJump(entry, _endChain)) _endChain();
    }, delay);
  }

  // ─── Chain end ─────────────────────────────────────────────────────────────

  function _endChain(overrideMsg) {
    if (_softStack.length > 0) {
      var ctx = _softStack.pop();
      _currentScript = ctx.script;
      _scriptStart = ctx.scriptStart;
      _scriptDuration = ctx.scriptDuration;
      _seqIndex = ctx.seqIndex;
      _currentOverrides = ctx.overrides || {};
      ctx.returnFn();
      return;
    }
    if (_timeTracker) {
      _timeTracker.disable();
      _timeTracker = null;
    }
    FlashManager.updateFlash(0);
    GameController.setCharHead("pause");
    if (!ImageManager.isVideoPlaying) {
      ImageManager.displayNoImage();
    }
    ProgressBarManager.cancelSlideProgress();
    let endMsg = overrideMsg;
    if (!endMsg) {
      let chainKey = chainManager.enabledChain || "Default";
      let chain = chainManager.chainList[chainKey];
      endMsg =
        (chain && chain.settings && chain.settings.endMsg) || "Well done. Let's do this again when you're ready.";
    }
    document.getElementById("message").innerText = endMsg;
    State.updatePassType(State.STATE_DONE, false);
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  function _rollTransition(msg) {
    var ts = msg && msg.transitions && msg.transitions.length > 0 ? msg.transitions : [{ target: "none", weight: 1 }];
    var total = ts.reduce(function (s, t) {
      return s + t.weight;
    }, 0);
    if (total <= 0) return "none";
    var r = Math.random() * total;
    for (var i = 0; i < ts.length; i++) {
      r -= ts[i].weight;
      if (r <= 0) return ts[i].target;
    }
    return ts[ts.length - 1].target;
  }

  function _rollTransitionEntry(msg) {
    var ts = msg && msg.transitions && msg.transitions.length > 0 ? msg.transitions : [{ target: "none", weight: 1 }];
    var total = ts.reduce(function (s, t) {
      return s + t.weight;
    }, 0);
    if (total <= 0) return { target: "none", weight: 1 };
    var r = Math.random() * total;
    for (var i = 0; i < ts.length; i++) {
      r -= ts[i].weight;
      if (r <= 0) return ts[i];
    }
    return ts[ts.length - 1];
  }

  function _calcRepeats(script, ov) {
    var s = script.settings || {};
    ov = ov || {};
    var min = ov.minRepeats != null ? ov.minRepeats : s.minRepeats || 0;
    var max = ov.maxRepeats != null ? ov.maxRepeats : s.maxRepeats || min;
    var mode = ov.repeatBiasMode != null ? ov.repeatBiasMode : s.repeatBiasMode || "uniform";
    var a = ov.repeatBiasA != null ? ov.repeatBiasA : s.repeatBiasA || 1.0;
    if (mode === "smooth") {
      var x = Math.random();
      return Math.round(min + ((a * (1 - x)) / (a + x)) * (max - min));
    }
    return Math.round(min + Math.random() * (max - min));
  }

  function _randomTime(msg) {
    if (!msg) return 5000;
    var min = msg.minTime || 0;
    var max = msg.maxTime || min;
    return ((max - min) * Math.random() + min) * 1000;
  }

  function _findScript(name) {
    if (!_chain || !_chain.scripts) return null;
    for (var i = 0; i < _chain.scripts.length; i++) {
      if (_chain.scripts[i].name === name) return _chain.scripts[i];
    }
    return null;
  }

  function _isMaxDurationExceeded() {
    return _maxDuration > 0 && (Date.now() - _chainStart) / 1000 >= _maxDuration;
  }

  function _isScriptDurationExceeded() {
    return _scriptDuration !== null && Date.now() - _scriptStart >= _scriptDuration;
  }

  // ─── Edge chain ────────────────────────────────────────────────────────────

  function onEdgePressed() {
    if (!_isEdgeChain || !_edgeScript) return;
    if (_edgeBreakActive) return;
    if (ProgressBarManager.isPaused) return;
    if (
      State.passType !== State.STATE_GO &&
      State.passType !== State.STATE_STOP &&
      State.passType !== State.STATE_FIRST
    )
      return;

    _edgeCount++;
    _updateEdgeCountDisplay();

    _interruptedReturnFn = _currentScript && _currentScript.type === "advanced_random" ? _runFap : _runSequenceStep;

    ProgressBarManager.cancelProgress();
    if (ImageManager.isVideoPlaying) {
      ImageManager.stopCurrentVideo();
    }

    if (_edgeCount >= _targetEdges) {
      _runEdgeCumOrDeny();
    } else {
      _runEdgeBreak();
    }
  }

  function _runEdgeBreak() {
    var eligible = (_edgeScript.breaks || []).filter(function (b) {
      return _edgeCount >= (b.minEdges || 0) && _edgeCount <= (b.maxEdges != null ? b.maxEdges : Infinity);
    });

    if (eligible.length === 0) {
      _resumeInterruptedGameplay();
      return;
    }

    var entry = weightedRandom(eligible);
    _edgeBreakActive = true;

    GameController.updateMainDisplay(State.STATE_STOP, entry);

    ProgressBarManager.setTimeout(function () {
      ImageManager.stopVideoIfLooped();
      _edgeBreakActive = false;
      var transEntry = _rollTransitionEntry(entry);
      _handleEdgeTransition(transEntry);
    }, _randomTime(entry));
  }

  function _runEdgeCumOrDeny() {
    _edgeBreakActive = true;

    var edgeIdx = _chain ? _chain.scripts.indexOf(_edgeScript) : -1;
    var edgeOv = (edgeIdx >= 0 && _playerScriptOverrides[String(edgeIdx)]) || {};
    var bandOv = edgeOv.cumChances || {};

    var chance = 0;
    var cumChances = _edgeScript.cumChances || [];
    for (var i = 0; i < cumChances.length; i++) {
      var cc = cumChances[i];
      if (_edgeCount >= (cc.minEdges || 0) && _edgeCount <= (cc.maxEdges != null ? cc.maxEdges : Infinity)) {
        var rawChance = bandOv[String(i)] != null ? bandOv[String(i)] : cc.chance || 0;
        chance = rawChance / 100;
        break;
      }
    }

    var allDeny = _edgeScript.deny || [];
    var denyPool = allDeny.filter(function (e) {
      return _edgeCount >= (e.minEdges || 0) && _edgeCount <= (e.maxEdges != null ? e.maxEdges : Infinity);
    });

    if (denyPool.length === 0 && allDeny.length > 0) {
      var minDist = Infinity;
      allDeny.forEach(function (e) {
        var lo = e.minEdges || 0;
        var hi = e.maxEdges != null ? e.maxEdges : Infinity;
        var dist = _edgeCount < lo ? lo - _edgeCount : _edgeCount - hi;
        if (dist < minDist) minDist = dist;
      });
      denyPool = allDeny.filter(function (e) {
        var lo = e.minEdges || 0;
        var hi = e.maxEdges != null ? e.maxEdges : Infinity;
        var dist = _edgeCount < lo ? lo - _edgeCount : _edgeCount - hi;
        return dist === minDist;
      });
    }

    if (Math.random() < chance) {
      var cumPool = (_edgeScript.cum || []).filter(function (e) {
        return _edgeCount >= (e.minEdges || 0) && _edgeCount <= (e.maxEdges != null ? e.maxEdges : Infinity);
      });
      if (cumPool.length > 0) {
        _runEdgeFinish(weightedRandom(cumPool), true);
      } else {
        _runEdgeFinish(denyPool.length > 0 ? weightedRandom(denyPool) : null, false);
      }
    } else {
      _runEdgeFinish(denyPool.length > 0 ? weightedRandom(denyPool) : null, false);
    }
  }

  function _runEdgeFinish(entry, isCum) {
    if (isCum) {
      GameController.setCharHead("cum");
      document.getElementById("labelCumbar").textContent = "CUM!";
      GameController.updateMainDisplay(State.STATE_FINISH, entry);
    } else {
      GameController.setCharHead("deny");
      GameController.updateMainDisplay(State.STATE_CANCEL, entry);
    }

    var delay = entry ? _randomTime(entry) : 5000;
    var schedule = isCum ? ProgressBarManager.setTimeoutCumbar : ProgressBarManager.setTimeout;
    var noEntryTerminator = isCum ? _endEdgeChain : _resumeInterruptedGameplay;

    schedule(function () {
      ImageManager.stopVideoIfLooped();
      _edgeBreakActive = false;
      if (!entry) {
        noEntryTerminator();
        return;
      }
      _handleEdgeTransition(_rollTransitionEntry(entry));
    }, delay);
  }

  function _handleEdgeTransition(transEntry) {
    if (transEntry.target === "end") {
      _endEdgeChain();
      return;
    }
    if (_handleScriptJump(transEntry, null)) return;
    _resumeInterruptedGameplay();
  }

  function _resumeInterruptedGameplay() {
    if (_interruptedReturnFn) {
      _interruptedReturnFn();
    } else {
      var fallback = _chain.scripts.find(function (s) {
        return s.startScript && s.type !== "advanced_edge";
      });
      if (!fallback)
        fallback = _chain.scripts.find(function (s) {
          return s.type !== "advanced_edge";
        });
      if (fallback) _startScript(fallback, _playerOverridesFor(fallback));
    }
  }

  function _endEdgeChain() {
    _softStack = [];
    _hideEdgeCountDisplay();
    var chainKey = chainManager.enabledChain || "Default";
    var chain = chainManager.chainList[chainKey];
    var baseMsg = (chain && chain.settings && chain.settings.endMsg) || "Chain complete.";
    _endChain(baseMsg + "\nEdges: " + _edgeCount);
  }

  function _updateEdgeCountDisplay() {
    var cs = _chain && _chain.settings ? _chain.settings : {};
    var show = cs.showEdgeCount !== false;
    var el = document.getElementById("divEdgeCount");
    if (!el) return;
    el.style.display = show ? "" : "none";
    var numEl = document.getElementById("spanEdgeCountNum");
    if (numEl) numEl.textContent = _edgeCount;
  }

  function _hideEdgeCountDisplay() {
    var el = document.getElementById("divEdgeCount");
    if (el) el.style.display = "none";
  }

  return { startGame: startGame, cleanup: cleanup, onEdgePressed: onEdgePressed };
})();
