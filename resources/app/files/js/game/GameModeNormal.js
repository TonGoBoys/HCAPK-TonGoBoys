// Maps game state names to the script data tab keys used to look up messages.
// Decouples internal state names (go/finish) from the editor tab names (fap/cum).
var SCRIPT_TAB = {};
SCRIPT_TAB[State.STATE_FIRST] = "first";
SCRIPT_TAB[State.STATE_GO] = "fap";
SCRIPT_TAB[State.STATE_STOP] = "stop";
SCRIPT_TAB[State.STATE_FINISH] = "cum";

function weightedRandom(arr) {
  var total = arr.reduce(function (s, m) {
    return s + (m.weight !== undefined && !isNaN(m.weight) ? m.weight : 1.0);
  }, 0);
  if (total <= 0) return arr[Math.floor(Math.random() * arr.length)];
  var r = Math.random() * total;
  for (var i = 0; i < arr.length; i++) {
    r -= arr[i].weight !== undefined && !isNaN(arr[i].weight) ? arr[i].weight : 1.0;
    if (r <= 0) return arr[i];
  }
  return arr[arr.length - 1];
}

function selectMessageForMood(arr, mood) {
  let exact = arr.filter((m) => m.mood && m.mood.length > 0 && m.mood.includes(mood));
  if (exact.length > 0) return weightedRandom(exact);
  let generic = arr.filter((m) => !m.mood || m.mood.length === 0);
  if (generic.length > 0) return weightedRandom(generic);
  return weightedRandom(arr);
}

