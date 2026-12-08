import { contextBridge, ipcRenderer } from 'electron'

type DisplayMode = 'monitor' | 'duplicate' | 'extend'

const api = {
  setDisplayMode: (mode: DisplayMode): Promise<void> => ipcRenderer.invoke('display:set-mode', mode)
}

contextBridge.exposeInMainWorld('api', api)
