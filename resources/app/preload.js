const { contextBridge: contextBridge, ipcRenderer: ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronApi", {
  showDialog: (e) => ipcRenderer.invoke("showDialog", e),
  loadFolderContent: (e) => ipcRenderer.invoke("loadFolderContent", e),
});
