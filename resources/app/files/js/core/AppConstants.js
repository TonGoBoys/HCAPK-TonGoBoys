// =============================================================================
// Module conventions for this codebase
//
// Pattern: object-literal singleton
//   var MyModule = { method() {}, _privateState: null };
//   MyModule.method();
//
// Use this pattern for all new modules. It provides a clear namespace,
// avoids constructor/prototype complexity, and is consistent with all existing
// modules. "Private" members are prefixed with _ by convention.
//
// DOM access: prefer DOM.js getters over inline document.getElementById() for
// any element whose ID could plausibly change. Add new entries to DOM.js when
// you first reference an element from JS.
//
// Error handling: always pair async fetch() with a rejection handler:
//   fetch(url).then(onSuccess, onNetworkError)
// and wrap await response.json() in try/catch in case the response is not
// valid JSON.
// =============================================================================
"use strict";

var debugConsole = {
  enabled: false,
  quickTestMode: false,

  log: function (text) {
    if (debugConsole.enabled) console.log(text);
  },

  warn: function (text) {
    if (debugConsole.enabled) console.warn(text);
  },

  error: function (text) {
    console.error(text);
  },
};

const AppConstants = {
  VERSION: "1.4.6",
  USER_AGENT: "Heat Control/1.4.6 (by howling-strawberries on e621)",
  E621_URL: "https://e621.net/",
  E621_IMAGES_URL: "https://static1.e621.net/",
  EVENT_MOUSEDOWN: "ontouchstart" in window ? "touchstart" : "mousedown",
  EVENT_MOUSEUP: "ontouchstart" in window ? "touchend" : "mouseup",

  // E621 API limits
  E621_MAX_PICTURES: 6400,
  E621_MAX_PER_REQUEST: 320,
  E621_MAX_PAGES: 750,
  E621_REQUEST_DELAY_MS: 1000,

  // Input timings
  FAST_SWIPE_RESET_MS: 2000,
  FAST_SWIPE_THRESHOLD: 8,
  HOLDABLE_FIRE_DELAY_MS: 200,
  HOLDABLE_INTERVAL_MS: 50,

  // Game modes — the canonical list. Add a new mode here and it flows through the whole UI.
  GAME_MODES: ["Normal", "Advanced", "Slideshow"],
  GAME_MODE_CSS_CLASSES: {
    Normal: "gameModeNormal",
    Advanced: "gameModeAdvanced",
    Slideshow: "gameModeSlideshow",
  },
};
