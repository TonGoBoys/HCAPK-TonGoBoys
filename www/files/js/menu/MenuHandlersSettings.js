// MenuHandlersSettings.js — display-update handlers for all settings sliders and the background colour pickers.
var MenuHandlersSettings = {
  _timeoutOnCumPercentChangeComment: null,
  _flagOnEdgeDurationChangeLastMessage: 0,

  setup: function () {
    let rangeAdvMaxDuration = new RangeControl(
      document.getElementById("rangeAdvMaxDuration"),
      document.getElementById("buttonAdvMaxDurationMinus"),
      document.getElementById("buttonAdvMaxDurationPlus"),
    );
    rangeAdvMaxDuration.addEventListener("input", MenuHandlersSettings._onAdvMaxDurationChange);

    document
      .getElementById("cbAdvMaxDurationUncapped")
      .addEventListener("change", MenuHandlersSettings._onAdvMaxDurationUncappedChange);

    let rangeEdgeDuration = new RangeControl(
      document.getElementById("rangeEdgeDuration"),
      document.getElementById("buttonEdgeDurationMinus"),
      document.getElementById("buttonEdgeDurationPlus"),
    );
    rangeEdgeDuration.addEventListener("input", MenuHandlersSettings._onEdgeDurationChange);

    let rangeCumPercent = new RangeControl(
      document.getElementById("cumPercent"),
      document.getElementById("buttonCumPercentMinus"),
      document.getElementById("buttonCumPercentPlus"),
    );
    rangeCumPercent.addEventListener("input", MenuHandlersSettings._onCumPercentChange);

    document.getElementById("selectEdgePreset").addEventListener("change", MenuHandlersSettings._onEdgePresetChange);

    let rangeTimeVariance = new RangeControl(
      document.getElementById("rangeTimeVariance"),
      document.getElementById("buttonTimeVarianceMinus"),
      document.getElementById("buttonTimeVariancePlus"),
    );
    rangeTimeVariance.addEventListener("input", MenuHandlersSettings._onTimeVarianceChange);

    let rangeStepSpeedGo = new RangeControl(
      document.getElementById("rangeStepSpeedGo"),
      document.getElementById("buttonStepSpeedGoMinus"),
      document.getElementById("buttonStepSpeedGoPlus"),
    );
    rangeStepSpeedGo.addEventListener("input", MenuHandlersSettings._onStepSpeedGoChange);

    let rangeStepSpeedStop = new RangeControl(
      document.getElementById("rangeStepSpeedStop"),
      document.getElementById("buttonStepSpeedStopMinus"),
      document.getElementById("buttonStepSpeedStopPlus"),
    );
    rangeStepSpeedStop.addEventListener("input", MenuHandlersSettings._onStepSpeedStopChange);

    let rangeTickVolume = new RangeControl(
      document.getElementById("rangeTickVolume"),
      document.getElementById("buttonTickVolumeMinus"),
      document.getElementById("buttonTickVolumePlus"),
    );
    rangeTickVolume.addEventListener("input", MenuHandlersSettings._onTickVolumeChange);

    let rangeDefaultVideoVolume = new RangeControl(
      document.getElementById("rangeDefaultVideoVolume"),
      document.getElementById("buttonDefaultVideoVolumeMinus"),
      document.getElementById("buttonDefaultVideoVolumePlus"),
    );
    rangeDefaultVideoVolume.addEventListener("input", MenuHandlersSettings._onDefaultVideoVolumeChange);

    document
      .getElementById("rangeInGameVideoVolume")
      .addEventListener("input", MenuHandlersSettings._onInGameVideoVolumeChange);

    // Manual pause/play button for videos, shown only while the in-game volume slider is shown.
    let btnVideoPause = document.getElementById("buttonVideoPause");
    let sliderInGame = document.getElementById("rangeInGameVideoVolume");
    let videoEl = document.getElementById("videoDisplayed");
    let syncVideoPauseButton = () => {
      let v = videoEl;
      btnVideoPause.style.display = sliderInGame.style.display === "none" ? "none" : "";
      btnVideoPause.value = v && v.paused ? "Play video" : "Pause video";
    };
    new MutationObserver(syncVideoPauseButton).observe(sliderInGame, { attributes: true, attributeFilter: ["style"] });
    btnVideoPause.addEventListener("click", () => {
      let v = videoEl;
      if (!v) return;
      if (v.paused) {
        ImageManager.videoManuallyPaused = false;
        v.play();
      } else {
        ImageManager.videoManuallyPaused = true;
        v.pause();
      }
      syncVideoPauseButton();
    });
    videoEl.addEventListener("pause", syncVideoPauseButton);
    videoEl.addEventListener("play", syncVideoPauseButton);
    // A newly loaded video always starts playing.
    videoEl.addEventListener("loadstart", () => {
      ImageManager.videoManuallyPaused = false;
    });

    document
      .getElementById("backgroundColorGo")
      .addEventListener("change", MenuHandlersSettings._onBackgroundColorChange);
    document
      .getElementById("backgroundColorStop")
      .addEventListener("change", MenuHandlersSettings._onBackgroundColorChange);
  },

  _onCumPercentChange: function () {
    clearTimeout(MenuHandlersSettings._timeoutOnCumPercentChangeComment);
    MenuHandlersSettings._timeoutOnCumPercentChangeComment = null;

    document.getElementById("divCumPercent").textContent = `${document.getElementById("cumPercent").value}%`;

    if (!isPageLoaded) return;

    document.getElementById("selectEdgePreset").value = "";

    if (document.getElementById("cumPercent").value == "100") {
      MenuHandlersSettings._timeoutOnCumPercentChangeComment = setTimeout(
        NotifMessage.displayCharText,
        500,
        "Looks like someone's horny...",
      );
    } else if (document.getElementById("cumPercent").value == "0") {
      MenuHandlersSettings._timeoutOnCumPercentChangeComment = setTimeout(
        NotifMessage.displayCharText,
        500,
        "Disciplined, aren't we?",
      );
    }
  },

  _onEdgeDurationChange: function () {
    var nMinutes = parseInt(document.getElementById("rangeEdgeDuration").value);
    var nHours = parseInt(nMinutes / 60);
    nMinutes = nMinutes % 60;

    if (nHours > 0) {
      document.getElementById("divEdgeDuration").textContent = `${nHours}h ${nMinutes}min`;
    } else {
      document.getElementById("divEdgeDuration").textContent = `${nMinutes}min`;
    }

    if (!isPageLoaded) return;

    document.getElementById("selectEdgePreset").value = "";

    if (nHours * 60 + nMinutes <= 10 && MenuHandlersSettings._flagOnEdgeDurationChangeLastMessage !== 1) {
      MenuHandlersSettings._flagOnEdgeDurationChangeLastMessage = 1;
      NotifMessage.displayCharText("Going for a quickie?");
    } else if (nHours * 60 + nMinutes >= 3 * 60 && MenuHandlersSettings._flagOnEdgeDurationChangeLastMessage !== 2) {
      MenuHandlersSettings._flagOnEdgeDurationChangeLastMessage = 2;
      NotifMessage.displayCharText("No way you'll last that long!");
    }
  },

  _onTimeVarianceChange: function () {
    var v = parseInt(document.getElementById("rangeTimeVariance").value);
    document.getElementById("divTimeVariance").textContent = v === 0 ? "None" : v + " extra rounds max";

    if (isPageLoaded) {
      document.getElementById("selectEdgePreset").value = "";
    }
  },

  _onAdvMaxDurationUncappedChange: function () {
    var uncapped = document.getElementById("cbAdvMaxDurationUncapped").checked;
    document.getElementById("spanAdvMaxDurationSlider").style.display = uncapped ? "none" : "";
    MenuHandlersSettings._onAdvMaxDurationChange();
  },

  _onAdvMaxDurationChange: function () {
    var uncapped = document.getElementById("cbAdvMaxDurationUncapped").checked;
    if (uncapped) {
      document.getElementById("divAdvMaxDuration").textContent = "Max: Uncapped";
    } else {
      var mins = parseInt(document.getElementById("rangeAdvMaxDuration").value);
      document.getElementById("divAdvMaxDuration").textContent = "Max: " + mins + " min";
    }
  },

  _onEdgePresetChange: function () {
    var preset = document.getElementById("selectEdgePreset").value;
    if (!preset) return;

    var presets = {
      gentle: { duration: 30, cumPercent: 100, variance: 3 },
      average: { duration: 30, cumPercent: 100, variance: 8 },
      evil: { duration: 60, cumPercent: 100, variance: 15 },
    };

    var p = presets[preset];
    document.getElementById("rangeEdgeDuration").value = p.duration;
    document.getElementById("cumPercent").value = p.cumPercent;
    document.getElementById("rangeTimeVariance").value = p.variance;

    var nHours = Math.floor(p.duration / 60);
    var nMins = p.duration % 60;
    document.getElementById("divEdgeDuration").textContent = nHours > 0 ? `${nHours}h ${nMins}min` : `${nMins}min`;
    document.getElementById("divCumPercent").textContent = `${p.cumPercent}%`;
    document.getElementById("divTimeVariance").textContent = p.variance > 0 ? `${p.variance} extra rounds max` : "None";
  },

  _onStepSpeedGoChange: function () {
    document.getElementById("spanStepSpeedGo").textContent = `x${document.getElementById("rangeStepSpeedGo").value}`;
  },

  _onStepSpeedStopChange: function () {
    document.getElementById("spanStepSpeedStop").textContent =
      `x${document.getElementById("rangeStepSpeedStop").value}`;
  },

  _onTickVolumeChange: function () {
    let val = parseInt(document.getElementById("rangeTickVolume").value);
    document.getElementById("spanTickVolume").textContent = `${val}%`;
    FlashManager.soundTick.volume = val / 100.0;
  },

  _onDefaultVideoVolumeChange: function () {
    let val = parseInt(document.getElementById("rangeDefaultVideoVolume").value);
    document.getElementById("spanDefaultVideoVolume").textContent = `${val}%`;
  },

  _onInGameVideoVolumeChange: function () {
    let val = parseInt(document.getElementById("rangeInGameVideoVolume").value);
    ImageManager.videoContainer.volume = val / 100.0;
  },

  _onBackgroundColorChange: function () {
    Visuals.backgroundColor.go =
      Visuals.backgroundColor.first =
      Visuals.backgroundColor.finish =
        parseInt(document.getElementById("backgroundColorGo").value.substr(1), 16);
    Visuals.backgroundColor.stop = Visuals.backgroundColor.cancel = parseInt(
      document.getElementById("backgroundColorStop").value.substr(1),
      16,
    );
    Visuals.updateColors();
  },
};
