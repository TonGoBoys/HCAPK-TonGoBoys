Object.assign(chainHTML, {
  _editingChainKey: null,
  _tempChain: null,
  _tempScript: null,
  _editingScriptIdx: null,
  _transModalTr: null,
  _transModalTab: null,
  _transModalEntries: null,
  _diagramPanX: 0,
  _diagramPanY: 0,
  _diagramScale: 1.0,
  _sortCol: null,
  _sortDir: null,
  _activeChainTab: "scripts",

  _escapeAttr: function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  _exposeToggleHTML: function (key, exposed) {
    let e = exposed || {};
    let checked = e.enabled ? " checked" : "";
    return `<label class="cm-expose-toggle"><input type="checkbox" id="cmExpose_${key}"${checked}> Expose to player</label>`;
  },

  _exposeFieldsHTML: function (key, exposed) {
    let e = exposed || {};
    let hidden = e.enabled ? "" : ' style="display:none"';
    let title = chainHTML._escapeAttr(e.title);
    let help = chainHTML._escapeAttr(e.help);
    return `<div id="cmExposeFields_${key}" class="cm-expose-fields"${hidden}>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Setting Title</div>
    <div class="cm-settings-controls">
      <input type="text" id="cmExposeTitle_${key}" class="mm-input mm-input-msg" value="${title}">
    </div>
  </div>
  <div class="cm-settings-group">
    <div class="cm-settings-label">Setting Help</div>
    <div class="cm-settings-controls">
      <textarea id="cmExposeHelp_${key}" class="mm-input mm-input-msg" rows="3">${help}</textarea>
    </div>
  </div>
</div>`;
  },

  _wireExposeBlock: function (key) {
    let cb = document.getElementById("cmExpose_" + key);
    let fields = document.getElementById("cmExposeFields_" + key);
    if (cb && fields) {
      cb.addEventListener("change", function () {
        fields.style.display = this.checked ? "" : "none";
      });
    }
  },

  _readExposeBlock: function (key) {
    let cb = document.getElementById("cmExpose_" + key);
    if (!cb) return { enabled: false, title: "", help: "" };
    let titleEl = document.getElementById("cmExposeTitle_" + key);
    let helpEl = document.getElementById("cmExposeHelp_" + key);
    return {
      enabled: !!cb.checked,
      title: titleEl ? titleEl.value : "",
      help: helpEl ? helpEl.value : "",
    };
  },

  _settingsSectionHTML: function (opts) {
    // opts: { title, helpId, exposeKey, exposed, bodyHTML }
    // exposeKey/exposed are optional (sections without an expose toggle).
    // helpId is optional (sections without a help button).
    let helpBtn = opts.helpId ? ` <input type="button" id="${opts.helpId}" class="helpButton" value="?"/>` : "";
    let header;
    if (opts.exposeKey) {
      header = `
  <div class="cm-settings-section-header">
    <div class="cm-settings-section-title">${opts.title}${helpBtn}</div>
    ${chainHTML._exposeToggleHTML(opts.exposeKey, opts.exposed)}
  </div>
  ${chainHTML._exposeFieldsHTML(opts.exposeKey, opts.exposed)}`;
    } else {
      header = `
  <div class="cm-settings-section-title">${opts.title}${helpBtn}</div>`;
    }
    return `
<div class="cm-settings-section">${header}
  ${opts.bodyHTML}
</div>`;
  },
});
