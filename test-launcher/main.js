const { app, BrowserWindow, ipcMain } = require('electron');
const { Client, Authenticator } = require('minecraft-launcher-core');
const path = require('path');

let win;
const launcher = new Client();

function createWindow() {
    win = new BrowserWindow({
        width: 400,
        height: 250,
        frame: false,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });
    win.loadFile('index.html');
}

app.whenReady().then(createWindow);

ipcMain.on('start-test-launch', async (event) => {
    const rootPath = path.join(process.env.APPDATA, 'test-mc');

    let opts = {
        authorization: Authenticator.getAuth("TestPlayer"),
        root: rootPath,
        javaPath: "C:\\Program Files\\Microsoft\\jdk-17.0.18.8-hotspot\\bin\\java.exe",
        version: {
            number: "1.20.1",
            type: "release"
        },
        memory: {
            max: "4G",
            min: "2G"
        }
    };

    console.log("Начинаем загрузку ванильной версии...");

    launcher.on('progress', (e) => {
        let percent = Math.round((e.task / e.total) * 100);
        event.reply('progress', percent);
    });

    launcher.on('debug', (e) => console.log(e));

    try {
        await launcher.launch(opts);
        console.log("Игра запущена!");
        win.hide();
    } catch (err) {
        console.error("Ошибка:", err);
    }
});
