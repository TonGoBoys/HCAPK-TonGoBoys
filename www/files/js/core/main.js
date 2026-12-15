var isPageLoaded = false;

// Get a random decimal number between an interval, max not included.
function getRandInInterval(min, max) {
  return Math.random() * (max - min) + min;
}

// Get a random integer number between an interval, max included.
function getRandInteger(min, max) {
  return Math.floor(getRandInInterval(min, max + 1));
}

function StringIndexOf(str, query) {
  for (var i = 0; i < str.length; i++) {
    for (var q = 0; q < query.length; q++) {
      if (str[i + q] !== query[q]) {
        break;
      }

      if (q === query.length - 1) {
        return i;
      }
    }
  }
  return -1;
}

function getMessageCopy(msg) {
  var msgCopy = {};
  msgCopy.msg = msg.msg;
  msgCopy.minTime = msg.minTime;
  msgCopy.maxTime = msg.maxTime;

  if (msg.beatRate) {
    msgCopy.beatRate = msg.beatRate;
  }

  return msgCopy;
}

function onReady() {
  DOM.divVersion.textContent = `v${AppConstants.VERSION}`;

  // Set default blacklist tags for first-time users.
  document.getElementById("textfieldTagsBlacklist").value = "gore feces urine scat watersports young loli shota";
  document.getElementById("textfieldHydrusTagsBlacklist").value = "gore feces urine scat watersports young loli shota";

  MenuEventHandlers.setup();

  Settings.load();

  // Trigger UI update for controls whose display depends on loaded values.
  MenuEventHandlers._onGameModeRadioClick();
  MenuEventHandlers._onUsePicturesRadioClick();
  MenuHandlersSettings._onCumPercentChange();
  MenuHandlersSettings._onEdgeDurationChange();
  MenuHandlersSettings._onTimeVarianceChange();
  MenuHandlersSettings._onStepSpeedGoChange();
  MenuHandlersSettings._onStepSpeedStopChange();
  MenuHandlersSettings._onTickVolumeChange();
  MenuHandlersSettings._onDefaultVideoVolumeChange();
  MenuHandlersButtplug._onVibratePowerChange();
  MenuHandlersButtplug._onOscillatePowerChange();
  MenuHandlersButtplug._onRotatePowerChange();
  MenuHandlersButtplug._onMoveSpeedMinChange();
  MenuHandlersButtplug._onMoveLengthChange();
  MenuHandlersButtplug._onConstrictChange();
  MenuHandlersSettings._onBackgroundColorChange();
  MenuHandlersSettings._onAdvMaxDurationUncappedChange();

  if (typeof ExposedSettings !== "undefined") ExposedSettings.init();

  isPageLoaded = true;

  DOM.divLoading.style.setProperty("display", "none");
  DOM.mainwrapper.style.removeProperty("display");
}

// Start the initialization once the page is ready.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", onReady);
} else {
  onReady();
}

// ---- Android back button ----
// Called by the native app on every back press. Steps out of the current screen
// instead of closing the app. Returns true if a screen was closed, false if the
// main menu is already showing (the native side then sends the app to the background).
window.hcHandleBack = function () {
  function visible(id) {
    var el = document.getElementById(id);
    return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  }
  function click(id) {
    var el = document.getElementById(id);
    if (el) el.click();
    return true;
  }
  // Innermost first.
  var steps = [
    ["cmTransCancelBtn", "cmTransCancelBtn"],
    ["cmViewScriptEditor", "cmBtnCancelScript"],
    ["cmViewEditor", "cmBtnCancel"],
    ["cpViewEditor", "cpBtnCancel"],
    ["mmViewEditor", "mmBtnCancel"],
    ["cmViewList", "cmBtnBack"],
    ["cpViewList", "cpBtnBack"],
    ["mmViewList", "mmBtnBack"],
    ["bigImageViewer", "buttonBigImageExit"],
    ["imageBrowser", "buttonExitGrid"],
    ["gamewrapper", "buttonSlideshowBackToMenu"],
    ["listsWrapper", "buttonExitListEditor"],
    ["advancedOptionsWrapper", "buttonExitAdvancedOptions"],
  ];
  try {
    for (var i = 0; i < steps.length; i++) {
      if (visible(steps[i][0])) return click(steps[i][1]);
    }
  } catch (e) {
    console.error("Back handler failed", e);
  }
  return false;
};
