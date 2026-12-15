var PictureSourceManager = {
  favImages: [],
  arrImgIdByUrl: {},
  blacklistedPictures: {},
  mapHydrusMimeByUrl: {},

  loadFavorites: function () {
    var maxImageNumber = AppConstants.E621_MAX_PICTURES;
    var maxPerRequest = AppConstants.E621_MAX_PER_REQUEST;
    var page = 1;

    var userName = document.getElementById("textfieldUsername").value;
    var numPics = parseInt(document.getElementById("nbMaxPicNum").value);

    if (isNaN(numPics) || numPics <= 0) {
      NotifMessage.displayError("Please enter a valid number of pictures.");
      return;
    }

    if (userName === "") {
      NotifMessage.displayError("Please enter a username.");
      return;
    }

    let buttonLoadFavorites = document.getElementById("buttonLoadFavorites");

    buttonLoadFavorites.setAttribute("disabled", "disabled");
    buttonLoadFavorites.value = "Loading...";
    buttonLoadFavorites.classList.add("disabled");

    // Clear in-place to preserve external references via the alias.
    PictureSourceManager.favImages.splice(0);
    document.getElementById("spanImageCount").textContent = `Pictures found: ${PictureSourceManager.favImages.length}`;

    let buttonDisplayImages = document.getElementById("buttonDisplayImages");
    buttonDisplayImages.setAttribute("disabled", "disabled");
    buttonDisplayImages.classList.add("disabled");

    if (numPics > maxImageNumber) {
      numPics = maxImageNumber;
    }

    if (numPics < maxPerRequest / 2) {
      maxPerRequest = numPics * 2;
    }

    function displayError() {
      NotifMessage.displayError("Network error, check your internet connection.");

      buttonLoadFavorites.removeAttribute("disabled");
      buttonLoadFavorites.value = "Load favorites";
      buttonLoadFavorites.classList.remove("disabled");
    }

    function sendRequest()
    {
      fetch(
        `${AppConstants.E621_URL}posts.json?_client=${AppConstants.USER_AGENT}&v1=true&limit=${maxPerRequest}&page=${page}&tags=-swf+-rating:s+favoritedby:${userName}&callback=?`
      ).then(getPicsFromRequest, displayError);
    };

    async function getPicsFromRequest(response)
    {
      // Handle error responses.
      if (response.status < 200 || response.status > 299)
      {
        if (response.status === 403)
        {
          NotifMessage.displayError("This user's favorites are private and cannot be loaded.");
        }
        else
        {
          NotifMessage.displayError("Error sending request to e621, website might be down, try again later.");
        }

        // Reenable button.
        buttonLoadFavorites.removeAttribute("disabled");
        buttonLoadFavorites.value = "Load favorites";
        buttonLoadFavorites.classList.remove("disabled");

        return;
      }


      let responseJson;
      try {
        responseJson = await response.json();
      } catch (e) {
        displayError();
        return;
      }
      let posts = responseJson.posts;

      // Check for no results.
      if (page == 1 && !posts.length)
      {
        NotifMessage.displayWarning("This user doesn't have any favorites.");

        // All done, reenable buttons.
        buttonLoadFavorites.removeAttribute("disabled");
        buttonLoadFavorites.value = "Load favorites";
        buttonLoadFavorites.classList.remove("disabled");

        return;
      }

      for (var indexPic = 0; indexPic < posts.length; ++indexPic)
      {
        // Skip if file isn't an image.
        if (
          posts[indexPic].file.ext !== "png" &&
          posts[indexPic].file.ext !== "jpg" &&
          posts[indexPic].file.ext !== "gif" &&
          posts[indexPic].file.ext !== "webm" &&
          posts[indexPic].file.ext !== "mp4"
        )
        {
          continue;
        }

        var strPictureUrl = posts[indexPic].file.url;
        if (strPictureUrl === null)
        {
          // Fallback for globally blacklisted pictures.
          var strMd5 = posts[indexPic].file.md5;

          strPictureUrl = AppConstants.E621_IMAGES_URL + "data/";
          strPictureUrl += strMd5.substr(0,2) + "/";
          strPictureUrl += strMd5.substr(2,2) + "/";
          strPictureUrl += strMd5 + "." + posts[indexPic].file.ext;
        }

        --numPics;
        PictureSourceManager.favImages.push(strPictureUrl);
        PictureSourceManager.arrImgIdByUrl[strPictureUrl] = posts[indexPic].id;


        if (numPics <= 0)
        {
          break;
        }
      }

      debugConsole.log(`inserted ${PictureSourceManager.favImages.length} pictures in favImages.`);
      document.getElementById("spanImageCount").textContent =
      `Pictures found: ${PictureSourceManager.favImages.length}`;

      ++page;

      // Check if enough pics collected, or no more available.
      if (posts.length == 0 || numPics <= 0 || page > AppConstants.E621_MAX_PAGES)
      {
        // All done, reenable buttons.
        buttonLoadFavorites.removeAttribute("disabled");
        buttonLoadFavorites.value = "Load favorites";
        buttonLoadFavorites.classList.remove("disabled");

        if (PictureSourceManager.favImages.length) {
          buttonDisplayImages.removeAttribute("disabled");
          buttonDisplayImages.classList.remove("disabled");
        }

        return;
      }

      // Still some pics left to get, recurse.

      // Wait for 1 second before sending next request, to respect the server.
      setTimeout(sendRequest, AppConstants.E621_REQUEST_DELAY_MS);
    }

    sendRequest();
  },

  loadSearch: function () {
    var maxImageNumber = AppConstants.E621_MAX_PICTURES;
    var maxPerRequest = AppConstants.E621_MAX_PER_REQUEST;
    var page = 1;
    var mapPictures = {};
    var bUseMapDupCheck = false;

    var strSearchQuery = document.getElementById("textfieldSearchQuery").value;
    var strTagsBlacklist = document.getElementById("textfieldTagsBlacklist").value;
    var strAdditionalQueryTags = "";
    var numPics = parseInt(document.getElementById("nbMaxPicNum").value);
    var scoreThreshold = parseInt(document.getElementById("nbSearchScore").value);

    if (isNaN(numPics) || numPics <= 0) {
      NotifMessage.displayError("Please enter a valid number of pictures.");
      return;
    }

    if (numPics > maxImageNumber) {
      numPics = maxImageNumber;
    }

    if (numPics < maxPerRequest / 2) {
      maxPerRequest = numPics * 2;
    }

    // Clear in-place to preserve external references via the alias.
    PictureSourceManager.favImages.splice(0);
    document.getElementById("spanImageCount").textContent = `Pictures found: ${PictureSourceManager.favImages.length}`;

    let buttonDisplayImages = document.getElementById("buttonDisplayImages");
    buttonDisplayImages.setAttribute("disabled", "disabled");
    buttonDisplayImages.classList.add("disabled");

    if (strSearchQuery.includes("&") || strSearchQuery.includes("=")) {
      NotifMessage.displayError("The search query contains invalid characters. Please try another search.");
      return;
    }

    if (strTagsBlacklist.includes("&") || strTagsBlacklist.includes("=")) {
      NotifMessage.displayError("The tags blacklist contains invalid characters. Please try another search.");
      return;
    }

    strSearchQuery = strSearchQuery.trim().replace(/\s+/g, " ");
    strSearchQuery = strSearchQuery.replace(/\s/g, "+");

    strTagsBlacklist = strTagsBlacklist.trim().replace(/\s+/g, " ");
    if (strTagsBlacklist !== "") {
      strTagsBlacklist = "+-" + strTagsBlacklist.replace(/\s/g, "+-");
    }

    if (document.getElementById("rbSearchOrderRandom").checked) {
      strAdditionalQueryTags += "+order:random";
      bUseMapDupCheck = true;
    } else if (document.getElementById("rbSearchOrderPopular").checked) {
      strAdditionalQueryTags += "+order:score";
    }

    if (!isNaN(scoreThreshold)) {
      strAdditionalQueryTags += `+score:>=${scoreThreshold}`;
    }

    let buttonLoadSearch = document.getElementById("buttonLoadSearch");

    buttonLoadSearch.setAttribute("disabled", "disabled");
    buttonLoadSearch.value = "Loading...";
    buttonLoadSearch.classList.add("disabled");

    if (strSearchQuery.toLowerCase().includes("lucario")) {
      if (!strSearchQuery.toLowerCase().includes("-lucario")) {
        if (Math.random() <= 0.25) {
          let _pack = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;
          NotifMessage.displayCharText(
            _pack && _pack.dialog && _pack.dialog.easterEggComment
              ? _pack.dialog.easterEggComment
              : "Lucarios are pretty good, aren't they?",
          );
        }
      }
    }

    function displayError() {
      NotifMessage.displayError("Network error, check your internet connection.");

      buttonLoadSearch.removeAttribute("disabled");
      buttonLoadSearch.value = "Load search";
      buttonLoadSearch.classList.remove("disabled");
    }

    function sendRequest()
    {
      fetch(
        `${AppConstants.E621_URL}posts.json?_client=${AppConstants.USER_AGENT}&v1=true&limit=${maxPerRequest}&page=${page}&tags=-swf+-rating:s+${strSearchQuery}${strTagsBlacklist}${strAdditionalQueryTags}&callback=?`
      ).then(getPicsFromRequest, displayError);
    };

    async function getPicsFromRequest(response)
    {
      // Handle error responses.
      if (response.status < 200 || response.status > 299)
      {
        if (response.status === 403)
        {
          NotifMessage.displayError("The search query failed. Please try another search.");
        }
        else
        {
          NotifMessage.displayError("Error sending request to e621, website might be down, try again later.");
        }

        // Reenable button.
        buttonLoadSearch.removeAttribute("disabled");
        buttonLoadSearch.value = "Load search";
        buttonLoadSearch.classList.remove("disabled");

        return;
      }


      let responseJson;
      try {
        responseJson = await response.json();
      } catch (e) {
        displayError();
        return;
      }
      let posts = responseJson.posts;

      ++page;

      for (var indexPic = 0; indexPic < posts.length; ++indexPic)
      {
        // Skip if file isn't an image.
        if (
          posts[indexPic].file.ext !== "png" &&
          posts[indexPic].file.ext !== "jpg" &&
          posts[indexPic].file.ext !== "gif" &&
          posts[indexPic].file.ext !== "webm"&&
          posts[indexPic].file.ext !== "mp4"
        )
        {
          continue;
        }

        if (bUseMapDupCheck && mapPictures[posts[indexPic].file.md5])
        {
          continue;
        }

        var strPictureUrl = posts[indexPic].file.url;
        if (strPictureUrl === null)
        {
          // Fallback for globally blacklisted pictures.
          var strMd5 = posts[indexPic].file.md5;

          strPictureUrl = E621_IMAGES_URL + "data/";
          strPictureUrl += strMd5.substr(0,2) + "/";
          strPictureUrl += strMd5.substr(2,2) + "/";
          strPictureUrl += strMd5 + "." + posts[indexPic].file.ext;
        }

        // Filter out blacklisted pictures.
        if (PictureSourceManager.blacklistedPictures[strPictureUrl])
        {
          continue;
        }

        --numPics;
        PictureSourceManager.favImages.push(strPictureUrl);
        PictureSourceManager.arrImgIdByUrl[strPictureUrl] = posts[indexPic].id;

        if (bUseMapDupCheck)
        {
          mapPictures[posts[indexPic].file.md5] = 1;
        }

        if (numPics <= 0)
        {
          break;
        }
      }

      debugConsole.log(`inserted ${PictureSourceManager.favImages.length} pictures in favImages.`);
      document.getElementById("spanImageCount").textContent =
      `Pictures found: ${PictureSourceManager.favImages.length}`;

      if (posts.length == 0 || numPics <= 0 || page > AppConstants.E621_MAX_PAGES)
      {
        // All done, reenable buttons.
        buttonLoadSearch.removeAttribute("disabled");
        buttonLoadSearch.value = "Load search";
        buttonLoadSearch.classList.remove("disabled");

        if (favImages.length)
        {
          // Enable the "Display images" button if there are images to display.
          buttonDisplayImages.removeAttribute("disabled");
          buttonDisplayImages.classList.remove("disabled");
          CharacterManager.preloadEasterEggImage();
        }
        else
        {
          NotifMessage.displayError("No results found. Check tags spelling, blacklisted tags, and score threshold.");
        }

        return;
      }

      // Still some pics left to get, recurse.

      // Wait for 1 second before sending next request, to respect the server.
      setTimeout(sendRequest, AppConstants.E621_REQUEST_DELAY_MS);
    }

    sendRequest();
  },

  loadHydrusSearch: function () {
    var strSearchQuery = document.getElementById("textfieldHydrusSearchQuery").value.trim();
    var strTagsBlacklist = document.getElementById("textfieldHydrusTagsBlacklist").value.trim();
    var strApiKey = document.getElementById("textfieldHydrusApiKey").value.trim();
    var nPort = parseInt(document.getElementById("nbHydrusPort").value);
    var numPics = parseInt(document.getElementById("nbMaxPicNum").value);

    if (!strApiKey) {
      NotifMessage.displayError("Please enter your Hydrus API key.");
      return;
    }

    if (isNaN(nPort) || nPort < 1 || nPort > 65535) {
      NotifMessage.displayError("Please enter a valid port number.");
      return;
    }

    if (isNaN(numPics) || numPics <= 0) {
      NotifMessage.displayError("Please enter a valid number of pictures.");
      return;
    }

    if (numPics > AppConstants.E621_MAX_PICTURES) {
      numPics = AppConstants.E621_MAX_PICTURES;
    }

    // Clear in-place to preserve external references via the alias.
    PictureSourceManager.favImages.splice(0);
    document.getElementById("spanImageCount").textContent = `Pictures found: ${PictureSourceManager.favImages.length}`;

    let buttonDisplayImages = document.getElementById("buttonDisplayImages");
    buttonDisplayImages.setAttribute("disabled", "disabled");
    buttonDisplayImages.classList.add("disabled");

    let buttonLoadHydrusSearch = document.getElementById("buttonLoadHydrusSearch");
    buttonLoadHydrusSearch.setAttribute("disabled", "disabled");
    buttonLoadHydrusSearch.value = "Loading...";
    buttonLoadHydrusSearch.classList.add("disabled");

    if (strSearchQuery.toLowerCase().includes("lucario") && !strSearchQuery.toLowerCase().includes("-lucario")) {
      if (Math.random() <= 0.25) {
        let _packH = typeof charPackManager !== "undefined" ? charPackManager.activePackData : null;
        NotifMessage.displayCharText(
          _packH && _packH.dialog && _packH.dialog.easterEggComment
            ? _packH.dialog.easterEggComment
            : "Lucarios are pretty good, aren't they?",
        );
      }
    }

    PictureLoaderHydrus.getPictures(strSearchQuery, strTagsBlacklist, nPort, strApiKey, numPics, function (result) {
      buttonLoadHydrusSearch.removeAttribute("disabled");
      buttonLoadHydrusSearch.value = "Load Hydrus search";
      buttonLoadHydrusSearch.classList.remove("disabled");

      for (var i = 0; i < result.urls.length; ++i) {
        PictureSourceManager.favImages.push(result.urls[i]);
      }

      document.getElementById("spanImageCount").textContent =
        `Pictures found: ${PictureSourceManager.favImages.length}`;

      if (PictureSourceManager.favImages.length) {
        buttonDisplayImages.removeAttribute("disabled");
        buttonDisplayImages.classList.remove("disabled");
        CharacterManager.preloadEasterEggImage();
      }
    });
  },

  displayImages: function () {
    GameController.initExternalPicturesFavorites();
    ImageBrowser.start();
  },

  blacklistPicture: function (bool) {
    let check = true;
    let blacklistedIndex = false;
    let tempURL = State.tempURL;
    let count = [];
    let keys = Object.keys(ListManager.lists);

    if ((tempURL == null || tempURL == undefined || tempURL == "") && bool != true) {
      for (let i = 0; i < keys.length; ++i) {
        if (
          ListManager.lists[keys[i]][ImageManager.finalImages[ImageManager.curPictureIndex]] != null &&
          ListManager.lists[keys[i]][ImageManager.finalImages[ImageManager.curPictureIndex]] != undefined
        ) {
          count.push(keys[i]);
        }
      }

      let strMsg =
        count.length > 0
          ? "This image is present in lists. Blacklisting it will remove it from all lists.\r\n\r\nPresent in: " +
            count.join(", ")
          : "Confirm blacklisting?";

      let popup = new Popup(strMsg);

      if (!ProgressBarManager.isPaused) {
        onClickPause();
        State.notPuasedWhenBlacklisted = true;
      } else {
        State.notPuasedWhenBlacklisted = false;
      }

      popup.addOption("Confirm", () => {
        PictureSourceManager.blacklistPicture(true);
        if (State.notPuasedWhenBlacklisted) {
          onClickPause();
        }
      });
      popup.addOption("Cancel", () => {
        if (State.notPuasedWhenBlacklisted) {
          onClickPause();
        }
      });

      return;
    }

    if (ImageManager.curPictureIndex === -1 && !tempURL) {
      return;
    }

    for (let i = 0; i < ImageManager.finalImages.length; ++i) {
      if (ImageManager.finalImages[i] == tempURL) {
        check = false;
        blacklistedIndex = i;
        break;
      }
    }

    if (!check) {
      return;
    }

    var strImageURL;

    if (tempURL !== null && tempURL !== undefined && tempURL != "") {
      strImageURL = tempURL;
    } else {
      strImageURL = ImageManager.finalImages[ImageManager.curPictureIndex];
    }

    ImageManager.finalImages.splice(ImageManager.finalImages.indexOf(strImageURL), 1);
    PictureSourceManager.favImages.splice(PictureSourceManager.favImages.indexOf(strImageURL), 1);

    PictureSourceManager.blacklistedPictures[strImageURL] = {
      id: PictureSourceManager.arrImgIdByUrl[strImageURL],
      url: strImageURL,
    };

    if (!blacklistedIndex) {
      blacklistedIndex = ImageManager.curPictureIndex;
    }

    if (ImageManager.preloadedIndex > blacklistedIndex) {
      --ImageManager.preloadedIndex;
    } else if (ImageManager.preloadedIndex == blacklistedIndex) {
      ImageManager.preloadedIndex = -1;
    }

    if (ImageManager.prevPictureIndex > blacklistedIndex) {
      --ImageManager.prevPictureIndex;
    } else if (ImageManager.prevPictureIndex == blacklistedIndex) {
      ImageManager.prevPictureIndex = -1;
    }

    for (let i = 0; i < ImageManager.previousImages.length; ++i) {
      if (ImageManager.previousImages[i] > blacklistedIndex) {
        --ImageManager.previousImages[i];
      } else if (ImageManager.previousImages[i] == blacklistedIndex) {
        ImageManager.previousImages.splice(i, 1);
        --i;
      }
    }

    debugConsole.log(`Blacklisted ${strImageURL}`);

    for (let i = 0; i < keys.length; ++i) {
      if (ListManager.lists[keys[i]][strImageURL] != null && ListManager.lists[keys[i]][strImageURL] != undefined) {
        delete ListManager.lists[keys[i]][strImageURL];
      }
    }

    localStorage.setItem("blacklistedPicturesJSON", JSON.stringify(PictureSourceManager.blacklistedPictures));
    localStorage.setItem("listsLedger", JSON.stringify(ListManager.lists));

    if (gameListPictures[strImageURL] >= 1) {
      delete gameListPictures[strImageURL];
      document.getElementById("labelInputList").textContent =
        `Total Unique Pics: ${Object.keys(gameListPictures).length - 1}`;
    }

    RNGList.decrement(ImageManager.curPictureIndex);
    --ImageManager.curPictureIndex;

    onClickNext();
  },
};

// Backward-compat aliases — all external code reads/mutates these by name.
// These are reference aliases; they remain valid as long as we clear arrays
// in-place (via splice) rather than reassigning them.
var favImages = PictureSourceManager.favImages;
var arrImgIdByUrl = PictureSourceManager.arrImgIdByUrl;
var blacklistedPictures = PictureSourceManager.blacklistedPictures;
var mapHydrusMimeByUrl = PictureSourceManager.mapHydrusMimeByUrl;
