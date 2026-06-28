const { contextBridge, ipcRenderer, shell } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    minimizeWindow: () => ipcRenderer.send('minimize-window'),
    closeWindow: () => ipcRenderer.send('close-window'),
    launchGame: (username) => ipcRenderer.send('launch-game', username),
    loginPlayer: (email, password) => ipcRenderer.invoke('login-player', email, password),
    getCurrentUser: () => ipcRenderer.invoke('get-current-user'),
    getSettings: () => ipcRenderer.invoke('get-settings'),
    saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
    openExternal: (url) => shell.openExternal(url),
    pingServer: () => ipcRenderer.invoke('ping-server'),
    onUpdateStatus: (callback) => ipcRenderer.on('update-status', (event, text) => callback(text)),
    onSyncProgress: (callback) => ipcRenderer.on('sync-progress', (event, percent) => callback(percent)),
    onLaunchSuccess: (callback) => ipcRenderer.on('launch-success', (event, status) => callback(status)),
    onLaunchError: (callback) => ipcRenderer.on('launch-error', (event, error) => callback(error)),
    onAuthSuccess: (callback) => ipcRenderer.on('auth-success', (event, [accessToken, refreshToken]) => callback(accessToken, refreshToken)),
    onDeepLink: (callback) => ipcRenderer.on('deeplink-url', (event, url) => callback(url))
});
