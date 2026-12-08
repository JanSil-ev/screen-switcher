import { app, BrowserWindow, ipcMain, Menu, screen } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync } from 'node:fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { execFile } from 'node:child_process'

type DisplayMode = 'monitor' | 'duplicate' | 'extend'

const displayArgs: Record<DisplayMode, string> = {
  monitor: '/internal',
  duplicate: '/clone',
  extend: '/extend'
}

function readPinned(file: string): boolean {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))?.pinned === true
  } catch {
    return false
  }
}

function createWindow(): void {
  const placementFile = join(app.getPath('userData'), 'widget-placement.json')
  let pinned = readPinned(placementFile)
  const display = screen.getPrimaryDisplay()
  const width = Math.min(200, display.bounds.width - 24)
  const height = 62
  const x = Math.round(display.bounds.x + (display.bounds.width - width) / 2)
  const y = display.bounds.y

  const mainWindow = new BrowserWindow({
    x,
    y,
    width,
    height,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  const savePinned = (): void => {
    try {
      writeFileSync(placementFile, JSON.stringify({ pinned }))
    } catch (error) {
      console.error('Could not save widget pin state', error)
    }
  }

  const keepOnScreen = (bounds = mainWindow.getBounds()): void => {
    const { workArea } = screen.getDisplayMatching(bounds)
    const x = Math.max(workArea.x, Math.min(bounds.x, workArea.x + workArea.width - bounds.width))
    const y = Math.max(workArea.y, Math.min(bounds.y, workArea.y + workArea.height - bounds.height))
    const [currentX, currentY] = mainWindow.getPosition()
    if (x !== currentX || y !== currentY) {
      mainWindow.setPosition(x, y)
    }
  }
  const keepVisible = (): void => keepOnScreen()

  mainWindow.setMovable(!pinned)
  screen.on('display-removed', keepVisible)
  screen.on('display-metrics-changed', keepVisible)
  mainWindow.on('closed', () => {
    screen.off('display-removed', keepVisible)
    screen.off('display-metrics-changed', keepVisible)
  })

  mainWindow.webContents.on('context-menu', () => {
    Menu.buildFromTemplate([
      {
        label: 'Закрепить позицию',
        type: 'checkbox',
        checked: pinned,
        click: () => {
          pinned = !pinned
          mainWindow.setMovable(!pinned)
          savePinned()
        }
      },
      { type: 'separator' },
      { label: 'Закрыть виджет', click: () => mainWindow.close() }
    ]).popup({ window: mainWindow })
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.showInactive()
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')
  ipcMain.handle('display:set-mode', (_event, mode: unknown) => {
    if (process.platform !== 'win32') {
      throw new Error('Переключение экранов доступно только в Windows')
    }

    if (typeof mode !== 'string' || !Object.prototype.hasOwnProperty.call(displayArgs, mode)) {
      throw new Error('Неизвестный режим экрана')
    }

    const executable = join(process.env.WINDIR ?? 'C:\\Windows', 'System32', 'DisplaySwitch.exe')
    const argument = displayArgs[mode as DisplayMode]

    return new Promise<void>((resolve, reject) => {
      execFile(executable, [argument], (error) => {
        if (error) reject(error)
        else resolve()
      })
    })
  })
  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
