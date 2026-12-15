const DEFAULT_CHARACTER_PACK = {
  type: "character",
  data: {
    genders: ["male", "female"],
    name: { male: "Lucas", female: "Lucia" },
    images: {
      male: { intro: null, head_fap: null, head_fap2: null, head_deny: null, head_cum: null, head_pause: null },
      female: { intro: null, head_fap: null, head_fap2: null, head_deny: null, head_cum: null, head_pause: null },
    },
    dialog: {
      switchToMale: 'I\'ll be your "daddy" today ;3',
      switchToFemale: 'I\'ll be your "mommy" today ;3',
      easterEggMessages: [
        "You didn't like any of those? Maybe you'd rather look at me?",
        "I see you skipping... How about a nice Lucario, instead?",
        "You might want to rethink your searches. Here, have this!",
      ],
      easterEggComment: "Lucarios are pretty good, aren't they?",
      enabledMessage: "",
    },
    customSearch: {
      e621: { enabled: false, tags: "", blacklist: "" },
      hydrus: { enabled: false, tags: "", blacklist: "" },
    },
  },
};

function _esc(str) {
  return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
