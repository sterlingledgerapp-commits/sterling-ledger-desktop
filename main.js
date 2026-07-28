const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

// The live web app, same one every browser user hits — this window is just
// a native frame around it, not a bundled copy. That's what makes ordinary
// content updates (bug fixes, features in index.html) instant for everyone
// regardless of desktop or browser, with nothing to rebuild or republish
// here — only changes to this shell itself (icon, window behavior, an
// Electron version bump) ever need a new installer.
const APP_URL = 'https://sterling-ledger-96ecd.web.app';

let mainWindow;

function createWindow(){
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 720,
    minHeight: 560,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    title: 'Sterling Ledger',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // No File/Edit/View/Window/Help bar — none of that applies to a
  // single-page webapp wrapper, and autoHideMenuBar above still leaves it
  // reachable via Alt if ever needed.
  Menu.setApplicationMenu(null);

  mainWindow.loadURL(APP_URL);

  // Any link the app opens in a new tab (window.open, target="_blank" — the
  // WhatsApp Web share fallback, the "get a key" WhatsApp link, the app-link
  // on statements) would otherwise spawn a second bare, cookie-less Electron
  // window with no browser chrome — meaning a fresh WhatsApp Web QR login
  // every time. Sending it to the person's actual default browser instead
  // means it lands somewhere they're likely already signed in.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
  createWindow();

  // Check once on launch, then every 4 hours while running — this only
  // ever finds something on the rare occasions the SHELL itself changed;
  // day-to-day app updates need no update check at all, see APP_URL above.
  autoUpdater.checkForUpdates().catch(err => {
    console.error('Update check failed:', err && err.message);
  });
  setInterval(() => {
    autoUpdater.checkForUpdates().catch(() => {});
  }, 4 * 60 * 60 * 1000);

  app.on('activate', () => {
    if(BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if(process.platform !== 'darwin') app.quit();
});

// Downloads silently in the background; only interrupts with a dialog once
// there's actually something ready to apply, and lets the person choose
// when — never force-restarts mid-work.
autoUpdater.autoDownload = true;
autoUpdater.autoInstallOnAppQuit = true;

autoUpdater.on('update-downloaded', (info) => {
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'Update ready',
    message: `Sterling Ledger ${info.version} has been downloaded.`,
    detail: 'Restart now to apply it, or it will install automatically the next time you close the app.',
    buttons: ['Restart now', 'Later'],
    defaultId: 0,
    cancelId: 1
  }).then(({ response }) => {
    if(response === 0) autoUpdater.quitAndInstall();
  });
});

autoUpdater.on('error', (err) => {
  // Never fatal — the app keeps running on whatever version it already
  // has. Most common cause: antivirus/SmartScreen holding an unsigned
  // download, or no internet right now.
  console.error('Auto-update error:', err && err.message);
});
