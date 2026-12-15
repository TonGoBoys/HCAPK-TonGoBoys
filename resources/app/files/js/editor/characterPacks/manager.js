var charPackHTML = {};

var charPackManager = {
  packList: {},
  enabledPackName: null,
  activePackData: null,
  _isInitializing: false,

  enablePack: function (key) {
    let prev = charPackManager.enabledPackName;

    if (key === charPackManager.enabledPackName) {
      // Toggle off — revert to Lucario unless this IS Lucario
      if (key === "Lucario") return;
      charPackManager.enabledPackName = "Lucario";
      charPackManager.activePackData = charPackManager.packList["Lucario"].data;
    } else {
      charPackManager.enabledPackName = key;
      charPackManager.activePackData = charPackManager.packList[key].data;
    }

    localStorage.setItem("enabledCharacterPack", JSON.stringify(charPackManager.enabledPackName));

    CharacterManager.clearEasterEggCache();

    // Enforce gender: if current strCharName doesn't match any gender in new pack, switch to first
    let pack = charPackManager.activePackData;
    let currentGender = charPackManager._genderFromCharName(CharacterManager.strCharName, pack);
    if (!currentGender) {
      currentGender = pack.genders[0];
      let newName = pack.name[currentGender];
      if (newName) CharacterManager.strCharName = newName;
    }

    CharacterManager.applyActivePack(!charPackManager._isInitializing);

    charPackHTML.updateGenderButtonVisibility();
    charPackHTML.updatePackStatusDisplay();
    if (prev && document.querySelector(`tr[data-pack-key="${CSS.escape(prev)}"]`)) {
      charPackHTML._refreshPackRowStatus(prev);
    }
    if (document.querySelector(`tr[data-pack-key="${CSS.escape(charPackManager.enabledPackName)}"]`)) {
      charPackHTML._refreshPackRowStatus(charPackManager.enabledPackName);
    }
  },

  getActiveGender: function () {
    let pack = charPackManager.activePackData;
    if (!pack) {
      return CharacterManager.strCharName === "Lucas" ? "male" : "female";
    }
    let g = charPackManager._genderFromCharName(CharacterManager.strCharName, pack);
    return g || pack.genders[0];
  },

  _genderFromCharName: function (charName, pack) {
    if (!pack || !pack.name) return null;
    for (let g of ["male", "female"]) {
      if (pack.name[g] === charName && pack.genders.includes(g)) return g;
    }
    return null;
  },

  getImageSrc: function (gender, slot) {
    let pack = charPackManager.activePackData;
    if (
      pack &&
      pack.images &&
      pack.images[gender] &&
      pack.images[gender][slot] !== undefined &&
      pack.images[gender][slot] !== null
    ) {
      return pack.images[gender][slot];
    }
    // Filesystem fallback
    let charName = gender === "male" ? "Lucas" : "Lucia";
    if (slot === "intro") return `files/assets/img/intro_${charName}.png`;
    return `files/assets/img/${slot}_${charName}.png`;
  },

  deletePack: function (key) {
    if (key === "Lucario") return;
    let pack = charPackManager.packList[key];
    if (!pack) return;
    let popup = new Popup(`Are you sure you want to delete "${key}"?`);
    popup.addOption("Delete", function () {
      delete charPackManager.packList[key];
      localStorage.setItem("characterLedger", JSON.stringify(charPackManager.packList));
      if (charPackManager.enabledPackName === key) {
        charPackManager.enablePack("Lucario");
      }
      let row = document.querySelector(`tr[data-pack-key="${CSS.escape(key)}"]`);
      if (row) row.remove();
      charPackHTML._updateEmptyState();
      NotifMessage.display(`Deleted "${key}".`);
    });
    popup.addOption("Cancel", function () {});
  },

  copyPack: function (key) {
    let pack = charPackManager.packList[key];
    if (!pack) return;
    let defaultName = key + " (copy)";
    let popup = new Popup(`Enter a name for the copy of "${key}":`);
    let nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.value = defaultName;
    nameInput.style.cssText =
      "width:100%;margin-top:8px;background:#1a1a2a;border:1px solid #333;color:#ddd;padding:5px 8px;border-radius:3px;box-sizing:border-box;";
    popup.divPopup.appendChild(nameInput);
    popup.addOption("Copy", function () {
      let name = nameInput.value.trim();
      if (!name) {
        NotifMessage.displayError("Please enter a name.");
        return;
      }
      if (charPackManager.packList[name]) {
        NotifMessage.displayError(`A pack named "${name}" already exists.`);
        return;
      }
      let clone = JSON.parse(JSON.stringify(pack));
      charPackManager.packList[name] = clone;
      localStorage.setItem("characterLedger", JSON.stringify(charPackManager.packList));
      charPackHTML.addPackRow(name);
      charPackHTML._updateEmptyState();
      NotifMessage.display(`Created "${name}".`);
    });
    popup.addOption("Cancel");
    nameInput.focus();
    nameInput.select();
  },

  exportPack: function (key) {
    let pack = charPackManager.packList[key];
    if (!pack) return;

    if (typeof JSZip === "undefined") {
      NotifMessage.displayError("JSZip not loaded - cannot export. Please ensure jszip.min.js is present.");
      return;
    }

    let zip = new JSZip();
    let exportData = JSON.parse(JSON.stringify(pack));
    zip.file("character.json", JSON.stringify(exportData, null, 2));

    let slots = ["intro", "head_fap", "head_fap2", "head_deny", "head_cum", "head_pause"];
    ["male", "female"].forEach(function (gender) {
      if (!pack.data.images[gender]) return;
      slots.forEach(function (slot) {
        let b64 = pack.data.images[gender][slot];
        if (b64 && typeof b64 === "string" && b64.startsWith("data:")) {
          let commaIdx = b64.indexOf(",");
          let header = b64.substring(0, commaIdx);
          let mime = header.match(/:(.*?);/);
          let ext = mime ? mime[1].split("/")[1] : "png";
          zip.file(`images/${gender}/${slot}.${ext}`, b64.substring(commaIdx + 1), { base64: true });
        }
      });
    });

    zip.generateAsync({ type: "blob" }).then(function (blob) {
      let url = URL.createObjectURL(blob);
      let a = document.createElement("a");
      a.href = url;
      a.download = key + ".zip";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  },

  importPackFromZip: function (file) {
    if (typeof JSZip === "undefined") {
      NotifMessage.displayError("JSZip not loaded - cannot import.");
      return;
    }

    JSZip.loadAsync(file).then(
      function (zip) {
        let jsonFile = zip.file("character.json");
        if (!jsonFile) {
          NotifMessage.displayError("Invalid pack: missing character.json.");
          return;
        }
        jsonFile.async("string").then(function (jsonStr) {
          let parsed;
          try {
            parsed = JSON.parse(jsonStr);
          } catch (e) {
            NotifMessage.displayError("Failed to parse character.json.");
            return;
          }

          if (!charPackManager._validatePackJson(parsed)) {
            NotifMessage.displayError("Invalid character pack format.");
            return;
          }

          let defaultName = file.name.replace(/\.zip$/i, "");
          let existingKeys = Object.keys(charPackManager.packList).concat(["Lucario"]);
          let { nameInput } = ImportExportHelper.promptForName(
            "Enter a name for the imported pack:",
            defaultName,
            existingKeys,
            "pack",
            function (name) {
              charPackManager.packList[name] = parsed;
              localStorage.setItem("characterLedger", JSON.stringify(charPackManager.packList));
              charPackHTML.addPackRow(name);
              charPackHTML._updateEmptyState();
              NotifMessage.display(`Imported "${name}" successfully.`);
            },
          );
          nameInput.focus();
          nameInput.select();
        });
      },
      function () {
        NotifMessage.displayError("Failed to read the ZIP file.");
      },
    );
  },

  _validatePackJson: function (obj) {
    if (!obj || obj.type !== "character") return false;
    let d = obj.data;
    if (!d) return false;
    if (!Array.isArray(d.genders) || d.genders.length === 0) return false;
    if (!d.name || typeof d.name !== "object") return false;
    if (!d.images || typeof d.images !== "object") return false;
    if (!d.dialog || typeof d.dialog !== "object") return false;
    return true;
  },

  savePack: function () {
    let name = DOM.cpInputPackName.value.trim();
    if (!name) {
      charPackHTML._setValidationMsg("Pack name is required.");
      return;
    }
    if (name === "Lucario") {
      charPackHTML._setValidationMsg('Cannot use the name "Lucario".');
      return;
    }
    let editingKey = charPackHTML.editingKey;
    if (charPackManager.packList[name] && name !== editingKey) {
      charPackHTML._setValidationMsg(`A pack named "${name}" already exists.`);
      return;
    }

    let hasMale = document.getElementById("cpCbMale").checked;
    let hasFemale = document.getElementById("cpCbFemale").checked;
    if (!hasMale && !hasFemale) {
      charPackHTML._setValidationMsg("At least one gender must be selected.");
      return;
    }

    let maleName = document.getElementById("cpInputMaleName").value.trim();
    let femaleName = document.getElementById("cpInputFemaleName").value.trim();
    if (hasMale && !maleName) {
      charPackHTML._setValidationMsg("Male character name is required.");
      return;
    }
    if (hasFemale && !femaleName) {
      charPackHTML._setValidationMsg("Female character name is required.");
      return;
    }

    let eggMsg1 = document.getElementById("cpDialogEgg1").value.trim();
    let eggMsg2 = document.getElementById("cpDialogEgg2").value.trim();
    let eggMsg3 = document.getElementById("cpDialogEgg3").value.trim();
    let eggComment = document.getElementById("cpDialogEggComment").value.trim();
    if (!eggComment) {
      charPackHTML._setValidationMsg("Easter egg comment is required.");
      return;
    }

    let e621Enabled = document.getElementById("cpSearchE621Enable").checked;
    let hydrusEnabled = document.getElementById("cpSearchHydrusEnable").checked;
    if (e621Enabled && !document.getElementById("cpSearchE621Tags").value.trim()) {
      charPackHTML._setValidationMsg("E621 custom search tags are required when override is enabled.");
      return;
    }
    if (hydrusEnabled && !document.getElementById("cpSearchHydrusTags").value.trim()) {
      charPackHTML._setValidationMsg("Hydrus custom search tags are required when override is enabled.");
      return;
    }

    charPackHTML._setValidationMsg("");

    let genders = [];
    if (hasMale) genders.push("male");
    if (hasFemale) genders.push("female");

    let packData = {
      type: "character",
      data: {
        genders: genders,
        name: {},
        images: { male: {}, female: {} },
        dialog: {
          switchToMale: document.getElementById("cpDialogSwitchMale").value,
          switchToFemale: document.getElementById("cpDialogSwitchFemale").value,
          easterEggMessages: [eggMsg1, eggMsg2, eggMsg3].filter(Boolean),
          easterEggComment: eggComment,
          enabledMessage: document.getElementById("cpDialogEnabled").value,
        },
        customSearch: {
          e621: {
            enabled: e621Enabled,
            tags: document.getElementById("cpSearchE621Tags").value.trim(),
            blacklist: document.getElementById("cpSearchE621Blacklist").value.trim(),
          },
          hydrus: {
            enabled: hydrusEnabled,
            tags: document.getElementById("cpSearchHydrusTags").value.trim(),
            blacklist: document.getElementById("cpSearchHydrusBlacklist").value.trim(),
          },
        },
      },
    };

    if (hasMale) packData.data.name.male = maleName;
    if (hasFemale) packData.data.name.female = femaleName;

    let slots = ["intro", "head_fap", "head_fap2", "head_deny", "head_cum", "head_pause"];
    slots.forEach(function (slot) {
      packData.data.images.male[slot] = charPackHTML.tempImages.male[slot] || null;
      packData.data.images.female[slot] = charPackHTML.tempImages.female[slot] || null;
    });

    // Remove unused gender image objects
    if (!hasMale) delete packData.data.images.male;
    if (!hasFemale) delete packData.data.images.female;

    if (editingKey && editingKey !== name) {
      delete charPackManager.packList[editingKey];
      let oldRow = document.querySelector(`tr[data-pack-key="${CSS.escape(editingKey)}"]`);
      if (oldRow) oldRow.remove();
      if (charPackManager.enabledPackName === editingKey) {
        charPackManager.enabledPackName = name;
        localStorage.setItem("enabledCharacterPack", JSON.stringify(name));
      }
    }

    charPackManager.packList[name] = packData;
    localStorage.setItem("characterLedger", JSON.stringify(charPackManager.packList));

    if (charPackManager.enabledPackName === name || charPackManager.enabledPackName === editingKey) {
      charPackManager.activePackData = packData.data;
      CharacterManager.applyActivePack(false);
      charPackHTML.updateGenderButtonVisibility();
    }

    let existingRow = document.querySelector(`tr[data-pack-key="${CSS.escape(name)}"]`);
    if (existingRow) {
      existingRow.replaceWith(charPackHTML._buildPackRow(name));
    } else {
      charPackHTML.addPackRow(name);
    }

    charPackHTML._updateEmptyState();
    charPackHTML.showListView();
    NotifMessage.display(`Saved "${name}".`);
  },
};
