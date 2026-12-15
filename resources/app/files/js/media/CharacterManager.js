var CharacterManager = {
  strCharName: "Lucia",

  // Easter egg image caches keyed by gender ("male"/"female")
  lucarioEasterEggPic: {
    male: "",
    female: "",
  },

  lucarioEasterEggHydrusPic: {
    male: "",
    female: "",
  },

  // Whether the browser bytes for the cached easter egg URL have finished loading.
  // Gating the preload-swap on this avoids a flash if the URL is known but bytes
  // haven't arrived yet.
  _easterEggBytesWarm: {
    male: false,
    female: false,
  },

  _buildE621EasterEggQuery: function (gender) {
    let pack = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;
    let cs = pack && pack.customSearch && pack.customSearch.e621;
    if (cs && cs.enabled && cs.tags && cs.tags.trim()) {
      let tags = cs.tags.trim().replace(/\s+/g, "+");
      let blacklist = cs.blacklist ? "+-" + cs.blacklist.trim().replace(/\s+/g, "+-") : "";
      return `${AppConstants.E621_URL}posts.json?_client=${AppConstants.USER_AGENT}&tags=-webm+-swf+-rating:s+order:random+limit:1+${tags}${blacklist}&callback=?`;
    }
    let genderTag = gender === "male" ? "solo+male" : "solo+female";
    return `${AppConstants.E621_URL}posts.json?_client=${AppConstants.USER_AGENT}&tags=-webm+-swf+-rating:s+score:>500+order:random+limit:1+lucario+${genderTag}&callback=?`;
  },

  getImageSrc: function (gender, slot) {
    if (typeof charPackManager !== "undefined" && charPackManager.activePackData) {
      return charPackManager.getImageSrc(gender, slot);
    }
    // Fallback to filesystem
    let charName = gender === "male" ? "Lucas" : "Lucia";
    if (slot === "intro") return `files/assets/img/intro_${charName}.png`;
    return `files/assets/img/${slot}_${charName}.png`;
  },

  getActiveGender: function () {
    if (typeof charPackManager !== "undefined" && charPackManager.activePackData) {
      return charPackManager.getActiveGender();
    }
    return CharacterManager.strCharName === "Lucas" ? "male" : "female";
  },

  clearEasterEggCache: function () {
    CharacterManager.lucarioEasterEggPic = { male: "", female: "" };
    CharacterManager.lucarioEasterEggHydrusPic = { male: "", female: "" };
    CharacterManager._easterEggBytesWarm = { male: false, female: false };
  },

  // Fetch the easter egg URL (if not cached) and warm browser bytes so that
  // when the rapid-skip threshold fires later, the image can be swapped in
  // without a network round-trip. Idempotent and silent on failure.
  preloadEasterEggImage: function () {
    let gender = CharacterManager.getActiveGender();
    if (CharacterManager._easterEggBytesWarm[gender]) return;

    CharacterManager._fetchEasterEggImage(gender, function (url) {
      if (!url) return;
      let warmer = new Image();
      warmer.onload = function () {
        CharacterManager._easterEggBytesWarm[gender] = true;
      };
      warmer.src = url;
    });
  },

  applyActivePack: function (showEnabledMessage) {
    if (showEnabledMessage === undefined) showEnabledMessage = true;

    let pack = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;

    let gender = CharacterManager.getActiveGender();

    // Enforce gender availability
    if (pack && pack.genders && !pack.genders.includes(gender)) {
      gender = pack.genders[0];
    }

    // Update strCharName from pack
    if (pack && pack.name && pack.name[gender]) {
      CharacterManager.strCharName = pack.name[gender];
    }

    localStorage.setItem("strCharName", CharacterManager.strCharName);

    document.getElementById("spanCharName").textContent = CharacterManager.strCharName;
    document.getElementById("imgIntro").setAttribute("src", CharacterManager.getImageSrc(gender, "intro"));

    if (typeof charPackHTML !== "undefined") {
      charPackHTML.updateGenderButtonVisibility();
    }

    if (showEnabledMessage && pack && pack.dialog && pack.dialog.enabledMessage && pack.dialog.enabledMessage.trim()) {
      NotifMessage.displayCharText(pack.dialog.enabledMessage);
    }

    CharacterManager.preloadEasterEggImage();
  },

  // Called when the easter egg threshold is reached. Returns true when the
  // preloaded image was swapped into the visible container (caller should skip
  // the normal displayNextImage), false when it fell back to an on-demand fetch
  // and direct overwrite (caller should still advance normally).
  triggerEasterEgg: function (arrMsg) {
    let gender = CharacterManager.getActiveGender();

    let messages =
      arrMsg && arrMsg.length
        ? arrMsg
        : [
            "You didn't like any of those? Maybe you'd rather look at me?",
            "I see you skipping... How about a nice Lucario, instead?",
            "You might want to rethink your searches. Here, have this!",
          ];
    let message = messages[getRandInteger(0, messages.length - 1)];

    let useHydrus = document.getElementById("rbPicUseSearchHydrus").checked;
    let cachedUrl = useHydrus
      ? CharacterManager.lucarioEasterEggHydrusPic[gender]
      : CharacterManager.lucarioEasterEggPic[gender];

    if (cachedUrl && CharacterManager._easterEggBytesWarm[gender]) {
      ImageManager.displayEasterEgg(cachedUrl, function () {
        NotifMessage.displayCharText(message);
      });
      return true;
    }

    CharacterManager._fetchEasterEggImage(gender, function (src) {
      NotifMessage.displayCharText(message);
      ImageManager.imageContainer.setAttribute("src", src);
    });
    return false;
  },

  _fetchEasterEggImage: function (gender, callback) {
    let pack = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;

    if (document.getElementById("rbPicUseSearchHydrus").checked) {
      let strHydrusApiKey = document.getElementById("textfieldHydrusApiKey").value.trim();
      let nHydrusPort = parseInt(document.getElementById("nbHydrusPort").value);

      if (!strHydrusApiKey || isNaN(nHydrusPort)) {
        debugConsole.error("Easter egg: Hydrus selected but API key or port is missing.");
        return;
      }

      if (CharacterManager.lucarioEasterEggHydrusPic[gender]) {
        if (callback) callback(CharacterManager.lucarioEasterEggHydrusPic[gender]);
        return;
      }

      let cs = pack && pack.customSearch && pack.customSearch.hydrus;
      let tags, blacklist;
      if (cs && cs.enabled && cs.tags && cs.tags.trim()) {
        tags = cs.tags.trim();
        blacklist = cs.blacklist ? cs.blacklist.trim() : "";
      } else {
        tags = "lucario solo " + (gender === "male" ? "male" : "female");
        blacklist = "";
      }
      PictureLoaderHydrus.getPictures(tags, blacklist, nHydrusPort, strHydrusApiKey, 1, function (result) {
        if (result.urls.length) {
          CharacterManager.lucarioEasterEggHydrusPic[gender] = result.urls[0];
          if (callback) callback(CharacterManager.lucarioEasterEggHydrusPic[gender]);
        } else {
          debugConsole.error("Easter egg picture not found in Hydrus.");
        }
      });
      return;
    }

    if (CharacterManager.lucarioEasterEggPic[gender]) {
      if (callback) callback(CharacterManager.lucarioEasterEggPic[gender]);
      return;
    }

    fetch(CharacterManager._buildE621EasterEggQuery(gender)).then(
      function (response) {
        if (response.status < 200 || response.status > 299) {
          debugConsole.error("Error sending request to e621, website might be down.");
          return;
        }
        response.json().then(function (responseJson) {
          let posts = responseJson.posts;
          if (!posts.length) {
            debugConsole.error("Easter egg picture not found on e621.");
            return;
          }
          CharacterManager.lucarioEasterEggPic[gender] = posts[0].file.url;
          PictureSourceManager.arrImgIdByUrl[posts[0].file.url] = posts[0].id;
          if (callback) callback(CharacterManager.lucarioEasterEggPic[gender]);
        });
      },
      function () {
        debugConsole.error("Easter egg: Network error.");
      },
    );
  },

  // Kept as alias for backward compat (Settings.load calls this)
  updateCharacter: function () {
    CharacterManager.applyActivePack(false);
  },

  setMale: function () {
    let pack = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;
    if (pack && !pack.genders.includes("male")) return;

    let maleName = pack && pack.name && pack.name.male ? pack.name.male : "Lucas";
    if (CharacterManager.strCharName === maleName) return;

    let msg =
      pack && pack.dialog && pack.dialog.switchToMale ? pack.dialog.switchToMale : 'I\'ll be your "daddy" today ;3';
    NotifMessage.displayCharText(msg);
    CharacterManager.strCharName = maleName;
    CharacterManager.applyActivePack(false);
  },

  setFemale: function () {
    let pack = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;
    if (pack && !pack.genders.includes("female")) return;

    let femaleName = pack && pack.name && pack.name.female ? pack.name.female : "Lucia";
    if (CharacterManager.strCharName === femaleName) return;

    let msg =
      pack && pack.dialog && pack.dialog.switchToFemale ? pack.dialog.switchToFemale : 'I\'ll be your "mommy" today ;3';
    NotifMessage.displayCharText(msg);
    CharacterManager.strCharName = femaleName;
    CharacterManager.applyActivePack(false);
  },
};
