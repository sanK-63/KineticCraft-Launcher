const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const net = require('net');
const { Client, Authenticator } = require('minecraft-launcher-core');
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://enlcsziwdihbxtlvqxvv.supabase.co';
const supabaseKey = 'sb_publishable_QaAR-8mGn76W2qxzyucSOA_kKqDFsC0';
const supabase = createClient(supabaseUrl, supabaseKey);

// Обработчик для открытия внешних ссылок
ipcMain.on('open-external-url', (event, url) => {
    console.log("Открываю URL:", url);
    shell.openExternal(url);
});

// Прямой пинг сервера + получение игроков
ipcMain.handle('ping-server', async () => {
    try {
        // Используем API mcsrvstat для получения информации о сервере
        const response = await axios.get('https://api.mcsrvstat.us/3/92.47.224.152:25565', {
            timeout: 5000
        });
        
        const data = response.data;
        return {
            online: data.online || false,
            players: data.players || { online: 0, max: 100, list: [] },
            version: data.version || 'unknown',
            motd: data.motd?.html || ''
        };
    } catch (err) {
        console.log('Server ping error:', err.message);
        return { online: false, players: { online: 0, max: 100, list: [] } };
    }
});

// Блокировка одного экземпляра
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  // Регистрируем протокол
  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient('kinetic-launcher', process.execPath, [path.resolve(process.argv[1])]);
    }
  } else {
    app.setAsDefaultProtocolClient('kinetic-launcher');
  }

  // Слушаем переход по ссылке (Windows)
  app.on('second-instance', (event, commandLine) => {
    console.log("Прилетела команда:", commandLine);
    
    const url = commandLine.find(arg => arg && arg.startsWith('kinetic-launcher://'));
    if (url) {
      console.log("Прилетела ссылка:", url);
      try {
        const urlObj = new URL(url);
        const access_token = urlObj.searchParams.get('access_token');
        const refresh_token = urlObj.searchParams.get('refresh_token');
        console.log("Токены:", access_token, refresh_token);
        
        // Используем функцию для отправки
        if (mainWindow) {
          if (mainWindow.isMinimized()) mainWindow.restore();
          mainWindow.focus();
          mainWindow.webContents.send('deeplink-url', url);
        }
        sendTokenToRenderer(access_token, refresh_token);
        
      } catch (e) {
        console.error('Ошибка парсинга URL:', e);
      }
    }
  });
}

// Обработка протокола - отправка токена
let pendingProtocolUrl = null;

function sendTokenToRenderer(accessToken, refreshToken) {
    console.log("Пытаемся отправить токен в renderer...", accessToken, refreshToken);
    if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send('auth-success', [accessToken, refreshToken]);
        console.log("Токены отправлены в renderer!");
    } else {
        console.log("Окно не готово, сохраняем токены");
        pendingProtocolUrl = { accessToken, refreshToken };
    }
}

function handleProtocolUrl(url) {
  if (url && url.includes('kinetic-launcher://')) {
    console.log("Получен протокол:", url);
    try {
      const urlObj = new URL(url);
      const access_token = urlObj.searchParams.get('access_token');
      const refresh_token = urlObj.searchParams.get('refresh_token');
      console.log("Токены из URL:", access_token, refresh_token);
      
      if (access_token) {
        sendTokenToRenderer(access_token, refresh_token);
      }
    } catch (e) {
      console.error('Ошибка парсинга URL:', e);
    }
  }
}

// Проверяем при старте приложения
const initialUrl = process.argv.find(arg => arg && arg.includes('kinetic-launcher://'));
if (initialUrl) {
    console.log("Найден URL при старте:", initialUrl);
    app.whenReady().then(() => {
        setTimeout(() => handleProtocolUrl(initialUrl), 1000);
    });
}

// Обработка протокола при старте (macOS)
app.on('open-url', (event, url) => {
  event.preventDefault();
  handleProtocolUrl(url);
});

// Обработка протокола при старте (Windows) - проверяем аргументы
const protocolUrl = process.argv.find(arg => arg && arg.startsWith('kinetic-launcher://'));
if (protocolUrl) {
  app.whenReady().then(() => {
    setTimeout(() => handleProtocolUrl(protocolUrl), 1000);
  });
}

let mainWindow;
let currentUser = null;
const launcher = new Client();

async function loginPlayer(email, password) {
    console.log("loginPlayer called with:", email);
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            console.error("Supabase error:", error.message);
            return { success: false, message: error.message };
        }

        if (!data.user) {
            return { success: false, message: "No user data" };
        }

        console.log("User logged in:", data.user.id);

        const { data: profile, error: pError } = await supabase
            .from('profiles')
            .select('username, skin_url')
            .eq('id', data.user.id)
            .single();

        if (pError) {
            console.error("Profile error:", pError);
            return { success: false, message: "Профиль не найден" };
        }

        console.log("Вход выполнен! Игрок:", profile.username);

        return {
            success: true,
            username: profile.username,
            skin: profile.skin_url,
            token: data.session.access_token
        };
    } catch (err) {
        console.error("Exception in loginPlayer:", err);
        return { success: false, message: err.message };
    }
}

const appData = process.env.APPDATA || (process.platform === 'darwin' ? process.env.HOME + '/Library/Application Support' : process.env.HOME);
const rootPath = path.join(appData, '.kineticcraft');

if (!fs.existsSync(rootPath)) {
    fs.mkdirSync(rootPath, { recursive: true });
}

