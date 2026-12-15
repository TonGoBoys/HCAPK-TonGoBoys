// ImportExportHelper.js — shared scaffolding for import/export flows in the script subsystem.
// Composable by design: each function does one thing, so callers with custom logic
// (e.g. characterPacks.js's ZIP+image handling) can use only the parts they need.

var ImportExportHelper = {
  // Show a Popup with a name-entry input. Validates non-empty and that the trimmed
  // name is not in existingKeys. On valid input, calls onConfirm(name).
  // Returns { popup, nameInput } so callers can attach extra options or adjust focus.
  promptForName: function (message, defaultName, existingKeys, kindLabel, onConfirm) {
    let popup = new Popup(message);
    let nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.placeholder = kindLabel.charAt(0).toUpperCase() + kindLabel.slice(1) + " name";
    nameInput.value = defaultName || "";
    nameInput.style.cssText =
      "display:block; margin-top:8px; width:100%; background:#1a1a28; color:#ddd; border:1px solid #444; border-radius:3px; padding:4px 8px; box-sizing:border-box;";
    popup.divPopup.appendChild(nameInput);
    popup.addOption("Import", function () {
      let name = nameInput.value.trim();
      if (name === "") {
        NotifMessage.displayError("Please enter a name for the " + kindLabel + ".");
        return;
      }
      if (existingKeys && existingKeys.indexOf(name) !== -1) {
        NotifMessage.displayError("A " + kindLabel + " with that name already exists.");
        return;
      }
      onConfirm(name);
    });
    popup.addOption("Cancel", function () {});
    return { popup: popup, nameInput: nameInput };
  },

  // Read a File via FileReader, parse JSON, run validator, then call onParsed.
  // On parse failure: shows "Failed to parse {errorContext}." and aborts.
  // Validator emits its own error message (consistent with existing handlers).
  importJsonFromFile: function (file, validator, errorContext, onParsed) {
    let reader = new FileReader();
    reader.addEventListener("load", function (event) {
      let parsed;
      try {
        parsed = JSON.parse(event.target.result);
      } catch (e) {
        NotifMessage.displayError("Failed to parse " + errorContext + ".");
        return;
      }
      if (!validator(parsed)) return;
      onParsed(parsed);
    });
    reader.readAsText(file);
  },

  // Plain-JSON download: blob + temporary anchor + revokeObjectURL.
  exportJsonFile: function (filename, data) {
    let file = new File([JSON.stringify(data)], filename, { type: "application/json" });
    let link = document.createElement("a");
    let url = URL.createObjectURL(file);
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};
