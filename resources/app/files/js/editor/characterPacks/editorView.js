Object.assign(charPackHTML, {
  editingKey: null,
  tempImages: { male: {}, female: {} },

  showEditorView: function () {
    document.getElementById("cpViewList").style.display = "none";
    document.getElementById("cpViewEditor").style.removeProperty("display");
    charPackHTML._buildEditorTabs();
    charPackHTML._activateTab("general");
  },

  _buildEditorTabs: function () {
    charPackHTML._buildGeneralTab();
    charPackHTML._buildImageTab("male");
    charPackHTML._buildImageTab("female");
    charPackHTML._buildDialogTab();
    charPackHTML._buildSearchTab();
  },

  _buildGeneralTab: function () {
    let pack = charPackHTML._getTempPackData();
    let tab = document.getElementById("cpTab_general");
    tab.innerHTML = `
<div class="cp-form-group" style="margin-top:8px">
  <span class="cp-form-label">Genders available</span>
  <label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#ddd;">
    <input type="checkbox" id="cpCbMale" ${(pack.genders || []).includes("male") ? "checked" : ""}> Male
  </label>
  <label style="display:flex;align-items:center;gap:6px;cursor:pointer;color:#ddd;margin-left:16px;">
    <input type="checkbox" id="cpCbFemale" ${(pack.genders || []).includes("female") ? "checked" : ""}> Female
  </label>
</div>
<div class="cp-form-group">
  <span class="cp-form-label">Male character name</span>
  <input type="text" id="cpInputMaleName" class="cp-form-input" value="${_esc(pack.name && pack.name.male ? pack.name.male : "")}" placeholder="e.g. Lucas">
</div>
<div class="cp-form-group">
  <span class="cp-form-label">Female character name</span>
  <input type="text" id="cpInputFemaleName" class="cp-form-input" value="${_esc(pack.name && pack.name.female ? pack.name.female : "")}" placeholder="e.g. Lucia">
</div>`;
  },

  _buildImageTab: function (gender) {
    let tab = document.getElementById(`cpTab_images_${gender}`);
    let slots = [
      { key: "intro", label: "Intro / Menu" },
      { key: "head_fap", label: "Fap expression" },
      { key: "head_fap2", label: "Fap 2 expression" },
      { key: "head_deny", label: "Deny expression" },
      { key: "head_cum", label: "Cum expression" },
      { key: "head_pause", label: "Pause expression" },
    ];

    let html = `<p style="color:#888;font-size:12px;margin:8px 0 14px;">Leave blank to use the default Lucario images.</p>`;
    slots.forEach(function (s) {
      let current = (charPackHTML.tempImages[gender] && charPackHTML.tempImages[gender][s.key]) || null;
      let previewSrc = current || "files/assets/img/" + (gender === "male" ? "intro_Lucas.png" : "intro_Lucia.png");
      // Use a real fallback preview for each slot
      if (!current) {
        let fallbackName = gender === "male" ? "Lucas" : "Lucia";
        previewSrc =
          s.key === "intro"
            ? `files/assets/img/intro_${fallbackName}.png`
            : `files/assets/img/${s.key}_${fallbackName}.png`;
      }
      html += `
<div class="cp-img-slot" data-gender="${gender}" data-slot="${s.key}">
  <span class="cp-img-label">${s.label}</span>
  <img class="cp-img-preview" id="cpPreview_${gender}_${s.key}" src="${previewSrc}" onerror="this.src='files/assets/img/iconMale.png'">
  <div class="cp-img-actions">
    <input type="button" value="Upload image" data-gender="${gender}" data-slot="${s.key}" class="cp-upload-btn">
    ${current ? `<input type="button" value="Clear" data-gender="${gender}" data-slot="${s.key}" class="cp-clear-btn">` : ""}
  </div>
</div>`;
    });
    tab.innerHTML = html;

    // Wire upload buttons
    tab.querySelectorAll(".cp-upload-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        let g = btn.getAttribute("data-gender");
        let sl = btn.getAttribute("data-slot");
        let fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.addEventListener("change", function () {
          if (!fileInput.files[0]) return;
          let reader = new FileReader();
          reader.onload = function (e) {
            if (!charPackHTML.tempImages[g]) charPackHTML.tempImages[g] = {};
            charPackHTML.tempImages[g][sl] = e.target.result;
            document.getElementById(`cpPreview_${g}_${sl}`).src = e.target.result;
            if (charPackHTML._dirtyTracker) charPackHTML._dirtyTracker.mark();
            // Re-render to show Clear button
            charPackHTML._buildImageTab(g);
          };
          reader.readAsDataURL(fileInput.files[0]);
        });
        fileInput.click();
      });
    });

    // Wire clear buttons
    tab.querySelectorAll(".cp-clear-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        let g = btn.getAttribute("data-gender");
        let sl = btn.getAttribute("data-slot");
        if (charPackHTML.tempImages[g]) charPackHTML.tempImages[g][sl] = null;
        if (charPackHTML._dirtyTracker) charPackHTML._dirtyTracker.mark();
        charPackHTML._buildImageTab(g);
      });
    });
  },

  _buildDialogTab: function () {
    let pack = charPackHTML._getTempPackData();
    let d = pack.dialog || {};
    let msgs = Array.isArray(d.easterEggMessages) ? d.easterEggMessages : ["", "", ""];
    let tab = document.getElementById("cpTab_dialog");
    tab.innerHTML = `
<div class="cp-section-title">Gender Switch Messages</div>
<div class="cp-form-group">
  <span class="cp-form-label">Switch to male</span>
  <input type="text" id="cpDialogSwitchMale" class="cp-form-input" value="${_esc(d.switchToMale || "")}" placeholder="Message when switching to male">
</div>
<div class="cp-form-group">
  <span class="cp-form-label">Switch to female</span>
  <input type="text" id="cpDialogSwitchFemale" class="cp-form-input" value="${_esc(d.switchToFemale || "")}" placeholder="Message when switching to female">
</div>
<div class="cp-section-title">Enabled Message</div>
<div class="cp-form-group">
  <span class="cp-form-label">On pack enable</span>
  <input type="text" id="cpDialogEnabled" class="cp-form-input" value="${_esc(d.enabledMessage || "")}" placeholder="Shown when this pack is activated (optional)">
</div>
<div class="cp-section-title">Easter Egg Skip Messages</div>
<p style="color:#888;font-size:12px;margin:0 0 10px;">Shown (one at random) when the player skips images rapidly.</p>
<div class="cp-form-group">
  <span class="cp-form-label">Message 1</span>
  <input type="text" id="cpDialogEgg1" class="cp-form-input" value="${_esc(msgs[0] || "")}" placeholder="Skip easter egg message 1">
</div>
<div class="cp-form-group">
  <span class="cp-form-label">Message 2</span>
  <input type="text" id="cpDialogEgg2" class="cp-form-input" value="${_esc(msgs[1] || "")}" placeholder="Skip easter egg message 2">
</div>
<div class="cp-form-group">
  <span class="cp-form-label">Message 3</span>
  <input type="text" id="cpDialogEgg3" class="cp-form-input" value="${_esc(msgs[2] || "")}" placeholder="Skip easter egg message 3">
</div>
<div class="cp-section-title">Easter Egg Search Comment</div>
<div class="cp-form-group">
  <span class="cp-form-label">Comment</span>
  <input type="text" id="cpDialogEggComment" class="cp-form-input" value="${_esc(d.easterEggComment || "")}" placeholder="Said when a lucario appears in search results">
</div>`;
  },

  _buildSearchTab: function () {
    let pack = charPackHTML._getTempPackData();
    let cs = pack.customSearch || {
      e621: { enabled: false, tags: "", blacklist: "" },
      hydrus: { enabled: false, tags: "", blacklist: "" },
    };
    let e = cs.e621 || {};
    let h = cs.hydrus || {};
    let tab = document.getElementById("cpTab_search");
    tab.innerHTML = `
<p style="color:#888;font-size:12px;margin:8px 0 14px;">When enabled, these tags replace the default Lucario search used for the skip easter egg image. Does not affect the main picture search.</p>
<div class="cp-search-group">
  <div class="cp-search-header">
    <input type="checkbox" id="cpSearchE621Enable" ${e.enabled ? "checked" : ""}>
    <label for="cpSearchE621Enable" style="cursor:pointer">E621 search override</label>
  </div>
  <div class="cp-search-fields ${e.enabled ? "cp-search-fields--visible" : ""}" id="cpSearchE621Fields">
    <div class="cp-form-group">
      <span class="cp-form-label">Tags</span>
      <input type="text" id="cpSearchE621Tags" class="cp-form-input" value="${_esc(e.tags || "")}" placeholder="e.g. canine solo explicit">
    </div>
    <div class="cp-form-group">
      <span class="cp-form-label">Blacklist</span>
      <input type="text" id="cpSearchE621Blacklist" class="cp-form-input" value="${_esc(e.blacklist || "")}" placeholder="e.g. human gore">
    </div>
  </div>
</div>
<div class="cp-search-group">
  <div class="cp-search-header">
    <input type="checkbox" id="cpSearchHydrusEnable" ${h.enabled ? "checked" : ""}>
    <label for="cpSearchHydrusEnable" style="cursor:pointer">Hydrus search override</label>
  </div>
  <div class="cp-search-fields ${h.enabled ? "cp-search-fields--visible" : ""}" id="cpSearchHydrusFields">
    <div class="cp-form-group">
      <span class="cp-form-label">Tags</span>
      <input type="text" id="cpSearchHydrusTags" class="cp-form-input" value="${_esc(h.tags || "")}" placeholder="e.g. canine solo">
    </div>
    <div class="cp-form-group">
      <span class="cp-form-label">Blacklist</span>
      <input type="text" id="cpSearchHydrusBlacklist" class="cp-form-input" value="${_esc(h.blacklist || "")}" placeholder="e.g. human">
    </div>
  </div>
</div>`;

    document.getElementById("cpSearchE621Enable").addEventListener("change", function () {
      document.getElementById("cpSearchE621Fields").classList.toggle("cp-search-fields--visible", this.checked);
    });
    document.getElementById("cpSearchHydrusEnable").addEventListener("change", function () {
      document.getElementById("cpSearchHydrusFields").classList.toggle("cp-search-fields--visible", this.checked);
    });
  },

  _getTempPackData: function () {
    return charPackHTML._tempPack || {};
  },

  _activateTab: function (tabId) {
    document.querySelectorAll("#cpTabBar .mm-tab").forEach(function (btn) {
      btn.classList.toggle("mm-tab--active", btn.getAttribute("data-tab") === tabId);
    });
    document.querySelectorAll(".cp-tab-content").forEach(function (div) {
      div.classList.toggle("cp-tab-content--active", div.id === "cpTab_" + tabId);
    });
  },

  beginNewPack: function () {
    charPackHTML.editingKey = null;
    charPackHTML._tempPack = JSON.parse(JSON.stringify(DEFAULT_CHARACTER_PACK.data));
    charPackHTML._tempPack.name = { male: "", female: "" };
    charPackHTML._tempPack.dialog.enabledMessage = "";
    charPackHTML.tempImages = { male: {}, female: {} };
    DOM.cpInputPackName.value = "";
    charPackHTML.showEditorView();
    if (charPackHTML._dirtyTracker) charPackHTML._dirtyTracker.reset();
  },

  beginEditPack: function (key) {
    let pack = charPackManager.packList[key];
    if (!pack) return;
    charPackHTML.editingKey = key;
    charPackHTML._tempPack = JSON.parse(JSON.stringify(pack.data));
    // Populate tempImages from pack data
    charPackHTML.tempImages = { male: {}, female: {} };
    ["male", "female"].forEach(function (g) {
      if (pack.data.images && pack.data.images[g]) {
        Object.assign(charPackHTML.tempImages[g], pack.data.images[g]);
      }
    });
    DOM.cpInputPackName.value = key;
    charPackHTML.showEditorView();
    if (charPackHTML._dirtyTracker) charPackHTML._dirtyTracker.reset();
  },

  _setValidationMsg: function (msg) {
    let el = document.getElementById("cpValidationMsg");
    if (el) el.textContent = msg;
  },
});
