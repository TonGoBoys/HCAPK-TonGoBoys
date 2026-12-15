// MenuHandlersGame.js — in-game navigation controls, keyboard shortcuts, and swipe gestures.
var MenuHandlersGame = {
  _flagFastSwipeTriggered: false,
  _countFastSwipes: 0,
  _timeoutResetConsecutiveFastSwipes: null,

  setup: function () {
    DOM.buttonSlideshowBackToMenu.addEventListener("click", GameController.backToMenu);
    DOM.buttonSlideshowPause.addEventListener("click", MenuHandlersGame._onClickPause);
    DOM.buttonSlideshowNext.addEventListener("click", MenuHandlersGame._onClickNext);
    DOM.buttonSlideshowPrev.addEventListener("click", MenuHandlersGame._onClickPrev);
    DOM.buttonSlideshowView.addEventListener("click", MenuHandlersGame._onClickView);
    DOM.buttonBlacklistPicture.addEventListener("click", MenuHandlersGame._onClickBlacklist);

    document.body.addEventListener("keyup", MenuHandlersGame._onKeyPressed);

    SwipeDetection.addEventListener(SwipeDetection.EVENT_SWIPE_RIGHT, MenuHandlersGame._onSwipe);
    SwipeDetection.addEventListener(SwipeDetection.EVENT_SWIPE_LEFT, MenuHandlersGame._onSwipe);
    SwipeDetection.addEventListener(SwipeDetection.EVENT_SWIPE_UP, MenuHandlersGame._onSwipe);
    SwipeDetection.addEventListener(SwipeDetection.EVENT_SWIPE_DOWN, MenuHandlersGame._onSwipe);
  },

  _resetConsecutiveFastSwipes: function () {
    MenuHandlersGame._countFastSwipes = 0;
    MenuHandlersGame._timeoutResetConsecutiveFastSwipes = null;
  },

  // Restart the within-step slide timer so a manually-shown picture gets
  // its full configured duration. Without this, the leftover countdown
  // (or a 0-clamped timer left over from a long video) would advance
  // the newly-shown picture almost immediately.
  _resetSlideTimer: function () {
    if (
      State.optionPermaSlideshow &&
      State.passType !== "" &&
      State.optionGameMode !== State.GAMEMODE_SLIDESHOW
    ) {
      GameModeNormal.slideshowSteps();
    }
  },

  _onClickNext: function () {
    if (
      DOM.divGameControls.style.getPropertyValue("display") === "none" ||
      DOM.buttonSlideshowNext.getAttribute("disabled")
    ) {
      return;
    }

    if (State.optionGameMode == State.GAMEMODE_SLIDESHOW) {
      GameController.getActiveMode()?.onClickNext?.();
    } else {
      MenuHandlersGame._resetSlideTimer();

      let easterEggTookOver = false;

      if (!MenuHandlersGame._flagFastSwipeTriggered) {
        ++MenuHandlersGame._countFastSwipes;
        clearTimeout(MenuHandlersGame._timeoutResetConsecutiveFastSwipes);

        if (MenuHandlersGame._countFastSwipes < AppConstants.FAST_SWIPE_THRESHOLD) {
          MenuHandlersGame._timeoutResetConsecutiveFastSwipes = setTimeout(
            MenuHandlersGame._resetConsecutiveFastSwipes,
            AppConstants.FAST_SWIPE_RESET_MS,
          );
        } else {
          MenuHandlersGame._flagFastSwipeTriggered = true;
          MenuHandlersGame._countFastSwipes = 0;

          let _activePack = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;
          let arrMsg =
            _activePack &&
            _activePack.dialog &&
            _activePack.dialog.easterEggMessages &&
            _activePack.dialog.easterEggMessages.length
              ? _activePack.dialog.easterEggMessages
              : null;

          easterEggTookOver = CharacterManager.triggerEasterEgg(arrMsg);
        }
      }

      if (!easterEggTookOver) {
        ImageManager.displayNextImage();
      }
    }
  },

  _onClickPrev: function () {
    if (
      DOM.divGameControls.style.getPropertyValue("display") === "none" ||
      DOM.buttonSlideshowPrev.getAttribute("disabled")
    ) {
      return;
    }

    if (State.optionGameMode == State.GAMEMODE_SLIDESHOW) {
      GameController.getActiveMode()?.onClickPrev?.();
    } else {
      MenuHandlersGame._resetSlideTimer();
      ImageManager.displayPrevImage();
    }
  },

  _onClickView: function () {
    ImageManager.openCurPicturePage();
  },

  _onClickBlacklist: function (bool) {
    PictureSourceManager.blacklistPicture(bool);
  },

  _onClickPause: function () {
    ProgressBarManager.togglePause();

    if (ProgressBarManager.isPaused) {
      DOM.buttonSlideshowPause.style.setProperty("background-image", "linear-gradient(#040204 0px, #3d1564 100%)");
      ButtplugConnection.pauseAll();
    } else {
      DOM.buttonSlideshowPause.style.removeProperty("background-image");
      ButtplugConnection.unpauseAll();
    }
  },

  _onKeyPressed: function (event) {
    var key = event.key.toLowerCase();

    if (key == "enter") {
      event.preventDefault();
      return;
    }

    if (State.passType !== "") {
      switch (key) {
        case "arrowright":
        case "d":
          DOM.buttonSlideshowNext.click();
          break;
        case "arrowleft":
        case "a":
          DOM.buttonSlideshowPrev.click();
          break;
        case "p":
          DOM.buttonSlideshowPause.click();
          break;
        case "m":
          State.muted = !State.muted;
          break;
        case "b":
          DOM.buttonImageAddToListGameText.click();
          break;
        case "x":
          DOM.buttonBlacklistPicture.click();
          break;
        case " ":
          event.preventDefault();
          GameController.getActiveMode()?.onEdgePressed?.();
          break;
        default:
          break;
      }
    }
  },

  _onSwipe: function (event) {
    if (State.passType === "") return;

    switch (event.type) {
      case SwipeDetection.EVENT_SWIPE_LEFT:
        DOM.buttonSlideshowNext.click();
        break;
      case SwipeDetection.EVENT_SWIPE_RIGHT:
        DOM.buttonSlideshowPrev.click();
        break;
      case SwipeDetection.EVENT_SWIPE_UP:
        DOM.buttonImageAddToListGameText.click();
        break;
      case SwipeDetection.EVENT_SWIPE_DOWN:
        DOM.buttonBlacklistPicture.click();
        break;
      default:
        break;
    }
  },
};
