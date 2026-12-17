/** Ponte mínima e segura entre a interface e o processo principal. */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('jdi', {
  load: () => ipcRenderer.invoke('jdi:load'),
  save: (data) => ipcRenderer.invoke('jdi:save', data),
  saveSync: (data) => ipcRenderer.sendSync('jdi:saveSync', data),
  exportBackup: (payload) => ipcRenderer.invoke('jdi:export', payload),
  importBackup: () => ipcRenderer.invoke('jdi:import'),
  openDataFolder: () => ipcRenderer.invoke('jdi:openDataFolder'),
  alarm: (title, body) => ipcRenderer.invoke('jdi:alarm', { title, body }),
});
