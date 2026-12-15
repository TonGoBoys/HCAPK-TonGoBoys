var ImageManager = {
  imageContainer: null,
  imageContainerPreload: null,
  imageContainerCum: null,
  videoContainer: null,
  finalImages: [],
  preloadedIndex: -1,
  preloadCallback: null,
  preloadAttemptsLeft: 5,
  curPictureIndex: -1,
  prevPictureIndex: -1,
  previousImages: [],
  isVideoPlaying: false,
  videoHasPlayedOnce: false,
  videoPausedForStop: false,
  videoStartTime: 0,

  initialize: function (callback) {
    debugConsole.log("Initializing ImageManager");

    ImageManager.imageContainer = document.getElementById("imageDisplayed");
    ImageManager.imageContainerPreload = document.getElementById("imageDisplayed2");
    ImageManager.imageContainerCum = document.getElementById("imgDisplayedCum");
    ImageManager.videoContainer = document.getElementById("videoDisplayed");

    ImageManager.preloadCallback = callback;

    ImageManager.imageContainer.addEventListener("load", ImageManager.onImagePreload);
    ImageManager.imageContainer.addEventListener("error", ImageManager.onImagePreloadError);
    ImageManager.imageContainerPreload.addEventListener("load", ImageManager.onImagePreload);
    ImageManager.imageContainerPreload.addEventListener("error", ImageManager.onImagePreloadError);
    ImageManager.videoContainer.addEventListener("ended", ImageManager.onVideoEnded);

    ImageManager.preloadedIndex = -1;
    ImageManager.prevPictureIndex = -1;
    ImageManager.curPictureIndex = -1;
    ImageManager.isVideoPlaying = false;
    ImageManager.videoPausedForStop = false;

    ImageManager.imageContainer.removeAttribute("src");
    ImageManager.imageContainerPreload.removeAttribute("src");
    ImageManager.imageContainerCum.removeAttribute("src");
    ImageManager.videoContainer.src = "";
    ImageManager.videoContainer.style.setProperty("display", "none");

    ImageManager.imageContainer.style.removeProperty("display");
    ImageManager.imageContainerPreload.style.setProperty("display", "none");
    ImageManager.imageContainerCum.style.setProperty("display", "none");

    // Check if there is a cum picture loaded, prepare display if so.
    if (document.getElementById("imgCumPic").getAttribute("loadSuccess")) {
      ImageManager.imageContainerCum.src = document.getElementById("imgCumPic").src;
    }

    ImageManager.preloadNextImage();
  },

  isVideoUrl: function (url) {
    if (!url) return false;
    // Hydrus URLs have no extension — check the MIME type map populated during search.
    if (typeof mapHydrusMimeByUrl !== "undefined" && mapHydrusMimeByUrl[url]) {
      var mime = mapHydrusMimeByUrl[url];
      // Animated image formats must never be loaded into the video element;
      // some clients report them under video/ MIMEs which would break the
      // videoHasPlayedOnce system since they never fire the ended event.
      if (mime.indexOf("image/") === 0) return false;
      if (mime === "video/gif" || mime === "video/webp" || mime === "video/apng") return false;
      return mime.indexOf("video/") === 0;
    }
    // Fallback: extension check for e621 and other sources.
    var lower = url.toLowerCase();
    var q = lower.indexOf("?");
    var path = q >= 0 ? lower.substr(0, q) : lower;
    if (
      path.substr(path.length - 4) === ".gif" ||
      path.substr(path.length - 5) === ".webp" ||
      path.substr(path.length - 5) === ".apng"
    )
      return false;
    return path.substr(path.length - 5) === ".webm" || path.substr(path.length - 4) === ".mp4";
  },

  onImagePreload: function (event) {
    var evSrc = event.srcElement || event.target;

    debugConsole.log("Image has been preloaded: " + evSrc.src);
    ImageManager.preloadAttemptsLeft = 5;

    if (ImageManager.preloadCallback) {
      var callback = ImageManager.preloadCallback;
      ImageManager.preloadCallback = null;
      callback();
    }
  },

  onImagePreloadError: function (event) {
    var evSrc = event.srcElement || event.target;

    debugConsole.log("Error on load : " + evSrc.src);

    if (StringIndexOf(evSrc.src, "sample") != -1) {
      // try the non-sample version.
      var images = ImageManager.finalImages;
      evSrc.src = images[ImageManager.preloadedIndex];
      debugConsole.log("Sample not found, trying full URL: " + evSrc.src);
    } else {
      debugConsole.log("Image not found: " + evSrc.src + " ; Preloading next image.");

      --ImageManager.preloadAttemptsLeft;

      if (ImageManager.preloadAttemptsLeft) {
        ImageManager.preloadNextImage();
      } else {
        // Give up on preloading a picture, next loaded picture will be broken.
        // Reset counter so next preload can try a few times again.
        ImageManager.preloadAttemptsLeft = 5;
        if (ImageManager.preloadCallback) {
          var callback = ImageManager.preloadCallback;
          ImageManager.preloadCallback = null;
          callback();
        }
      }
    }
  },

  onVideoEnded: function () {
    ImageManager.videoHasPlayedOnce = true;
    // Manually loop so that ended fires on every completion; with the
    // native loop attribute Chromium suppresses the ended event, which
    // would prevent videoHasPlayedOnce from ever becoming true.
    if (ImageManager.isVideoPlaying) {
      ImageManager.videoContainer.currentTime = 0;
      ImageManager.videoContainer.play();
    }
  },

  preloadNextImage: function () {
    var images = ImageManager.finalImages;
    var numImages = images.length;
    var randImg = RNGList.getRand(images.length - 1);
    if (ImageManager.prevPictureIndex >= 0) {
      ImageManager.previousImages.push(ImageManager.prevPictureIndex);
    }
    ImageManager.prevPictureIndex = ImageManager.curPictureIndex;
    ImageManager.curPictureIndex = ImageManager.preloadedIndex;
    ImageManager.preloadedIndex = randImg;

    if (numImages > randImg) {
      debugConsole.log("Preloading picture " + randImg + ".");

      if (ImageManager.isVideoUrl(images[randImg])) {
        // Videos stream on demand — no img preloading needed; fire callback immediately.
        if (ImageManager.preloadCallback) {
          var callback = ImageManager.preloadCallback;
          ImageManager.preloadCallback = null;
          callback();
        }
      } else if (
        State.optionFastQuality &&
        images[randImg].substr(0, AppConstants.E621_IMAGES_URL.length) == AppConstants.E621_IMAGES_URL
      ) {
        var indexUrl = StringIndexOf(images[randImg], "data") + 5;
        ImageManager.imageContainerPreload.src =
          AppConstants.E621_IMAGES_URL + "data/sample/" + images[randImg].substr(indexUrl, 38) + ".jpg";
      } else {
        ImageManager.imageContainerPreload.src = images[randImg];
      }

      debugConsole.log("URL name: " + ImageManager.imageContainerPreload.src);
    } else {
      // No picture to preload, run the callback right away.
      if (ImageManager.preloadCallback) {
        var callback = ImageManager.preloadCallback;
        ImageManager.preloadCallback = null;
        callback();
      }
    }
  },

  displayNextImage: function () {
    var images = ImageManager.finalImages;
    var nextUrl = ImageManager.preloadedIndex < images.length ? images[ImageManager.preloadedIndex] : "";

    // Resolve which src to check for blacklist (videos won't have preload img src set).
    var blacklistKey = ImageManager.isVideoUrl(nextUrl) ? nextUrl : ImageManager.imageContainerPreload.src;

    if (
      (blacklistedPictures[blacklistKey] && !document.getElementById("rbPicUseList").checked) ||
      ImageManager.preloadedIndex >= ImageManager.finalImages.length
    ) {
      // The preloaded media is blacklisted — skip and re-preload.
      ImageManager.imageContainerPreload.removeAttribute("src");
      ImageManager.preloadNextImage();
    }

    if (nextUrl && ImageManager.isVideoUrl(nextUrl)) {
      // --- Video path ---
      ImageManager.imageContainerCum.style.setProperty("display", "none");
      ImageManager.imageContainer.style.setProperty("display", "none");
      ImageManager.imageContainerPreload.style.setProperty("display", "none");

      debugConsole.log("Displaying video " + ImageManager.preloadedIndex + ".");
      debugConsole.log("URL: " + nextUrl);

      // Advance history indices (same bookkeeping as the image path).
      // prevPictureIndex and curPictureIndex were already shifted in preloadNextImage,
      // so preloadedIndex is now effectively "current" — mirror what the image path does.

      ImageManager.videoContainer.src = nextUrl;
      ImageManager.videoContainer.loop = false;
      ImageManager.videoHasPlayedOnce = false;
      // GIFs and other animated image formats loop forever without firing the
      // ended event, so if one ends up here, mark it as played immediately.
      var _gifMime = typeof mapHydrusMimeByUrl !== "undefined" ? mapHydrusMimeByUrl[nextUrl] : null;
      if (_gifMime && _gifMime.indexOf("image/") === 0) {
        ImageManager.videoHasPlayedOnce = true;
      }
      var defaultVol = parseInt(document.getElementById("rangeDefaultVideoVolume").value);
      ImageManager.videoContainer.volume = defaultVol / 100.0;
      ImageManager.videoContainer.style.removeProperty("display");
      ImageManager.videoContainer.play();
      ImageManager.isVideoPlaying = true;
      var inGameSlider = document.getElementById("rangeInGameVideoVolume");
      inGameSlider.value = defaultVol;
      inGameSlider.style.removeProperty("display");
      ImageManager.videoStartTime = Date.now();

      // Preload the next item (likely an image) while the video plays.
      ImageManager.imageContainerPreload.removeAttribute("src");
      ImageManager.preloadNextImage();

      // Update "previous" button.
      if (ImageManager.prevPictureIndex !== -1) {
        document.getElementById("buttonSlideshowPrev").classList.remove("disabled");
        document.getElementById("buttonSlideshowPrev").removeAttribute("disabled");
      }

      // Update bookmark highlight.
      if (typeof ListManager.bookmarkedImages[ImageManager.finalImages[ImageManager.curPictureIndex]] == "object") {
        document.getElementById("buttonImageAddToListGameText").style.backgroundImage =
          "linear-gradient(rgb(4, 2, 4) 0px, rgb(61, 21, 100) 100%)";
      } else {
        document.getElementById("buttonImageAddToListGameText").style.backgroundImage = "";
      }

      // Show/hide "View on E621" button.
      if (nextUrl.substr(0, AppConstants.E621_IMAGES_URL.length) == AppConstants.E621_IMAGES_URL) {
        document.getElementById("buttonSlideshowView").style.removeProperty("display");
      } else {
        document.getElementById("buttonSlideshowView").style.setProperty("display", "none");
      }

      return;
    }

    // --- Image path ---
    // Hide video if it was visible.
    if (ImageManager.isVideoPlaying) {
      ImageManager.videoContainer.pause();
      ImageManager.videoContainer.style.setProperty("display", "none");
      ImageManager.isVideoPlaying = false;
    }
    ImageManager.videoPausedForStop = false;
    ImageManager.videoContainer.style.setProperty("display", "none");
    document.getElementById("rangeInGameVideoVolume").style.setProperty("display", "none");

    // Switch containers.
    var prevImage = ImageManager.imageContainer;
    ImageManager.imageContainer = ImageManager.imageContainerPreload;
    ImageManager.imageContainerPreload = prevImage;
    debugConsole.log("Displaying picture " + ImageManager.preloadedIndex + ".");
    debugConsole.log("URL name: " + ImageManager.imageContainer.src);

    ImageManager.imageContainerCum.style.setProperty("display", "none");
    ImageManager.imageContainerPreload.style.setProperty("display", "none");
    ImageManager.imageContainer.style.removeProperty("display");

    // Preload next.
    ImageManager.imageContainerPreload.removeAttribute("src");
    ImageManager.preloadNextImage();

    if (typeof ListManager.bookmarkedImages[ImageManager.finalImages[ImageManager.curPictureIndex]] == "object") {
      document.getElementById("buttonImageAddToListGameText").style.backgroundImage =
        "linear-gradient(rgb(4, 2, 4) 0px, rgb(61, 21, 100) 100%)";
    } else {
      document.getElementById("buttonImageAddToListGameText").style.backgroundImage = "";
    }

    if (ImageManager.prevPictureIndex !== -1) {
      document.getElementById("buttonSlideshowPrev").classList.remove("disabled");
      document.getElementById("buttonSlideshowPrev").removeAttribute("disabled");
    }

    if (
      ImageManager.imageContainer.src.substr(0, AppConstants.E621_IMAGES_URL.length) == AppConstants.E621_IMAGES_URL
    ) {
      document.getElementById("buttonSlideshowView").style.removeProperty("display");
    } else {
      document.getElementById("buttonSlideshowView").style.setProperty("display", "none");
    }
  },

  // Swap the easter egg URL into the visible container using the same
  // preload-and-swap pattern as a normal image advance. Bytes are typically
  // already warm via CharacterManager.preloadEasterEggImage so the load fires
  // synchronously from cache. Indices are intentionally not advanced because
  // the easter egg is not part of finalImages.
  displayEasterEgg: function (url, onShown) {
    var preload = ImageManager.imageContainerPreload;
    var done = false;
    var handler = function () {
      if (done) return;
      done = true;
      preload.removeEventListener("load", handler);

      if (ImageManager.isVideoPlaying) {
        ImageManager.videoContainer.pause();
        ImageManager.videoContainer.style.setProperty("display", "none");
        ImageManager.isVideoPlaying = false;
      }
      ImageManager.videoPausedForStop = false;
      ImageManager.videoContainer.style.setProperty("display", "none");
      document.getElementById("rangeInGameVideoVolume").style.setProperty("display", "none");

      var prevImage = ImageManager.imageContainer;
      ImageManager.imageContainer = ImageManager.imageContainerPreload;
      ImageManager.imageContainerPreload = prevImage;

      ImageManager.imageContainerCum.style.setProperty("display", "none");
      ImageManager.imageContainerPreload.style.setProperty("display", "none");
      ImageManager.imageContainer.style.removeProperty("display");

      if (onShown) onShown();

      ImageManager.imageContainerPreload.removeAttribute("src");
      ImageManager.preloadNextImage();
    };

    preload.addEventListener("load", handler);
    preload.src = url;
  },

  displayPrevImage: function () {
    if (this.previousImages.length < 1 && ImageManager.prevPictureIndex === -1) {
      return;
    }

    State.viewingPrevImage = true;

    var images = ImageManager.finalImages;
    var numImages = images.length;
    var randImg = ImageManager.prevPictureIndex;
    if (ImageManager.prevPictureIndex < 0) {
      randImg = ImageManager.previousImages.pop();
    }

    if (numImages <= randImg) {
      return;
    }

    RNGList.insert(ImageManager.preloadedIndex);
    RNGList.insert(ImageManager.curPictureIndex);

    ImageManager.preloadedIndex = randImg;

    ImageManager.prevPictureIndex = -1;
    ImageManager.curPictureIndex = -1;

    debugConsole.log("Preloading picture " + randImg + ".");

    if (
      State.optionFastQuality &&
      images[randImg].substr(0, AppConstants.E621_IMAGES_URL.length) == AppConstants.E621_IMAGES_URL
    ) {
      var indexUrl = StringIndexOf(images[randImg], "data") + 5;
      ImageManager.imageContainerPreload.src =
        AppConstants.E621_IMAGES_URL + "data/sample/" + images[randImg].substr(indexUrl, 38) + ".jpg";
    } else {
      ImageManager.imageContainerPreload.src = images[randImg];
    }

    debugConsole.log("URL name: " + ImageManager.imageContainerPreload.src);

    ImageManager.displayNextImage();

    if (this.previousImages.length < 1) {
      document.getElementById("buttonSlideshowPrev").classList.add("disabled");
      document.getElementById("buttonSlideshowPrev").setAttribute("disabled", "disabled");
    }
  },

  displayCumImage: function () {
    if (!ImageManager.imageContainerCum.src) {
      // No cum image set — let the video finish its first play before switching.
      if (ImageManager.isVideoPlaying && !ImageManager.videoHasPlayedOnce) {
        return;
      }
      ImageManager.displayNextImage();
      return;
    }

    // Cum image is set — it takes priority; stop any playing video immediately.
    if (ImageManager.isVideoPlaying) {
      ImageManager.videoContainer.pause();
      ImageManager.videoContainer.style.setProperty("display", "none");
      ImageManager.isVideoPlaying = false;
      ImageManager.videoPausedForStop = false;
      document.getElementById("rangeInGameVideoVolume").style.setProperty("display", "none");
    }

    ImageManager.imageContainer.style.setProperty("display", "none");
    ImageManager.imageContainerCum.style.removeProperty("display");

    debugConsole.log("Displaying cum pic: " + ImageManager.imageContainerCum.src);
  },

  stopCurrentVideo: function () {
    ImageManager.videoContainer.pause();
    ImageManager.videoContainer.style.setProperty("display", "none");
    // removeAttribute + load() fully releases the element from the OS media
    // session so keyboard media keys can't resume it after the session ends.
    ImageManager.videoContainer.removeAttribute("src");
    ImageManager.videoContainer.load();
    document.getElementById("rangeInGameVideoVolume").style.setProperty("display", "none");
    ImageManager.isVideoPlaying = false;
    ImageManager.videoHasPlayedOnce = false;
    ImageManager.videoPausedForStop = false;
  },

  // Stop a looped video so the next step can show new media. No-op if no video
  // is playing or the current video is still on its first play.
  stopVideoIfLooped: function () {
    if (ImageManager.isVideoPlaying && ImageManager.videoHasPlayedOnce) {
      ImageManager.stopCurrentVideo();
    }
  },

  pauseVideoForStop: function () {
    if (!ImageManager.isVideoPlaying) return;
    if (ImageManager.videoPausedForStop) return;
    ImageManager.videoContainer.pause();
    ImageManager.videoContainer.style.setProperty("display", "none");
    document.getElementById("rangeInGameVideoVolume").style.setProperty("display", "none");
    ImageManager.videoPausedForStop = true;
  },

  resumeVideoFromStop: function () {
    if (!ImageManager.videoPausedForStop) return;
    ImageManager.videoContainer.style.removeProperty("display");
    document.getElementById("rangeInGameVideoVolume").style.removeProperty("display");
    // Stay paused if the user paused the video by hand.
    if (!ImageManager.videoManuallyPaused) ImageManager.videoContainer.play();
    ImageManager.videoPausedForStop = false;
  },

  displayNoImage: function () {
    ImageManager.stopCurrentVideo();

    ImageManager.imageContainerCum.style.setProperty("display", "none");
    ImageManager.imageContainer.removeAttribute("src");
    ImageManager.imageContainer.style.setProperty("display", "none");
  },

  openCurPicturePage: function () {
    if (ImageManager.curPictureIndex === -1) {
      return;
    }

    let imgUrl;

    if (ImageManager.isVideoPlaying) {
      imgUrl = ImageManager.videoContainer.src;
    } else {
      // Find which container is currently displayed.
      let imageContainer = ImageManager.imageContainer;

      if (imageContainer.style.getPropertyValue("display") === "none") {
        imageContainer = ImageManager.imageContainerPreload;
      }

      imgUrl = imageContainer.src;
    }

    if (imgUrl.substr(0, AppConstants.E621_IMAGES_URL.length) !== AppConstants.E621_IMAGES_URL) {
      // This is not an e6 picture, don't do anything.
      return;
    }

    if (!arrImgIdByUrl[imgUrl]) {
      NotifMessage.displayError(`Error: ID not found for image: ${imgUrl}`);
      return;
    }

    var imgPageUrl = AppConstants.E621_URL + "posts/" + arrImgIdByUrl[imgUrl];

    window.open(imgPageUrl, "_blank");
  },
};