var GameModeNormal = {
  timeTracker: null,
  mood: "none",
  maxRounds: 0,
  selectedRounds: 0,
  currentRound: 0,

  startGame: function () {
    GameController.targetDuration = parseInt(document.getElementById("rangeEdgeDuration").value);
    GameController.targetDuration = GameController.targetDuration * 60 * getRandInInterval(1.0 - 0.2, 1.0 + 0.2);

    // Set the speed modifiers from settings.
    GameController.baseMultiplier = parseFloat(document.getElementById("rangeStepSpeedGo").value);
    GameController.pauseMultiplier = parseFloat(document.getElementById("rangeStepSpeedStop").value);

    // Make the game and steps much quicker if test mode is enabled.
    if (debugConsole.quickTestMode) {
      GameController.targetDuration = 10;
      GameController.baseMultiplier = 10;
      GameController.pauseMultiplier = 10;
    }

    GameController.cumFactor = parseFloat(document.getElementById("cumPercent").value) / 100.0;
    var controlStroke = document.getElementById("optionStrokeControl").value;
    if (controlStroke) {
      FlashManager.setEnabled(true);
      FlashManager.setSound(document.getElementById("cbStrokeControlTick").checked);

      var flashMode = parseInt(controlStroke);

      if (!isNaN(flashMode)) {
        FlashManager.setMode(flashMode);
      }
    } else {
      FlashManager.setEnabled(false);
    }

    var variance = parseInt(document.getElementById("rangeTimeVariance").value);
    GameModeNormal.currentRound = 0;
    if (variance > 0) {
      if (variance <= 3) GameModeNormal.mood = "gentle";
      else if (variance <= 8) GameModeNormal.mood = "average";
      else GameModeNormal.mood = "evil";
      GameModeNormal.maxRounds = variance;
      GameModeNormal.selectedRounds = Math.floor(Math.random() * (variance + 1));
      debugConsole.log("Selected " + GameModeNormal.selectedRounds + " rounds.");
    } else {
      GameModeNormal.mood = "none";
      GameModeNormal.maxRounds = 0;
      GameModeNormal.selectedRounds = 0;
    }

    debugConsole.log("Target Duration: " + GameController.targetDuration / 60);

    GameController.startTime = new Date().getTime();
    GameModeNormal.runStepFirstFap();
    if (State.optionPermaSlideshow && State.passType !== "") {
      GameModeNormal.slideshowSteps();
    }

    // Send messages about elapsed time periodically.
    GameModeNormal.timeTracker = new TimeTracker();
  },

  endGame: function () {
    FlashManager.updateFlash(0);
    GameController.setCharHead("pause");
    if (!ImageManager.isVideoPlaying) {
      ImageManager.displayNoImage();
    }
    ProgressBarManager.cancelSlideProgress();

    let divMessage = document.getElementById("message");

    let customEndMsg = "";
    let scriptKey = scriptEditor.enabledScript;
    if (scriptKey && scriptEditor.scriptList[scriptKey] && scriptEditor.scriptList[scriptKey].settings) {
      customEndMsg = scriptEditor.scriptList[scriptKey].settings.endMsg || "";
    }
    if (customEndMsg) {
      divMessage.innerText = customEndMsg;
      State.updatePassType(State.STATE_DONE, false);
      return;
    }

    if (GameModeNormal.mood === "none") {
      divMessage.innerText = "If you haven't cum yet, game over, STOP!\r\nIf you did, good job!";
    } else {
      divMessage.innerText = "Well done, let's do this again when you feel ready :3";
      if (GameModeNormal.mood === "evil") {
        divMessage.innerText = "Good job, I'll be waiting for our next session when you're ready!";

        if (GameModeNormal.selectedRounds <= 1) {
          GameController.setCharHead("deny");
          divMessage.innerText =
            "I went pretty easy on you this time, be ready for next time, I may not feel as generous then.";
        } else if (GameModeNormal.maxRounds - GameModeNormal.selectedRounds <= 2) {
          divMessage.innerText = "You've done very well, I hope that climax was rewarding. Let's do this again later~";
        }
      }
    }

    State.updatePassType(State.STATE_DONE, false);
  },

  runStepFirstFap: function () {
    var multiplier = GameController.baseMultiplier;
    var passType = State.STATE_FIRST;
    var randomMessage = selectMessageForMood(messages[SCRIPT_TAB[passType]], GameModeNormal.mood);

    GameController.updateMainDisplay(passType, randomMessage);

    var randomTime = (randomMessage.maxTime - randomMessage.minTime) * Math.random() + randomMessage.minTime;
    randomTime /= multiplier;
    debugConsole.log("Time selected: " + randomTime);

    let fNextStep = GameModeNormal.runStepPause;

    // Next step is another fap step if stop steps are disabled.
    if (!document.getElementById("cbStopSteps").checked) {
      fNextStep = GameModeNormal.runStepFap;
    }

    let fNextStepWrapped = function () {
      ImageManager.stopVideoIfLooped();
      fNextStep();
    };

    ProgressBarManager.setTimeout(fNextStepWrapped, randomTime * 1000);
  },

  cleanup: function () {
    if (GameModeNormal.timeTracker) {
      GameModeNormal.timeTracker.disable();
      GameModeNormal.timeTracker = null;
    }
  },

  slideshowSteps: function () {
    ProgressBarManager.cancelSlideProgress();

    let nSecondsToDisplay = document.getElementById("nbPictureChangeSpeed").value;

    if (State.passType === State.STATE_FINISH) {
      nSecondsToDisplay = document.getElementById("nbPictureChangeSpeedCum").value;

      // Don't reactivate the automatic picture switch if a cum picture was set.
      if (ImageManager.imageContainerCum.src) {
        return;
      }
    }

    ProgressBarManager.setSlideTimeout(ImageManager.displayNextImage, nSecondsToDisplay * 1000);
  },

  runStepFap: function () {
    var duration = (new Date().getTime() - GameController.startTime) / 1000;
    debugConsole.log("Duration: " + duration);
    var multiplier = GameController.baseMultiplier;
    var passType = State.STATE_GO;

    if (duration > (GameController.targetDuration / 4) * 3) {
      multiplier = multiplier * 1.5;
      debugConsole.log("1.5x speed.");
    } else if (duration > GameController.targetDuration / 2) {
      multiplier = multiplier * 1.25;
      debugConsole.log("1.25x speed.");
    }

    var randomMessage = selectMessageForMood(messages[SCRIPT_TAB[passType]], GameModeNormal.mood);

    var showCumbar;
    if (GameModeNormal.maxRounds > 0) {
      // Rounds mode: only show cumbar when both time and rounds are exhausted.
      showCumbar =
        duration > GameController.targetDuration && GameModeNormal.currentRound >= GameModeNormal.selectedRounds;
      if (!showCumbar) {
        // Bait unless in gentle mood.
        showCumbar =
          GameModeNormal.mood !== "gentle" && duration > GameController.targetDuration / 2 && Math.random() < 0.1;
      }
    } else {
      // Normal mode: never show if chose not to cum.
      showCumbar = GameController.cumFactor > 0.0;
      if (showCumbar) {
        showCumbar = duration > GameController.targetDuration;
        if (!showCumbar) {
          // Chance to bait if second half of game.
          showCumbar = duration > GameController.targetDuration / 2 && Math.random() < 0.1;
        }
      }
    }

    GameController.updateMainDisplay(passType, randomMessage);

    if (showCumbar) {
      Visuals.showCumbar(true);
    }

    var nextStepCallback = GameModeNormal.runStepPause;

    // Next step is another fap step if stop steps are disabled.
    if (!document.getElementById("cbStopSteps").checked) {
      nextStepCallback = GameModeNormal.runStepFap;
    }

    if (duration > GameController.targetDuration) {
      if (GameModeNormal.maxRounds > 0 && GameModeNormal.currentRound < GameModeNormal.selectedRounds) {
        nextStepCallback = GameModeNormal.runStepNextRound;
      } else {
        nextStepCallback = GameModeNormal.runStepFinish;
      }
    }

    var randomTime = (randomMessage.maxTime - randomMessage.minTime) * Math.random() + randomMessage.minTime;
    randomTime /= multiplier;
    debugConsole.log("Time selected: " + randomTime);

    let wrappedNextStep = function () {
      ImageManager.stopVideoIfLooped();
      nextStepCallback();
    };

    ProgressBarManager.setTimeout(wrappedNextStep, randomTime * 1000);
  },

  runStepPause: function () {
    var duration = (new Date().getTime() - GameController.startTime) / 1000;
    debugConsole.log("Duration: " + duration);
    var multiplier = GameController.pauseMultiplier;
    var passType = State.STATE_STOP;

    if (duration > (GameController.targetDuration / 4) * 3) {
      multiplier = multiplier * 1.5;
      debugConsole.log("1.5x speed.");
    } else if (duration > GameController.targetDuration / 2) {
      multiplier = multiplier * 1.25;
      debugConsole.log("1.25x speed.");
    }

    var randomMessage = selectMessageForMood(messages[SCRIPT_TAB[passType]], GameModeNormal.mood);

    GameController.updateMainDisplay(passType, randomMessage);

    var randomTime = (randomMessage.maxTime - randomMessage.minTime) * Math.random() + randomMessage.minTime;
    randomTime /= multiplier;
    debugConsole.log("Time selected: " + randomTime);

    ProgressBarManager.setTimeout(GameModeNormal.runStepFap, randomTime * 1000);
  },

  runStepNextRound: function () {
    ++GameModeNormal.currentRound;

    // Reset target duration to 10 minutes for next round.
    GameController.targetDuration = 10 * 60 * getRandInInterval(1.0 - 0.5, 1.0 + 0.5);
    GameController.startTime = new Date().getTime();

    debugConsole.log("Round " + GameModeNormal.currentRound + "/" + GameModeNormal.selectedRounds);
    debugConsole.log("Next round target duration: " + GameController.targetDuration);
    var multiplier = GameController.pauseMultiplier;
    var passType = State.STATE_STOP;

    var isLongEvil = GameModeNormal.mood === "evil" && GameModeNormal.selectedRounds - GameModeNormal.currentRound >= 6;
    var isLastRound = GameModeNormal.mood === "gentle" && GameModeNormal.selectedRounds === GameModeNormal.currentRound;

    var enduranceArr = messages["endurance"];
    if (!enduranceArr || enduranceArr.length === 0) {
      var defaultScript = scriptEditor.scriptList && scriptEditor.scriptList["Default"];
      enduranceArr = defaultScript ? defaultScript.data.endurance : [];
    }
    var randomMessage;

    if (enduranceArr && enduranceArr.length > 0) {
      let pool = enduranceArr.filter(function (m) {
        let moodOk = !m.mood || m.mood.length === 0 || m.mood.includes(GameModeNormal.mood);
        let longOk = !m.evilLong || isLongEvil;
        let lastRoundOk = isLastRound ? m.lastRound === true : m.lastRound !== true;
        return moodOk && longOk && lastRoundOk;
      });
      if (pool.length === 0) pool = enduranceArr;
      randomMessage = pool[Math.floor(Math.random() * pool.length)];
    }

    GameController.updateMainDisplay(passType, randomMessage);

    var randomTime = (randomMessage.maxTime - randomMessage.minTime) * Math.random() + randomMessage.minTime;
    randomTime /= multiplier;
    debugConsole.log("Time selected: " + randomTime);

    ProgressBarManager.setTimeout(GameModeNormal.runStepFap, randomTime * 1000);
  },

  runStepFinish: function () {
    GameModeNormal.timeTracker.disable();

    document.getElementById("labelCumbar").textContent = "CUM!";

    if (GameModeNormal.mood === "none" && GameController.cumFactor === 0.0) {
      // Chose not to cum.
      GameController.setCharHead("fap2");
      FlashManager.updateFlash(0);
      ImageManager.displayNoImage();
      ProgressBarManager.cancelSlideProgress();
      State.updatePassType(State.STATE_DONE, false);
      document.getElementById("message").innerText =
        "Congratulations, you have completed your edging session!\r\nLet's play again soon <3.";

      return;
    }

    GameController.cumFactor -= Math.random();

    if (GameController.cumFactor < 0.0) {
      GameController.setCharHead("deny");
      FlashManager.updateFlash(0);
      ImageManager.displayNoImage();
      ProgressBarManager.cancelSlideProgress();
      State.updatePassType(State.STATE_CANCEL, true);

      var denyPool = messages["deny"];
      var denyMsg = denyPool && denyPool.length > 0 ? weightedRandom(denyPool) : null;
      document.getElementById("message").innerText = denyMsg ? denyMsg.msg : "";

      var denyTime;
      if (denyMsg && denyMsg.maxTime != null && denyMsg.minTime != null) {
        denyTime = (denyMsg.maxTime - denyMsg.minTime) * Math.random() + denyMsg.minTime;
        var denyMultiplier = GameController.pauseMultiplier || 1;
        denyTime /= denyMultiplier;
      } else {
        denyTime = 5;
      }
      debugConsole.log("Deny time selected: " + denyTime);

      GameModeNormal.timeTracker.disable();
      ProgressBarManager.setTimeout(GameModeNormal.endGame, denyTime * 1000);
      return;
    }

    // Cum allowed.
    GameController.setCharHead("cum");

    var passType = State.STATE_FINISH;
    var randomMessage = selectMessageForMood(messages[SCRIPT_TAB[passType]], GameModeNormal.mood);

    if (GameModeNormal.mood === "evil") {
      if (GameModeNormal.selectedRounds <= 2) {
        GameController.setCharHead("fap");
        randomMessage = getMessageCopy(randomMessage);
        randomMessage.msg = "I'm feeling very generous right now. Cum, and be thankful.";
      } else if (GameModeNormal.maxRounds - GameModeNormal.selectedRounds <= 4) {
        randomMessage = getMessageCopy(randomMessage);
        randomMessage.msg = "Cum now, you've earned it. Make a big mess!";
      }
    }

    GameController.updateMainDisplay(passType, randomMessage);

    if (document.getElementById("cbFinishStepMaxVibe").checked) {
      // Override the intensity set by the message to max it out.
      ButtplugConnection.activateAllConnected(1.0);
    }

    var randomTime = (randomMessage.maxTime - randomMessage.minTime) * Math.random() + randomMessage.minTime;
    if (GameModeNormal.mood !== "none") randomTime += 20;
    debugConsole.log("Time selected: " + randomTime);

    ProgressBarManager.setTimeoutCumbar(GameModeNormal.endGame, randomTime * 1000);
  },
};
