// ESLint flat config. Singletons are loaded as <script> tags in index.html;
// declare each as a known global so no-undef catches typos in their names.
const globals = require("globals");

const appGlobals = {
  // External libraries (loaded before our code)
  Buttplug: "readonly",
  JSZip: "readonly",
  cordova: "readonly",
  require: "readonly",

  // Constants and DOM registry
  AppConstants: "readonly",
  DOM: "readonly",
  StorageVersion: "readonly",

  // UI primitives
  HoldableButton: "readonly",
  NotifMessage: "readonly",
  Popup: "readonly",
  ImportExportHelper: "readonly",
  RangeControl: "readonly",
  RNGHat: "readonly",
  RNGList: "readonly",
  SwipeDetection: "readonly",
  TimeTracker: "readonly",

  // Runtime state
  State: "writable",
  AppState: "readonly",
  ButtplugConnection: "readonly",
  FlashManager: "readonly",
  Visuals: "readonly",
  ProgressBarManager: "readonly",

  // Media
  PictureLoaderHydrus: "readonly",
  PictureSourceManager: "readonly",
  CharacterManager: "readonly",
  LocalFolderManager: "readonly",
  ImageManager: "readonly",

  // Lists and browser
  ListManager: "readonly",
  ImageBrowser: "readonly",

  // Game modes and orchestrators
  GameModeNormal: "readonly",
  GameModeAdvanced: "readonly",
  GameModeSlideshow: "readonly",
  GameController: "readonly",
  Settings: "readonly",

  // Menu handlers
  MenuEventHandlers: "readonly",
  MenuHandlersBrowser: "readonly",
  MenuHandlersButtplug: "readonly",
  MenuHandlersGame: "readonly",
  MenuHandlersSettings: "readonly",
  ExposedSettings: "readonly",

  // Editor subsystem (editorCommon + scriptEditor + chainData + chainDiagram + chainEditor/ folder)
  WEIGHT_TABS: "readonly",
  addEditorHelpButtons: "readonly",
  compareForSort: "readonly",
  updateSortIndicators: "readonly",
  updateWeightPercents: "readonly",
  buildMsgRow: "readonly",
  wireSortHeaders: "readonly",
  scriptEditor: "readonly",
  scriptHTML: "writable",
  chainManager: "readonly",
  chainHTML: "writable",
  charPackManager: "readonly",
  charPackHTML: "writable",
  DEFAULT_CLASSIC_CHAIN: "readonly",
  DEFAULT_FAST_SLOW_CHAIN: "readonly",
  DEFAULT_EDGE_LEVELS_CHAIN: "readonly",
  initializeChainList: "readonly",

  // main.js helpers and lifecycle flags
  isPageLoaded: "writable",
  onReady: "readonly",
  getRandInInterval: "readonly",
  getRandInteger: "readonly",
  StringIndexOf: "readonly",
  getMessageCopy: "readonly",

  // LocalFolderContent data file
  LocalFolderContent: "readonly",

  // Debug helper used in some files
  debugConsole: "readonly",
};

module.exports = [
  {
    files: ["files/**/*.js"],
    ignores: ["files/lib/**"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        ...globals.browser,
        ...appGlobals,
      },
    },
    rules: {
      "no-undef": "error",
      "no-redeclare": ["error", { builtinGlobals: false }],
      "no-unused-vars": ["warn", { args: "none", varsIgnorePattern: "^_" }],
    },
  },
];
