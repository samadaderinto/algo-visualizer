import { normalizeProblemUrl } from '@shared/problemReference';
import { app, BrowserWindow, shell } from 'electron';
import path from 'node:path';
import { registerIpcHandlers } from './ipc';
import { createFileVisualizationRepository } from './storage';

if (process.env['ALGO_VIS_USER_DATA_DIR'] !== undefined) {
  app.setPath('userData', process.env['ALGO_VIS_USER_DATA_DIR']);
}

function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 980,
    minHeight: 680,
    title: 'Algo Visualizer',
    backgroundColor: '#0b0b0c',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }: Electron.HandlerDetails): Electron.WindowOpenHandlerResponse => {
    const target: string | null = normalizeProblemUrl(url);
    if (target) {
      void shell.openExternal(target).catch((error: unknown): void => {
        console.warn('Could not open the question URL.', error);
      });
    }
    return { action: 'deny' };
  });

  const devUrl: string | undefined = process.env['VITE_DEV_SERVER_URL'];
  if (devUrl !== undefined && devUrl.length > 0) {
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  return win;
}

app.whenReady().then(() => {
  const storageDir: string =
    process.env['ALGO_VIS_STORAGE_DIR'] ??
    path.join(app.getPath('userData'), 'visualizations');

  const repo = createFileVisualizationRepository(storageDir);
  registerIpcHandlers(repo);
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
