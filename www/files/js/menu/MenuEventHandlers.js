// MenuEventHandlers.js — top-level UI coordinator.
// setup() wires up global listeners and delegates to domain-specific sub-modules:
//   MenuHandlersButtplug  — device connection and power calibration
//   MenuHandlersSettings  — slider display updates and background colours
//   MenuHandlersGame      — in-game navigation, keyboard, swipe
//   MenuHandlersBrowser   — image browser and saved-list management
var MenuEventHandlers = {
  setup: function () {
    // --- Help popups ---
    document.getElementById("buttonShowShortcuts").addEventListener("click", () => {
      new Popup(
        "Right Arrow - D: Display next picture.\r\n\
			Left Arrow - A: Display previous picture.\r\n\
			B: Bookmark or unbookmark a picture.\r\n\
			X: Blacklist a picture.\r\n\
			P: Pause or resume game.\r\n\
			M: Mute or unmute tick sound.\r\n\
			\r\n\
			Swipe motions on mobile:\r\n\
			Left: Display next picture.\r\n\
			Right: Display previous picture.\r\n\
			Up: Bookmark or unbookmark a picture.\r\n\
			Down: Blacklist a picture.\r\n",
      );
    });

    document.getElementById("buttonOwnPicHelp").addEventListener("click", () => {
      new Popup(
        'The pictures contained in the folders you add here will be displayed during the game.\r\n\
			If the "Include subfolders" option is checked, subfolders will be scanned when adding a folder.',
      );
    });

    document.getElementById("buttonMaxPicNumHelp").addEventListener("click", () => {
      new Popup(
        'This will get the favorite pictures of the specified user, last faved first.\r\n\
			It may take a while to load a big amount of pictures. As long as the button shows "Loading...", more pictures are being loaded.',
      );
    });

    document.getElementById("buttonPicSizeHelp").addEventListener("click", () => {
      new Popup("This will load a smaller version of the picture, improving download speed.");
    });

    document.getElementById("buttonScoreThresholdHelp").addEventListener("click", () => {
      new Popup("Pictures with a score under the entered value will be ignored.");
    });

    document.getElementById("buttonSearchOrderHelp").addEventListener("click", () => {
      new Popup(
        "Select which pictures are loaded first.\r\n\
			Random will load different pictures each time.\r\n\
			Popular will load higher scoring pictures first.\r\n\
			Recent will load pictures that have most recently been uploaded first.",
      );
    });

    document.getElementById("buttonStrokeControlHelp").addEventListener("click", () => {
      new Popup(
        "This will show a blinking circle when you can fap, indicating how fast you should fap.\r\n\
Tick the box to add a ticking noise to the blinking.",
      );
    });

    document.getElementById("buttonCumHelp").addEventListener("click", () => {
      new Popup("This decides how likely you are to be allowed to cum at the end of the session.");
    });

    document.getElementById("buttonDurationHelp").addEventListener("click", () => {
      new Popup(
        "This sets how long the edging session will last on average. Randomness can still make it up to 20% more or 20% less.",
      );
    });

    document.getElementById("buttonGameModeHelp").addEventListener("click", () => {
      new Popup(
        "Normal mode: You switch between fapping and resting steps until the session ends. Set duration, time variance, and cum chance to control the session.\r\n\
			\r\n\
			Advanced mode: Run fully custom scripts and chains. Scripts define their own messages, timing, and step types. Chains connect multiple scripts together and control the overall session flow.\r\n\
			\r\n\
			Slideshow mode: Pictures are displayed one after another without any game steps or interruption.",
      );
    });

    document.getElementById("buttonCumPicHelp").addEventListener("click", () => {
      new Popup(
        "You can select a picture or animated gif that will appear when you're allowed to cum.\r\n\
			Enter the picture's URL (can work with \"file://\" too for local pictures), and click the load button. Your image should appear below, if loaded successfully.\r\n\
			If you don't select a cum picture, a random picture from the ones selected above will be shown instead.",
      );
    });

    document.getElementById("buttonStopStepsHelp").addEventListener("click", () => {
      new Popup(
        "In Edge and Endurance mode, steps alternate between fap and stop. You can remove the stop steps by disabling this option.",
      );
    });

    document.getElementById("buttonShowTimerMessagesHelp").addEventListener("click", () => {
      new Popup(
        "In Edge and Endurance mode, the character will occasionally tell you how long you've been playing for.",
      );
    });

    document.getElementById("sexyNoFapHelp").addEventListener("click", () => {
      new Popup("Shows images during the steps where you are told to stop fapping.");
    });

    document.getElementById("cbPauseVideoOnStopHelp").addEventListener("click", () => {
      new Popup(
        'By default, videos keep playing through stop and deny steps. With this enabled, videos pause and hide during those steps, then resume on the next fap step until they have played once.\r\nIgnored when "Sexy don\'t fap" is on.',
      );
    });

    document.getElementById("permaSlideshowHelp").addEventListener("click", () => {
      new Popup(
        "When Images are displayed, they change after so many seconds in Edge and Endurance modes. This has no effect on Slideshow mode.",
      );
    });

    document.getElementById("buttonPictureChangeSpeedHelp").addEventListener("click", () => {
      new Popup(
        'Set the time in seconds until the picture changes, if the "Pictures change within steps" option is enabled.\r\n\
			The minimum speed is capped at 5 seconds when using online pictures.',
      );
    });

    document.getElementById("buttonStepSpeedHelp").addEventListener("click", () => {
      new Popup("Make the progress bars go faster or slower. Above 1 is faster, below 1 is slower.");
    });

    document.getElementById("buttonButtplugConnectHelp").addEventListener("click", () => {
      new Popup(
        "Connect to an Intiface server, giving access to connected devices.\r\n\
			You can either connect to Intiface running on the same machine using the localhost address, or use an IP:Port to connect to a remote Intiface.",
      );
    });

    document.getElementById("buttonButtplugVibratePowerHelp").addEventListener("click", () => {
      new Popup(
        "Calibrate your device's actions during gameplay. Different devices can perform different actions.\r\n\
			Use the Test Vibration/Rotation/Oscillation buttons to test the maximum power that will be used in game for each action.\r\n\
			Use the Test Movement button to simulate the device movement in game at various Beats Per Second (BPS), according to your settings.",
      );
    });

    document.getElementById("buttonHelpFinishStepMaxVibe").addEventListener("click", () => {
      new Popup(
        "When enabled, your connected devices will vibrate, oscillate, and rotate at full power on cum steps (capped to the power calibration option above).\r\n\
			When disabled, your connected devices will be following the stroke speed indicator like regular fap steps.",
      );
    });

    document.getElementById("buttonTimeVarianceHelp").addEventListener("click", () => {
      new Popup(
        "Controls how unpredictable the session length is.\n\nAt 0, the session ends at the set duration (+/-20%). Above 0, the game can add up to this many extra 10-minute rounds after time is up - you won't know how many until it stops.\n\nGentle (3), Average (8), and Evil (15) presets set this automatically.",
      );
    });

    document.getElementById("buttonAdvMaxDurationHelp").addEventListener("click", () => {
      new Popup(
        "Sets a hard time limit on the entire chain session. The chain will end when this limit is reached, even if it would otherwise continue.\r\nWhen set to Uncapped, the chain runs until it ends naturally according to its script logic.",
      );
    });

    // --- Game mode ---
    document.getElementById("rbGameModeNormal").addEventListener("change", MenuEventHandlers._onGameModeRadioClick);
    document.getElementById("rbGameModeAdvanced").addEventListener("change", MenuEventHandlers._onGameModeRadioClick);
    document.getElementById("rbGameModeSlideshow").addEventListener("change", MenuEventHandlers._onGameModeRadioClick);
    document.getElementById("buttonOpenChains").addEventListener("click", chainManager.goToChainMenu);

    // --- Picture source ---
    document.getElementById("rbPicUseLocal").addEventListener("change", MenuEventHandlers._onUsePicturesRadioClick);
    document.getElementById("rbPicUseFavorites").addEventListener("change", MenuEventHandlers._onUsePicturesRadioClick);
    document.getElementById("rbPicUseSearch").addEventListener("change", MenuEventHandlers._onUsePicturesRadioClick);
    document
      .getElementById("rbPicUseSearchHydrus")
      .addEventListener("change", MenuEventHandlers._onUsePicturesRadioClick);
    document.getElementById("rbPicUseList").addEventListener("change", MenuEventHandlers._onUsePicturesRadioClick);

    document.getElementById("inputFiles").addEventListener("click", LocalFolderManager.onFolderClick);

    // --- Picture source load buttons ---
    document.getElementById("buttonLoadFavorites").addEventListener("click", PictureSourceManager.loadFavorites);
    document.getElementById("buttonLoadSearch").addEventListener("click", PictureSourceManager.loadSearch);
    document.getElementById("buttonLoadHydrusSearch").addEventListener("click", PictureSourceManager.loadHydrusSearch);
    document.getElementById("buttonDisplayImages").addEventListener("click", PictureSourceManager.displayImages);

    // --- Cum picture ---
    document.getElementById("buttonLoadCumPic").addEventListener("click", MenuEventHandlers._onLoadCumPicClick);
    document.getElementById("buttonCancelCumPic").addEventListener("click", MenuEventHandlers._onCancelCumPicClick);
    document.getElementById("imgCumPic").addEventListener("load", MenuEventHandlers._onCumPicLoaded);
    document.getElementById("imgCumPic").addEventListener("error", MenuEventHandlers._onCumPicLoadError);
    document.getElementById("imgCumPic").style.setProperty("display", "none");
    document.getElementById("buttonCancelCumPic").style.setProperty("display", "none");

    // --- Character ---
    document.getElementById("buttonSetCharMale").addEventListener("click", CharacterManager.setMale);
    document.getElementById("buttonSetCharFemale").addEventListener("click", CharacterManager.setFemale);

    // --- Electron: open links in external browser and guard the local-pictures radio ---
    if (typeof electronApi !== "undefined") {
      function onElectronLinkClick(event) {
        var imgPageUrl = event.target.href;
        window.open(imgPageUrl, "_blank");
        return false;
      }

      let elements = document.getElementsByTagName("a");
      for (var i = 0; i < elements.length; ++i) {
        elements[i].onclick = onElectronLinkClick;
      }
    } else {
      document.getElementById("labelRbPicUseLocal").style.color = "grey";

      document.getElementById("rbPicUseLocal").addEventListener("click", () => {
        NotifMessage.displayError("The local pictures feature is not available on this platform.");
        document.getElementById("rbPicUseLocal").checked = false;
      });
    }

    // --- Start game ---
    document.getElementById("buttonStartGame").addEventListener("click", () => {
      GameController.applySettings();

      if (!State.optionGameMode) {
        NotifMessage.displayError("Please select a gamemode to start the game.");
        return;
      }

      if (document.getElementById("rbPicUseLocal").checked) {
        ListManager.localList = true;

        let buttonImageAddToListGameText = document.getElementById("buttonImageAddToListGameText");
        buttonImageAddToListGameText.value = "Disabled for local pictures";
        buttonImageAddToListGameText.setAttribute("disabled", "disabled");
        buttonImageAddToListGameText.classList.add("disabled");
      } else {
        ListManager.localList = false;
      }

      Settings.save();
      GameController.initializePictures();
    });

    // --- UI toggles ---
    document.getElementById("buttonShowRules").addEventListener("click", MenuEventHandlers._onClickShowRules);
    document.getElementById("rulesText").style.setProperty("display", "none");

    document.getElementById("buttonShowCredits").addEventListener("click", MenuEventHandlers._onClickCredits);
    document.getElementById("creditsSection").style.setProperty("display", "none");

    document
      .getElementById("buttonShowAdvancedOptions")
      .addEventListener("click", MenuEventHandlers._onClickAdvancedOptions);
    document
      .getElementById("buttonExitAdvancedOptions")
      .addEventListener("click", MenuEventHandlers._onExitAdvancedOptions);
    document.getElementById("advancedOptionsWrapper").style.setProperty("display", "none");

    // --- Mobile back button (Cordova) ---
    document.addEventListener(
      "backbutton",
      function () {
        let popup = new Popup("Are you sure you want to exit?");
        popup.addOption("Yes", () => {
          navigator["app"].exitApp();
        });
        popup.addOption("No");
      },
      false,
    );

    // --- Notification container height ---
    window.addEventListener("resize", () => {
      document.getElementById("divNotificationContainer").style.setProperty("height", `${window.innerHeight}px`);
    });
    document.getElementById("divNotificationContainer").style.setProperty("height", `${window.innerHeight}px`);

    // --- Domain sub-modules ---
    MenuHandlersButtplug.setup();
    MenuHandlersSettings.setup();
    MenuHandlersGame.setup();
    MenuHandlersBrowser.setup();
  },

  _onGameModeRadioClick: function () {
    let modeClasses = AppConstants.GAME_MODE_CSS_CLASSES;

    for (let mode of AppConstants.GAME_MODES) {
      document.querySelectorAll("." + modeClasses[mode]).forEach(function (el) {
        el.style.setProperty("display", "none");
      });
    }

    for (let mode of AppConstants.GAME_MODES) {
      let radio = document.getElementById("rbGameMode" + mode);
      if (radio && radio.checked) {
        document.querySelectorAll("." + modeClasses[mode]).forEach(function (el) {
          el.style.removeProperty("display");
        });
        break;
      }
    }
  },

  _onUsePicturesRadioClick: function () {
    let radioLocal = document.getElementById("rbPicUseLocal");
    let radioFavorites = document.getElementById("rbPicUseFavorites");
    let radioSearch = document.getElementById("rbPicUseSearch");
    let radioSearchHydrus = document.getElementById("rbPicUseSearchHydrus");
    let radioList = document.getElementById("rbPicUseList");

    let nodeListPicUseLocal = document.querySelectorAll(".picUseLocal");
    let nodeListPicUseFavorites = document.querySelectorAll(".picUseFavorites");
    let nodeListPicUseSearch = document.querySelectorAll(".picUseSearch");
    let nodeListPicUseSearchHydrus = document.querySelectorAll(".picUseSearchHydrus");
    let nodeListPicUseList = document.querySelectorAll(".picUseList");

    for (let i = 0; i < nodeListPicUseLocal.length; ++i) {
      nodeListPicUseLocal[i].style.setProperty("display", "none");
    }
    for (let i = 0; i < nodeListPicUseFavorites.length; ++i) {
      nodeListPicUseFavorites[i].style.setProperty("display", "none");
    }
    for (let i = 0; i < nodeListPicUseSearch.length; ++i) {
      nodeListPicUseSearch[i].style.setProperty("display", "none");
    }
    for (let i = 0; i < nodeListPicUseList.length; ++i) {
      nodeListPicUseList[i].style.setProperty("display", "none");
    }
    for (let i = 0; i < nodeListPicUseSearchHydrus.length; ++i) {
      nodeListPicUseSearchHydrus[i].style.setProperty("display", "none");
    }

    if (radioLocal.checked) {
      if (localStorage.getItem("bFirstClickRadioLocal") !== "false") {
        document.getElementById("buttonOwnPicHelp").click();
        localStorage.setItem("bFirstClickRadioLocal", "false");
      }

      for (let i = 0; i < nodeListPicUseLocal.length; ++i) {
        nodeListPicUseLocal[i].style.removeProperty("display");
      }

      if (LocalFolderManager._bIsFirstLocalClick) {
        LocalFolderManager._bIsFirstLocalClick = false;

        if (typeof electronApi !== "undefined" && localStorage.getItem("mapLastUsedLocalPaths") !== null) {
          let mapLastUsedLocalPaths = JSON.parse(localStorage.getItem("mapLastUsedLocalPaths"));

          Object.keys(mapLastUsedLocalPaths).forEach(function (key) {
            let tFolderData = mapLastUsedLocalPaths[key];
            electronApi.loadFolderContent(tFolderData).then(LocalFolderManager.onFolderSelected);
          });
        }
      }
    } else if (radioFavorites.checked) {
      for (let i = 0; i < nodeListPicUseFavorites.length; ++i) {
        nodeListPicUseFavorites[i].style.removeProperty("display");
      }
      document.getElementById("spanImageCount").textContent =
        `Pictures found: ${PictureSourceManager.favImages.length}`;
    } else if (radioSearch.checked) {
      for (let i = 0; i < nodeListPicUseSearch.length; ++i) {
        nodeListPicUseSearch[i].style.removeProperty("display");
      }
      document.getElementById("spanImageCount").textContent =
        `Pictures found: ${PictureSourceManager.favImages.length}`;
    } else if (radioSearchHydrus.checked) {
      for (let i = 0; i < nodeListPicUseSearchHydrus.length; ++i) {
        nodeListPicUseSearchHydrus[i].style.removeProperty("display");
      }
      document.getElementById("spanImageCount").textContent =
        `Pictures found: ${PictureSourceManager.favImages.length}`;
    } else if (radioList.checked) {
      for (let i = 0; i < nodeListPicUseList.length; ++i) {
        nodeListPicUseList[i].style.removeProperty("display");
      }
    }
  },

  _onLoadCumPicClick: function () {
    let imgCumPic = document.getElementById("imgCumPic");
    let buttonLoadCumPic = document.getElementById("buttonLoadCumPic");

    document.getElementById("buttonCancelCumPic").style.setProperty("display", "none");
    imgCumPic.style.setProperty("display", "none");

    buttonLoadCumPic.setAttribute("disabled", "disabled");
    buttonLoadCumPic.value = "Loading...";
    buttonLoadCumPic.classList.add("disabled");

    imgCumPic.removeAttribute("loadSuccess");
    imgCumPic.src = document.getElementById("textfieldCumPic").value;
  },

  _onCumPicLoaded: function () {
    let imgCumPic = document.getElementById("imgCumPic");
    let buttonLoadCumPic = document.getElementById("buttonLoadCumPic");

    buttonLoadCumPic.removeAttribute("disabled");
    buttonLoadCumPic.value = "Load";
    buttonLoadCumPic.classList.remove("disabled");

    imgCumPic.setAttribute("loadSuccess", "1");
    imgCumPic.style.removeProperty("display");
    document.getElementById("buttonCancelCumPic").style.removeProperty("display");

    let imgUrl = imgCumPic.src;

    if (imgUrl.substring(0, AppConstants.E621_IMAGES_URL.length) !== AppConstants.E621_IMAGES_URL) {
      return;
    }

    let strFileFullName = imgUrl.substring(imgUrl.lastIndexOf("/") + 1);
    let strMd5 = strFileFullName.split(".")[0];

    function displayError() {
      debugConsole.error("Network error.");
    }

    async function getInfoFromRequest(response) {
      if (response.status < 200 || response.status > 299) {
        if (response.status === 403) {
          debugConsole.error(`Unable to open the e621 page for this picture: ${imgUrl}`);
        } else {
          debugConsole.error("Error sending request to e621, website might be down.");
        }
        return;
      }

      let responseJson = await response.json();
      let posts = responseJson.posts;

      if (!posts.length) {
        debugConsole.error(`Picture not found on e621: ${imgUrl}`);
        return;
      }

      if (posts[0].tags.species.includes("lucario")) {
        NotifMessage.displayCharText("Ooohh, so you really like Lucarios? <3");
      }
    }

    fetch(`${AppConstants.E621_URL}posts.json?_client=${AppConstants.USER_AGENT}&tags=md5:${strMd5}&callback=?`).then(
      getInfoFromRequest,
      displayError,
    );
  },

  _onCumPicLoadError: function () {
    let buttonLoadCumPic = document.getElementById("buttonLoadCumPic");

    buttonLoadCumPic.removeAttribute("disabled");
    buttonLoadCumPic.value = "Load";
    buttonLoadCumPic.classList.remove("disabled");

    NotifMessage.displayError(`Could not load picture: ${document.getElementById("imgCumPic").src}`);
  },

  _onCancelCumPicClick: function () {
    document.getElementById("imgCumPic").style.setProperty("display", "none");
    document.getElementById("buttonCancelCumPic").style.setProperty("display", "none");
    document.getElementById("imgCumPic").removeAttribute("loadSuccess");
    document.getElementById("textfieldCumPic").value = "";
  },

  _onClickShowRules: function () {
    var buttonShowRules = document.getElementById("buttonShowRules");
    var rulesText = document.getElementById("rulesText");

    if (rulesText.style.getPropertyValue("display") === "none") {
      buttonShowRules.value = "Hide";
      rulesText.style.removeProperty("display");
    } else {
      buttonShowRules.value = "Show";
      rulesText.style.setProperty("display", "none");
    }
  },

  _onClickCredits: function () {
    var buttonShowCredits = document.getElementById("buttonShowCredits");
    var creditsSection = document.getElementById("creditsSection");

    if (creditsSection.style.getPropertyValue("display") === "none") {
      buttonShowCredits.value = "Hide";
      creditsSection.style.removeProperty("display");
    } else {
      buttonShowCredits.value = "Credits";
      creditsSection.style.setProperty("display", "none");
    }
  },

  _onClickAdvancedOptions: function () {
    document.getElementById("advancedOptionsWrapper").style.removeProperty("display");
    document.getElementById("basicOptionsWrapper").style.setProperty("display", "none");
  },

  _onExitAdvancedOptions: function () {
    document.getElementById("advancedOptionsWrapper").style.setProperty("display", "none");
    document.getElementById("basicOptionsWrapper").style.removeProperty("display");
  },
};
