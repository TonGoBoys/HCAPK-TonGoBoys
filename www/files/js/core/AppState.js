var State = {
  STATE_DONE: "done",
  STATE_GO: "go",
  STATE_FIRST: "first",
  STATE_FINISH: "finish",
  STATE_CANCEL: "cancel",
  STATE_STOP: "stop",

  GAMEMODE_NORMAL: "gameModeNormal",
  GAMEMODE_ADVANCED: "gameModeAdvanced",
  GAMEMODE_SLIDESHOW: "gameModeSlideshow",

  // Game options — set once at game start, read throughout session
  optionGameMode: "",
  optionPermaSlideshow: false,
  optionFastQuality: false,

  // Per-step runtime state
  passType: "",
  viewingPrevImage: false,
  justBlacklisted: false,
  muted: false,
  notPuasedWhenBlacklisted: false,
  tempURL: null,

  // Image browser state
  imageBrowserListName: null,
  bIsBookmarkView: false,
  expandedBrowser: false,
  newBrowserList: false,

  // passType drives structural UI (which bars/controls are visible).
  // isStopStep drives color and the controls/progressText hide for the loop
  // states (FIRST/GO/STOP). Terminal states (DONE, FINISH, CANCEL) keep their
  // structural choices and color is selected via isStopStep too — callers
  // bypassing updateMainDisplay must pin the value themselves.
  updatePassType(passType, isStopStep) {
    Visuals.reset();
    this.passType = passType;
    Visuals.isStopStep = isStopStep;

    switch (passType) {
      case State.STATE_DONE:
        Visuals.progress(false);
        break;
      case State.STATE_FINISH:
        Visuals.divGameControls(true).showCumbar(true);
        break;
      case State.STATE_CANCEL:
        // Cancel mirrors a stop step: jerkbar visible (so it can fill), label
        // hidden, controls hidden unless sexyNoFap.
        Visuals.progressText(false);
        if (document.getElementById("sexyNoFap").checked) {
          Visuals.divGameControls(true);
        }
        break;
      case State.STATE_GO:
      case State.STATE_FIRST:
      case State.STATE_STOP:
        // Controls/progressText decided below by isStopStep.
        break;
      default:
        debugConsole.error("Error: invalid passType");
        return;
    }

    if (
      passType === State.STATE_GO ||
      passType === State.STATE_FIRST ||
      passType === State.STATE_STOP
    ) {
      if (isStopStep) {
        Visuals.progressText(false);
        if (document.getElementById("sexyNoFap").checked) {
          Visuals.divGameControls(true);
        }
      } else {
        Visuals.divGameControls(true);
      }
    }

    var colorKey = passType === State.STATE_DONE ? "done" : isStopStep ? "stop" : "go";

    Visuals.changeBackground(Visuals.backgroundColor[colorKey]);
    Visuals.changeProgressBarColor(Visuals.progressColor[colorKey]);
    Visuals.changeTextColor(Visuals.textColor[colorKey]);
    Visuals.changeSegmentColor(Visuals.progressColor[colorKey]);
  },
};
