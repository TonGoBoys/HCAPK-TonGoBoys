Object.assign(charPackHTML, {
  initializeCharPackMenu: function () {
    // Unhide and rename the existing Customize Trainer button
    let trainerBtn = document.getElementById("buttonEditTrainer");
    if (trainerBtn) {
      trainerBtn.value = "Character Packs";
      trainerBtn.id = "buttonEditCharPacks";
      let parentDiv = trainerBtn.closest(".form-group");
      if (parentDiv) {
        parentDiv.style.removeProperty("display");
        // Insert status row above
        let statusRow = document.createElement("div");
        statusRow.className = "form-group";
        statusRow.innerHTML =
          '<label class="col-sm-4 control-label">Active pack</label><div class="col-sm-8"><span id="spanActiveCharPack">Lucario</span></div>';
        parentDiv.parentNode.insertBefore(statusRow, parentDiv);
      }
    }

    // Build the menu overlay
    let menu = document.createElement("div");
    menu.id = "charPackMenu";
    menu.style.display = "none";
    document.body.appendChild(menu);

    menu.innerHTML = `
<div id="cpViewList">
  <div class="mm-header">
    <h2 class="mm-title">Character Packs</h2>
    <input type="button" id="cpBtnBack" value="Back to Game">
  </div>
  <div class="mm-action-bar">
    <input type="button" id="cpBtnImport" value="Import Pack (.zip)">
    <input type="file" id="cpFileInput" accept=".zip" style="display:none">
    <input type="button" id="cpBtnNew" value="New Pack">
  </div>
  <div class="mm-list-container">
    <table class="mm-table" id="cpPackTable">
      <thead>
        <tr>
          <th style="width:30%">Name</th>
          <th style="width:20%">Genders</th>
          <th style="width:12%">Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody id="cpPackTableBody"></tbody>
    </table>
    <div id="cpEmptyState" class="mm-empty-state" style="display:none">No custom packs yet. Import a file or create a new pack.</div>
  </div>
</div>
<div id="cpViewEditor" style="display:none">
  <div class="mm-header">
    <input type="text" id="cpInputPackName" placeholder="Pack name" style="background:#1a1a2a;border:1px solid #333;color:#ddd;padding:5px 8px;border-radius:3px;font-size:14px;width:220px;">
    <div class="mm-header-actions">
      <span id="cpValidationMsg" class="mm-validation-msg"></span>
      <input type="button" id="cpBtnSave" value="Save Pack">
      <input type="button" id="cpBtnCancel" value="Cancel">
    </div>
  </div>
  <div class="mm-tab-bar" id="cpTabBar">
    <button class="mm-tab mm-tab--active" data-tab="general">General</button>
    <button class="mm-tab" data-tab="images_male">Images (Male)</button>
    <button class="mm-tab" data-tab="images_female">Images (Female)</button>
    <button class="mm-tab" data-tab="dialog">Dialog</button>
    <button class="mm-tab" data-tab="search">Custom Search</button>
  </div>
  <div class="cp-editor-body" id="cpEditorBody">
    <div class="cp-tab-content cp-tab-content--active" id="cpTab_general"></div>
    <div class="cp-tab-content" id="cpTab_images_male"></div>
    <div class="cp-tab-content" id="cpTab_images_female"></div>
    <div class="cp-tab-content" id="cpTab_dialog"></div>
    <div class="cp-tab-content" id="cpTab_search"></div>
  </div>
</div>`;
  },

  showListView: function () {
    document.getElementById("cpViewList").style.removeProperty("display");
    document.getElementById("cpViewEditor").style.display = "none";
  },

  addPackRow: function (key) {
    let tbody = document.getElementById("cpPackTableBody");
    let row = charPackHTML._buildPackRow(key);
    tbody.appendChild(row);
  },

  _buildPackRow: function (key) {
    let pack = charPackManager.packList[key];
    let isDefault = key === "Lucario";
    let isActive = key === charPackManager.enabledPackName;

    let genders = pack && pack.data && pack.data.genders ? pack.data.genders : [];
    let genderText = genders.length === 2 ? "Both" : genders[0] === "male" ? "Male only" : "Female only";

    let row = document.createElement("tr");
    row.setAttribute("data-pack-key", key);
    row.className = isActive ? "mm-script-row mm-script-row--active" : "mm-script-row";

    let tdName = document.createElement("td");
    tdName.textContent = key;

    let tdGender = document.createElement("td");
    tdGender.textContent = genderText;

    let tdStatus = document.createElement("td");
    let badge = document.createElement("span");
    badge.className = "mm-status-badge " + (isActive ? "mm-status--active" : "mm-status--inactive");
    badge.textContent = isActive ? "Active" : "Inactive";
    tdStatus.appendChild(badge);

    let tdActions = document.createElement("td");
    tdActions.className = "mm-cell-actions";

    let btnEnable = document.createElement("input");
    btnEnable.type = "button";
    btnEnable.value = isActive ? "Disable" : "Enable";
    btnEnable.addEventListener(
      "click",
      (function (k) {
        return function () {
          charPackManager.enablePack(k);
        };
      })(key),
    );
    tdActions.appendChild(btnEnable);

    if (!isDefault) {
      let btnEdit = document.createElement("input");
      btnEdit.type = "button";
      btnEdit.value = "Edit";
      btnEdit.addEventListener(
        "click",
        (function (k) {
          return function () {
            charPackHTML.beginEditPack(k);
          };
        })(key),
      );
      tdActions.appendChild(btnEdit);
    }

    let btnCopy = document.createElement("input");
    btnCopy.type = "button";
    btnCopy.value = "Copy";
    btnCopy.addEventListener(
      "click",
      (function (k) {
        return function () {
          charPackManager.copyPack(k);
        };
      })(key),
    );
    tdActions.appendChild(btnCopy);

    let btnExport = document.createElement("input");
    btnExport.type = "button";
    btnExport.value = "Export";
    btnExport.addEventListener(
      "click",
      (function (k) {
        return function () {
          charPackManager.exportPack(k);
        };
      })(key),
    );
    tdActions.appendChild(btnExport);

    if (!isDefault) {
      let btnDelete = document.createElement("input");
      btnDelete.type = "button";
      btnDelete.value = "Delete";
      btnDelete.addEventListener(
        "click",
        (function (k) {
          return function () {
            charPackManager.deletePack(k);
          };
        })(key),
      );
      tdActions.appendChild(btnDelete);
    }

    row.appendChild(tdName);
    row.appendChild(tdGender);
    row.appendChild(tdStatus);
    row.appendChild(tdActions);

    return row;
  },

  _refreshPackRowStatus: function (key) {
    let existing = document.querySelector(`tr[data-pack-key="${CSS.escape(key)}"]`);
    if (!existing) return;
    existing.replaceWith(charPackHTML._buildPackRow(key));
  },

  refreshPackList: function () {
    let tbody = document.getElementById("cpPackTableBody");
    tbody.innerHTML = "";
    // Lucario first, then rest alphabetically
    let keys = Object.keys(charPackManager.packList)
      .filter((k) => k !== "Lucario")
      .sort();
    ["Lucario", ...keys].forEach(function (k) {
      if (charPackManager.packList[k]) {
        tbody.appendChild(charPackHTML._buildPackRow(k));
      }
    });
    charPackHTML._updateEmptyState();
  },

  _updateEmptyState: function () {
    let keys = Object.keys(charPackManager.packList);
    let emptyState = document.getElementById("cpEmptyState");
    // Only show empty state if there are no custom packs (Lucario doesn't count as "custom")
    if (emptyState) emptyState.style.display = keys.length <= 1 ? "" : "none";
  },

  updateGenderButtonVisibility: function () {
    let pack = charPackManager.activePackData;
    let btnMale = document.getElementById("buttonSetCharMale");
    let btnFemale = document.getElementById("buttonSetCharFemale");
    if (!btnMale || !btnFemale) return;
    if (!pack) {
      btnMale.style.removeProperty("display");
      btnFemale.style.removeProperty("display");
      return;
    }
    let hasMale = pack.genders && pack.genders.includes("male");
    let hasFemale = pack.genders && pack.genders.includes("female");
    btnMale.style.display = hasMale ? "" : "none";
    btnFemale.style.display = hasFemale ? "" : "none";
  },

  updatePackStatusDisplay: function () {
    let span = document.getElementById("spanActiveCharPack");
    if (span) span.textContent = charPackManager.enabledPackName || "None";
  },

  _showMenu: function () {
    document.getElementById("charPackMenu").style.display = "flex";
    document.body.style.overflow = "hidden";
    charPackHTML.showListView();
    charPackHTML.refreshPackList();
  },

  _hideMenu: function () {
    document.getElementById("charPackMenu").style.display = "none";
    document.body.style.removeProperty("overflow");
  },
});
