const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow () {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(__dirname, 'icon.ico'), // لو عندك أيقونة للبرنامج حطها في الفولدر باسم icon.ico
    webPreferences: {
      nodeIntegration: true
    }
  });

  // خلي البرنامج يفتح صفحة الداشبورد الرئيسية أو صفحة تسجيل الدخول
  win.loadFile('dashboard.html'); 
  
  // شيل القائمة العلوية بتاعت المتصفح عشان يبان كأنه برنامج حقيقي
  win.setMenuBarVisibility(false);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});