const manifestUrl = "https://raw.githubusercontent.com/sanK-63/Kinetic-Storage/main/manifest.json";

const forgeUrl = "https://raw.githubusercontent.com/sanK-63/Kinetic-Storage/main/forge-installer.jar";
const forgePath = path.join(rootPath, "forge-installer.jar");

ipcMain.handle('login-player', async (event, email, password) => {
    console.log("Attempting login for:", email);
    try {
        const result = await loginPlayer(email, password);
        console.log("Login result:", result);
        if (result.success) {
            currentUser = result;
        }
        return result;
    } catch (err) {
        console.error("Login error:", err);
        return { success: false, message: err.message };
    }
});

ipcMain.handle('get-current-user', async () => {
    return currentUser;
});

ipcMain.handle('get-settings', async () => {
    try {
        const settingsPath = path.join(app.getPath('userData'), 'settings.json');
        if (fs.existsSync(settingsPath)) {
            return JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        }
    } catch (e) {
        console.log('Error loading settings:', e);
    }
    return { ram: 4, fullscreen: false, volume: 80 };
});

ipcMain.handle('save-settings', async (event, settings) => {
    try {
        const settingsPath = path.join(app.getPath('userData'), 'settings.json');
        fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
        console.log('Settings saved:', settings);
        return { success: true };
    } catch (e) {
        console.log('Error saving settings:', e);
        return { success: false, error: e.message };
    }
});

ipcMain.on('launch-game', async (event, username) => {
    try {
        // Load settings
        let settings = { ram: 4, fullscreen: false, volume: 80 };
        try {
            const settingsPath = path.join(app.getPath('userData'), 'settings.json');
            if (fs.existsSync(settingsPath)) {
                settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
            }
        } catch (e) {
            console.log('Using default settings');
        }

        event.sender.send('update-status', 'Загрузка ресурсов Minecraft...');

        if (!fs.existsSync(forgePath)) {
            event.sender.send('update-status', 'Скачивание Forge...');
            const writer = fs.createWriteStream(forgePath);
            const res = await axios({ url: forgeUrl, method: 'GET', responseType: 'stream' });
            res.data.pipe(writer);
            await new Promise((resolve) => writer.on('finish', resolve));
        }

        const ramGB = settings.ram || 4;
        const opts = {
            authorization: Authenticator.getAuth(username),
            root: rootPath,
            version: {
                number: "1.20.1",
                type: "release"
            },
            forge: forgePath,
            javaPath: "C:\\Program Files\\Microsoft\\jdk-17.0.18.8-hotspot\\bin\\java.exe",
            memory: {
                max: `${ramGB}G`,
                min: `${Math.max(2, Math.floor(ramGB / 2))}G`
            }
        };

        launcher.on('progress', (e) => {
            let percent = Math.round((e.task / e.total) * 100);
            event.sender.send('sync-progress', percent);
        });

        event.sender.send('update-status', 'Синхронизация модов KineticCraft...');
        
        const response = await axios.get(manifestUrl);
        const { mods } = response.data;
        const modsDir = path.join(rootPath, 'mods');

        if (!fs.existsSync(modsDir)) {
            fs.mkdirSync(modsDir, { recursive: true });
        }

        for (let i = 0; i < mods.length; i++) {
            const mod = mods[i];
            const filePath = path.join(modsDir, mod.name);
            
            if (!fs.existsSync(filePath) || fs.statSync(filePath).size !== mod.size) {
                const writer = fs.createWriteStream(filePath);
                const res = await axios({ url: mod.url, method: 'GET', responseType: 'stream' });
                res.data.pipe(writer);
                await new Promise((resolve) => writer.on('finish', resolve));
            }
            
            let modPercent = Math.round(((i + 1) / mods.length) * 100);
            event.sender.send('sync-progress', modPercent);
        }

        event.sender.send('update-status', 'Подготовка игрового мира...');
        
        const child = await launcher.launch(opts);
        event.sender.send('launch-success', 'running');
        
        child.on('close', (code) => {
            console.log(`Игра закрылась с кодом: ${code}`);
            event.sender.send('launch-success', 'closed');
        });

    } catch (err) {
        event.sender.send('launch-error', err.message);
    }
});

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1100,
        height: 700,
        minWidth: 900,
        minHeight: 600,
        frame: false,
        backgroundColor: '#000000',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
            partition: 'persist:kinetic_session'
        },
        show: false
    });

    // Блокируем открытие новых окон внутри лаунчера
    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith('https://')) {
            shell.openExternal(url);
            return { action: 'deny' };
        }
        return { action: 'allow' };
    });

    // Перехват обычных переходов
    mainWindow.webContents.on('will-navigate', (event, url) => {
        if (url.startsWith('https://kinetic-craft-web.vercel.app') || url.startsWith('https://')) {
            event.preventDefault();
            shell.openExternal(url);
        }
    });

    mainWindow.loadFile('index.html');

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
        // Отправляем токен если он был получен до загрузки окна
        if (pendingProtocolUrl) {
            console.log("Отправляем сохраненный токен:", pendingProtocolUrl);
            const { accessToken, refreshToken } = pendingProtocolUrl;
            mainWindow.webContents.send('auth-success', [accessToken, refreshToken]);
            pendingProtocolUrl = null;
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

ipcMain.on('minimize-window', () => {
    if (mainWindow) {
        mainWindow.minimize();
    }
});

ipcMain.on('close-window', () => {
    if (mainWindow) {
        mainWindow.close();
    }
});
