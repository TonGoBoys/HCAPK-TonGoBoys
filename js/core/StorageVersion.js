// StorageVersion.js - localStorage schema migration helper.
//
// Each ledger (scriptLedger, chainLedger, characterLedger, ...) gets a
// companion version key (e.g. scriptLedgerVersion). On load, callers pass
// their migration chain; the runner applies pending steps in order and
// stamps the version. Migration step bodies must be idempotent so they are
// safe to re-run on already-migrated data.
var StorageVersion = {
  migrate: function (versionKey, latestVersion, migrations) {
    let raw = localStorage.getItem(versionKey);
    let current = raw === null ? 0 : parseInt(raw);
    for (let m of migrations) {
      if (m.from === current) {
        m.run();
        current = m.to;
      }
    }
    localStorage.setItem(versionKey, String(latestVersion));
  },

  stamp: function (versionKey, version) {
    localStorage.setItem(versionKey, String(version));
  },
};
