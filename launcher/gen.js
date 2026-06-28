const fs = require('fs');
const path = require('path');

const repoUser = "sanK-63";
const repoName = "Kinetic-Storage";
const modsDir = "./mods";

const manifest = {
    version: "1.20.1",
    serverName: "KineticCraft Main",
    mods: []
};

if (!fs.existsSync(modsDir)) {
    console.log(`Папка ${modsDir} не найдена. Создаю...`);
    fs.mkdirSync(modsDir, { recursive: true });
    console.log("Папка mods создана. Добавь .jar файлы и запусти снова.");
    process.exit(0);
}

const files = fs.readdirSync(modsDir);

if (files.length === 0) {
    console.log("В папке mods нет файлов. Добавь .jar файлы и запусти снова.");
    process.exit(0);
}

files.forEach(file => {
    if (file.endsWith('.jar')) {
        const stats = fs.statSync(path.join(modsDir, file));
        manifest.mods.push({
            name: file,
            url: `https://raw.githubusercontent.com/${repoUser}/${repoName}/main/mods/${file}`,
            size: stats.size
        });
    }
});

fs.writeFileSync('manifest.json', JSON.stringify(manifest, null, 4));
console.log(`Манифест готов! Найдено модов: ${manifest.mods.length}`);
