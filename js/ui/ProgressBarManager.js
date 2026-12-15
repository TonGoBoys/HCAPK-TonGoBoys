var ProgressBarManager = {
  timeoutHandle: null,
  timeoutSlideProgress: null,
  isPaused: false,

  setTimeout: function (callback, timeout) {
    ProgressBarManager.showProgressAndCallback(callback, timeout, "divJerkbarFill");
  },

  setSlideTimeout: function (callback, timeout) {
    ProgressBarManager.backgroundSlideTick(callback, timeout);
  },

  setTimeoutCumbar: function (callback, timeout) {
    ProgressBarManager.showProgressAndCallback(callback, timeout, "divCumbarFill");
  },

  backgroundSlideTick: function (callback, timeout) {
    var timeLeft = timeout;
    var referenceTime = performance.now();
    var continueSlideProgress = function () {
      // Freeze the progress circle if paused or not displaying a pic.
      if (
        ProgressBarManager.isPaused ||
        ((Visuals.isStopStep || State.passType == State.STATE_DONE) &&
          !document.getElementById("sexyNoFap").checked)
      ) {
        referenceTime = performance.now();
        ProgressBarManager.timeoutSlideProgress = setTimeout(continueSlideProgress, 25);
        return;
      }

      timeLeft -= performance.now() - referenceTime;
      referenceTime = performance.now();

      var configuredProgress = (timeout - timeLeft) / timeout;
      if (configuredProgress < 0) configuredProgress = 0;
      if (configuredProgress > 1) configuredProgress = 1;

      // When a video longer than the configured time is on its first
      // playthrough, the cycle length is the video's duration, so the
      // circle tracks the video. Otherwise the configured time governs.
      var displayProgress = configuredProgress;
      var videoDuration = ImageManager.videoContainer ? ImageManager.videoContainer.duration : 0;
      if (
        ImageManager.isVideoPlaying &&
        !ImageManager.videoHasPlayedOnce &&
        videoDuration > 0 &&
        !isNaN(videoDuration) &&
        videoDuration * 1000 > timeout
      ) {
        var videoProgress = ImageManager.videoContainer.currentTime / videoDuration;
        if (videoProgress < 0) videoProgress = 0;
        if (videoProgress > 1) videoProgress = 1;
        displayProgress = videoProgress;
      }

      Visuals.updateNextImageCircle(displayProgress * 100);

      var configuredDone = timeLeft <= 0;
      var videoDone = !ImageManager.isVideoPlaying || ImageManager.videoHasPlayedOnce;

      if (configuredDone && videoDone) {
        if (
          State.optionGameMode == State.GAMEMODE_NORMAL ||
          State.optionGameMode == State.GAMEMODE_ADVANCED
        ) {
          GameModeNormal.slideshowSteps();
        }
        callback();
      } else {
        // Hold configured progress at 100% while still waiting on the video
        // to finish its first playthrough.
        if (timeLeft < 0) timeLeft = 0;
        ProgressBarManager.timeoutSlideProgress = setTimeout(continueSlideProgress, 25);
      }
    };

    continueSlideProgress();
  },

  // Calls the specified callback after the specified timeout,
  // displaying the progress on the specified progress bar.
  showProgressAndCallback: function (callback, timeout, strIdBar) {
    var timeLeft = timeout;
    var referenceTime = performance.now();
    var continueProgress = function () {
      if (ProgressBarManager.isPaused) {
        referenceTime = performance.now();
        ProgressBarManager.timeoutHandle = setTimeout(continueProgress, 25);
        return;
      }

      timeLeft -= performance.now() - referenceTime;
      referenceTime = performance.now();
      var percent = ((timeout - timeLeft) / timeout) * 100;
      document.getElementById(strIdBar).style.setProperty("width", percent + "%");

      if (timeLeft <= 0) {
        document.getElementById("divCumbarFill").style.setProperty("width", "0%");
        callback();
      } else {
        ProgressBarManager.timeoutHandle = setTimeout(continueProgress, 25);
      }
    };

    continueProgress();
  },

  togglePause: function () {
    ProgressBarManager.isPaused = !ProgressBarManager.isPaused;
  },

  cancelProgress: function () {
    if (!ProgressBarManager.timeoutHandle) {
      return this;
    }

    clearTimeout(ProgressBarManager.timeoutHandle);

    ProgressBarManager.timeoutHandle = null;
    return this;
  },

  cancelSlideProgress: function () {
    if (!ProgressBarManager.timeoutSlideProgress) {
      return this;
    }

    clearTimeout(ProgressBarManager.timeoutSlideProgress);

    ProgressBarManager.timeoutSlideProgress = null;
    return this;
  },
};
