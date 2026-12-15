var GameController = {
  // Session state — previously bare globals in main.js
  baseMultiplier: 1.0,
  pauseMultiplier: 1.0,
  cumFactor: 0,
  targetDuration: 0,
  startTime: 0,

  applySettings: function () {
    if (document.getElementById("rbGameModeNormal").checked) {
      State.optionGameMode = State.GAMEMODE_NORMAL;
    } else if (document.getElementById("rbGameModeAdvanced").checked) {
      State.optionGameMode = State.GAMEMODE_ADVANCED;
    } else if (document.getElementById("rbGameModeSlideshow").checked) {
      State.optionGameMode = State.GAMEMODE_SLIDESHOW;
    }

    State.optionPermaSlideshow = document.getElementById("permaSlideshow").checked;
    State.optionFastQuality = document.getElementById("cbFastQuality").checked;
  },

  setCharHead: function (headExpression) {
    let gender =
      typeof charPackManager !== "undefined"
        ? charPackManager.getActiveGender()
        : CharacterManager.strCharName === "Lucas"
          ? "male"
          : "female";
    document.getElementById("imageHead").src = CharacterManager.getImageSrc(gender, "head_" + headExpression);
    document.getElementById("imageHead").style.removeProperty("display");
  },

  updateMainDisplay: function (passType, message) {
    // Roll the beat first so visuals can be driven by the rolled value rather
    // than the message's source tab (FIRST/GO/STOP). Terminal states pin the
    // styling regardless: FINISH always go, CANCEL always stop.
    var randBeatRate = 0;
    if (message) {
      var minBeat = message.minBeat !== undefined ? message.minBeat : message.beatRate || 0;
      var maxBeat = message.maxBeat !== undefined ? message.maxBeat : minBeat;
      randBeatRate = minBeat + Math.random() * (maxBeat - minBeat);
    }

    var isStopStep;
    if (passType === State.STATE_FINISH) {
      isStopStep = false;
    } else if (passType === State.STATE_CANCEL) {
      isStopStep = true;
    } else if (!message) {
      isStopStep = false;
    } else {
      isStopStep = randBeatRate === 0;
    }

    State.updatePassType(passType, isStopStep);

    // Character head follows the beat rule for loop steps. Terminal states
    // (FINISH/CANCEL/DONE) and slideshow (null message, head hidden) keep
    // whatever the caller set.
    if (
      message &&
      (passType === State.STATE_GO ||
        passType === State.STATE_FIRST ||
        passType === State.STATE_STOP)
    ) {
      if (isStopStep) {
        GameController.setCharHead("pause");
      } else {
        GameController.setCharHead(Math.random() < 0.5 ? "fap" : "fap2");
      }
    }

    var sexyNoFap = document.getElementById("sexyNoFap").checked;
    var pauseVideoOnStop = document.getElementById("cbPauseVideoOnStop").checked;

    if (!isStopStep || sexyNoFap) {
      if (passType === State.STATE_FINISH) {
        // Cum step takes the cum-image path; drop any paused-for-stop video first.
        if (ImageManager.videoPausedForStop) {
          ImageManager.stopCurrentVideo();
        }
        ImageManager.displayCumImage();
      } else if (ImageManager.videoPausedForStop) {
        ImageManager.resumeVideoFromStop();
      } else if (!ImageManager.isVideoPlaying || ImageManager.videoHasPlayedOnce) {
        ImageManager.displayNextImage();
      }
    } else if (pauseVideoOnStop && ImageManager.isVideoPlaying && !ImageManager.videoHasPlayedOnce) {
      ImageManager.pauseVideoForStop();
    } else if (!ImageManager.isVideoPlaying) {
      ImageManager.displayNoImage();
    }

    if (!message) {
      document.getElementById("message").innerText = "";
      FlashManager.updateFlash(0);
      return;
    }

    document.getElementById("message").innerText = message.msg;

    if (randBeatRate) {
      if (document.getElementById("cbCumNoTick").checked && State.passType == State.STATE_FINISH) {
        FlashManager.setEnabled(false);
      }

      FlashManager.updateFlash(randBeatRate);
    } else {
      FlashManager.updateFlash(0);
    }

    // Normal mode self-initializes the slideshow from GameModeNormal.startGame;
    // advanced mode has no equivalent, so kick it off here on the first step that
    // shows a message. The slide tick self-perpetuates once started.
    if (
      State.optionPermaSlideshow &&
      State.optionGameMode === State.GAMEMODE_ADVANCED &&
      State.passType !== "" &&
      State.passType !== State.STATE_DONE &&
      !ProgressBarManager.timeoutSlideProgress
    ) {
      GameModeNormal.slideshowSteps();
    }
  },

  startGame: function () {
    ImageManager.previousImages = [];

    let buttonStartGame = document.getElementById("buttonStartGame");

    buttonStartGame.value = "START";
    buttonStartGame.removeAttribute("disabled");
    buttonStartGame.classList.remove("disabled");

    document.getElementById("buttonSlideshowPrev").classList.add("disabled");
    document.getElementById("buttonSlideshowPrev").setAttribute("disabled", "disabled");

    let startMsg = GameController._getActiveStartMessage();
    if (startMsg) {
      let popup = new Popup(startMsg);
      popup.addOption("OK", function () {
        GameController._enterGame();
      });
      popup.addOption("Go Back", function () {});
      return;
    }
    GameController._enterGame();
  },

  _getActiveStartMessage: function () {
    if (State.optionGameMode === State.GAMEMODE_NORMAL) {
      let key = scriptEditor.enabledScript;
      if (key && scriptEditor.scriptList[key] && scriptEditor.scriptList[key].settings) {
        return scriptEditor.scriptList[key].settings.startMsg || "";
      }
    } else if (State.optionGameMode === State.GAMEMODE_ADVANCED) {
      let key = chainManager.enabledChain || "Default";
      if (chainManager.chainList[key] && chainManager.chainList[key].settings) {
        return chainManager.chainList[key].settings.startMsg || "";
      }
    }
    return "";
  },

  // GameMode dispatch contract. Each mode singleton may expose:
  //   startGame()      required; called from _enterGame
  //   cleanup()        optional; called from backToMenu
  //   onClickNext()    optional; called from MenuHandlersGame._onClickNext
  //   onClickPrev()    optional; called from MenuHandlersGame._onClickPrev
  //   onEdgePressed()  optional; called from MenuHandlersGame._onKeyPressed (space)
  // Mode-specific extras (e.g. GameModeNormal.slideshowSteps) are not part of the contract.
  getActiveMode: function () {
    switch (State.optionGameMode) {
      case State.GAMEMODE_NORMAL:
        return GameModeNormal;
      case State.GAMEMODE_ADVANCED:
        return GameModeAdvanced;
      case State.GAMEMODE_SLIDESHOW:
        return GameModeSlideshow;
      default:
        return null;
    }
  },

  _enterGame: function () {
    document.getElementById("mainwrapper").classList.add(State.optionGameMode);

    Visuals.updateColors();

    ListManager.bookmarkedImages = {};

    // Part of the hack to fix the Notifs, get rid of this once a cleaner way is found.
    document.body.style.setProperty("height", "100%");

    GameController.getActiveMode().startGame();
  },

  backToMenu: function () {
    let activeMode = GameController.getActiveMode();
    if (activeMode && typeof activeMode.cleanup === "function") {
      activeMode.cleanup();
    }

    FlashManager.updateFlash(0);
    ProgressBarManager.cancelProgress();
    ProgressBarManager.cancelSlideProgress();
    document.getElementById("mainwrapper").classList.value = "";
    ImageManager.displayNoImage();
    State.passType = "";
    Visuals.isStopStep = false;
    State.muted = false;
    updateIndividualPicValues();

    if (ProgressBarManager.isPaused) {
      ProgressBarManager.togglePause();
      document.getElementById("buttonSlideshowPause").style.removeProperty("background-image");
    }

    // Part of the hack to fix the Notifs, get rid of this once a cleaner way is found.
    document.body.style.setProperty("height", "fit-content");

    if (Object.keys(ListManager.bookmarkedImages).length > 0) {
      ImageBrowser.viewBookmarkedImages();

      new Popup(
        "You have bookmarked pictures. You can now browse through them and add them to lists.\r\n\
			Your bookmarks will then be discarded once you exit this browser.",
      );
    }
  },

  initImageManagerAndStart: function () {
    let buttonStartGame = document.getElementById("buttonStartGame");

    buttonStartGame.setAttribute("disabled", "disabled");
    buttonStartGame.value = "Loading...";
    buttonStartGame.classList.add("disabled");

    ImageManager.initialize(GameController.startGame);
  },

  initializePictures: function () {
    document.getElementById("labelCumbar").textContent = "CUM?";

    if (document.getElementById("rbPicUseLocal").checked) {
      GameController.initOwnPictures();
    } else {
      // Cap the picture change speed to 5 seconds if using online pictures.
      let bSpeedTooLow = false;
      let nbPictureChangeSpeed = document.getElementById("nbPictureChangeSpeed");
      let nbPictureChangeSpeedCum = document.getElementById("nbPictureChangeSpeedCum");

      if (nbPictureChangeSpeed.value < 5) {
        bSpeedTooLow = true;
        nbPictureChangeSpeed.value = 5;
      }

      if (nbPictureChangeSpeedCum.value < 5) {
        bSpeedTooLow = true;
        nbPictureChangeSpeedCum.value = 5;
      }

      if (bSpeedTooLow) {
        NotifMessage.displayWarning(
          "The picture change speed was too quick for online, and has been capped to 5 seconds.",
        );
      }

      if (document.getElementById("rbPicUseList").checked) {
        GameController.initListPictures();
      } else {
        GameController.initExternalPicturesFavorites();
      }
    }

    if (ImageManager.finalImages.length === 0) {
      let popup = new Popup("No pictures to display. Continue?");
      popup.addOption("Continue", GameController.initImageManagerAndStart);
      popup.addOption("Go back");

      return;
    }

    GameController.initImageManagerAndStart();
  },

  initOwnPictures: function () {
    ImageManager.finalImages = [];

    for (let nIndexArr = 0; nIndexArr < LocalFolderManager.arrLocalPictures.length; ++nIndexArr) {
      ImageManager.finalImages = ImageManager.finalImages.concat(LocalFolderManager.arrLocalPictures[nIndexArr]);
    }
  },

  initExternalPicturesFavorites: function () {
    ImageManager.finalImages = [];
    ImageManager.finalImages = ImageManager.finalImages.concat(favImages);

    debugConsole.log(`inserted ${ImageManager.finalImages.length} pictures.`);
  },

  initListPictures: function () {
    ImageManager.finalImages = [];

    let keys = Object.keys(ListManager.gameListPictures);
    for (let i = 0; i < keys.length; ++i) {
      if (keys[i] != "lists") {
        ImageManager.finalImages.push(keys[i]);
      }
    }
  },
};
