// DOM.js — central registry of DOM element references.
//
// Add a getter here when JS code needs to reference an element by ID.
// Updating an element's ID then only requires a change in this one file.
// Existing files still use document.getElementById() directly — migrate them
// here opportunistically as they are edited.
var DOM = {
  // Game controls (in-game overlay)
  get divGameControls() {
    return document.getElementById("divGameControls");
  },
  get buttonSlideshowPause() {
    return document.getElementById("buttonSlideshowPause");
  },
  get buttonSlideshowNext() {
    return document.getElementById("buttonSlideshowNext");
  },
  get buttonSlideshowPrev() {
    return document.getElementById("buttonSlideshowPrev");
  },
  get buttonSlideshowView() {
    return document.getElementById("buttonSlideshowView");
  },
  get buttonSlideshowBackToMenu() {
    return document.getElementById("buttonSlideshowBackToMenu");
  },
  get buttonBlacklistPicture() {
    return document.getElementById("buttonBlacklistPicture");
  },
  get buttonImageAddToListGameText() {
    return document.getElementById("buttonImageAddToListGameText");
  },

  // Notification overlay
  get divNotificationContainer() {
    return document.getElementById("divNotificationContainer");
  },

  // Page shell
  get divLoading() {
    return document.getElementById("divLoading");
  },
  get mainwrapper() {
    return document.getElementById("mainwrapper");
  },
  get divVersion() {
    return document.getElementById("divVersion");
  },

  // Chain editor (chainManager)
  get chainDiagram() {
    return document.getElementById("chainDiagram");
  },
  get cmChainTableBody() {
    return document.getElementById("cmChainTableBody");
  },
  get cmDiagramResizer() {
    return document.getElementById("cmDiagramResizer");
  },
  get cmEdgeCumChancesBody() {
    return document.getElementById("cmEdgeCumChancesBody");
  },
  get cmEmptyState() {
    return document.getElementById("cmEmptyState");
  },
  get cmFileInput() {
    return document.getElementById("cmFileInput");
  },
  get cmScriptTabBar() {
    return document.getElementById("cmScriptTabBar");
  },
  get cmScriptTabSettings() {
    return document.getElementById("cmScriptTabSettings");
  },
  get cmSeqBiasA() {
    return document.getElementById("cmSeqBiasA");
  },
  get cmSeqMaxRepeats() {
    return document.getElementById("cmSeqMaxRepeats");
  },
  get cmSeqMinRepeats() {
    return document.getElementById("cmSeqMinRepeats");
  },
  get cmSetBiasA() {
    return document.getElementById("cmSetBiasA");
  },
  get cmSetCumChance() {
    return document.getElementById("cmSetCumChance");
  },
  get cmSetCumChanceMinus() {
    return document.getElementById("cmSetCumChanceMinus");
  },
  get cmSetCumChancePlus() {
    return document.getElementById("cmSetCumChancePlus");
  },
  get cmSetCumChanceVal() {
    return document.getElementById("cmSetCumChanceVal");
  },
  get cmSetMaxTime() {
    return document.getElementById("cmSetMaxTime");
  },
  get cmSetMinTime() {
    return document.getElementById("cmSetMinTime");
  },
  get cmSetStopChance() {
    return document.getElementById("cmSetStopChance");
  },
  get cmTransModal() {
    return document.getElementById("cmTransModal");
  },
  get cmViewEditor() {
    return document.getElementById("cmViewEditor");
  },
  get cmViewScriptEditor() {
    return document.getElementById("cmViewScriptEditor");
  },

  // Script editor (scriptEditor)
  get mmEmptyState() {
    return document.getElementById("mmEmptyState");
  },
  get mmFileInput() {
    return document.getElementById("mmFileInput");
  },
  get mmInputScriptName() {
    return document.getElementById("mmInputScriptName");
  },
  get mmMsgTableBody() {
    return document.getElementById("mmMsgTableBody");
  },
  get mmScriptTableBody() {
    return document.getElementById("mmScriptTableBody");
  },

  // Character packs (characterPacks)
  get cpInputPackName() {
    return document.getElementById("cpInputPackName");
  },
};
