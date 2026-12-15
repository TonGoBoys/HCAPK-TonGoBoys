var Settings = {
  // [localStorage key, element ID, type]
  // type "value" → element.value; type "bool" → element.checked
  _map: [
    ["nbEdgeDuration", "rangeEdgeDuration", "value"],
    ["nbCumPercent", "cumPercent", "value"],
    ["bStrokeControl", "optionStrokeControl", "value"],
    ["bStrokeControlTick", "cbStrokeControlTick", "bool"],
    ["nbTickVolume", "rangeTickVolume", "value"],
    ["bCumNoTick", "cbCumNoTick", "bool"],
    ["bStopSteps", "cbStopSteps", "bool"],
    ["bShowTimerMessages", "cbShowTimerMessages", "bool"],
    ["sexyNoFap", "sexyNoFap", "bool"],
    ["bPauseVideoOnStop", "cbPauseVideoOnStop", "bool"],
    ["permaSlideshow", "permaSlideshow", "bool"],
    ["nbTimeVariance", "rangeTimeVariance", "value"],
    ["nbSlideshowMinSpeed", "nbSlideshowMinSpeed", "value"],
    ["nbSlideshowMaxSpeed", "nbSlideshowMaxSpeed", "value"],
    ["pictureChangeSpeed", "nbPictureChangeSpeed", "value"],
    ["nbPictureChangeSpeedCum", "nbPictureChangeSpeedCum", "value"],
    ["strFavUsername", "textfieldUsername", "value"],
    ["nbMaxPicNum", "nbMaxPicNum", "value"],
    ["strSearchQuery", "textfieldSearchQuery", "value"],
    ["strTagsBlacklist", "textfieldTagsBlacklist", "value"],
    ["strHydrusSearchQuery", "textfieldHydrusSearchQuery", "value"],
    ["strHydrusTagsBlacklist", "textfieldHydrusTagsBlacklist", "value"],
    ["nbSearchScore", "nbSearchScore", "value"],
    ["nbStepSpeedGo", "rangeStepSpeedGo", "value"],
    ["nbStepSpeedStop", "rangeStepSpeedStop", "value"],
    ["cbFastQuality", "cbFastQuality", "bool"],
    ["backgroundColorGo", "backgroundColorGo", "value"],
    ["backgroundColorStop", "backgroundColorStop", "value"],
    ["cbFinishStepMaxVibe", "cbFinishStepMaxVibe", "bool"],
    ["strHydrusApiKey", "textfieldHydrusApiKey", "value"],
    ["nbHydrusPort", "nbHydrusPort", "value"],
    ["nbDefaultVideoVolume", "rangeDefaultVideoVolume", "value"],
    ["bAdvMaxDurationUncapped", "cbAdvMaxDurationUncapped", "bool"],
    ["nbAdvMaxDuration", "rangeAdvMaxDuration", "value"],
  ],

  save: function () {
    for (let i = 0; i < Settings._map.length; ++i) {
      let [key, id, type] = Settings._map[i];
      let el = document.getElementById(id);
      localStorage.setItem(key, type === "bool" ? el.checked : el.value);
    }
  },

  load: function () {
    // Character — set the name only; CharacterPacks handles full UI init at window load.
    var strSavedCharName = localStorage.getItem("strCharName");
    if (strSavedCharName) {
      CharacterManager.strCharName = strSavedCharName;
    }

    // Blacklist — JSON object, not a simple element value.
    var strJSONBlacklist = localStorage.getItem("blacklistedPicturesJSON");
    if (strJSONBlacklist) {
      try {
        Object.assign(PictureSourceManager.blacklistedPictures, JSON.parse(strJSONBlacklist));
        ListManager.updateUrlToIdInfo(PictureSourceManager.blacklistedPictures);
      } catch (e) {
        debugConsole.error("Could not load blacklist due to JSON parsing error.");
      }
    }

    // Simple value/bool pairs.
    for (let i = 0; i < Settings._map.length; ++i) {
      let [key, id, type] = Settings._map[i];
      let saved = localStorage.getItem(key);
      if (saved === null) continue;

      let el = document.getElementById(id);
      if (type === "bool") {
        el.checked = saved === "true";
      } else {
        el.value = saved;
      }
    }

    // Lists ledger — complex: rebuilds ListManager state and populates selector UI.
    if (localStorage.getItem("listsLedger")) {
      ListManager.lists = JSON.parse(localStorage.getItem("listsLedger"));
      let lists = Object.keys(ListManager.lists);

      for (let i = 0; i < lists.length; ++i) {
        let listName = lists[i];
        ListManager.updateUrlToIdInfo(ListManager.lists[listName]);

        let tempElement = new Option();
        tempElement.value = listName;
        tempElement.textContent = listName;
        ListManager.appendNodes(tempElement);
      }
    }
  },
};
