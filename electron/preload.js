"use strict";

const { contextBridge, ipcRenderer } = require("electron");

/**
 * Superficie minima para a barra de titulo propria: a janela e frameless, entao
 * minimizar/maximizar/fechar precisam vir do processo main.
 *
 * O estado de maximizada fica cacheado aqui para o renderer poder le-lo de
 * forma sincrona (useSyncExternalStore) em vez de setar estado num efeito.
 * Comeca em false porque a janela sempre abre restaurada.
 */
let maximized = false;
const listeners = new Set();

ipcRenderer.on("window:maximize-changed", (_event, value) => {
  maximized = value;
  for (const listener of listeners) listener();
});

contextBridge.exposeInMainWorld("appWindow", {
  minimize: () => ipcRenderer.send("window:minimize"),
  toggleMaximize: () => ipcRenderer.send("window:toggle-maximize"),
  close: () => ipcRenderer.send("window:close"),
  getMaximized: () => maximized,
  subscribe: (callback) => {
    listeners.add(callback);
    return () => listeners.delete(callback);
  },
});
