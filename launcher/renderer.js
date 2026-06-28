// Глобальные переменные
let onlinePlayersList = [];

function openPage(pageId) {
    document.querySelectorAll('.full-page').forEach(page => page.classList.remove('active'));
    const targetPage = document.getElementById(pageId);
    if (targetPage) targetPage.classList.add('active');
    
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    const targetBtn = document.getElementById('nav-' + pageId.replace('page-', ''));
    if (targetBtn) targetBtn.classList.add('active');
}

function switchSettingsPanel(panelName) {
    document.querySelectorAll('.settings-tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.settings-panel').forEach(panel => panel.classList.remove('active'));
    
    const targetTab = document.querySelector(`.settings-tab[data-tab="${panelName}"]`);
    if (targetTab) targetTab.classList.add('active');
    
    const activePanel = document.getElementById('settings-panel-' + panelName);
    if (activePanel) activePanel.classList.add('active');
}

// Обновление ОЗУ
window.updateRamValue = function(val) {
    const el = document.getElementById('ram-val');
    if (el) {
        el.innerText = val + " ГБ";
        el.style.color = 'var(--accent)';
    }
    let currentSettings = JSON.parse(localStorage.getItem('kineticSettings') || '{}');
    currentSettings.ram = parseInt(val);
    localStorage.setItem('kineticSettings', JSON.stringify(currentSettings));
    
    if (window.electronAPI && window.electronAPI.saveSettings) {
        window.electronAPI.saveSettings(currentSettings);
    }
};

// Обновление звука
window.updateSoundValue = function(val) {
    const el = document.getElementById('sound-val');
    if (el) {
        el.innerText = val + "%";
        el.style.color = 'var(--accent)';
    }
    localStorage.setItem('settings_volume', val);
};

// Создаем Supabase клиента глобально
const { createClient } = supabase;
const supabaseClient = createClient('https://enlcsziwdihbxtlvqxvv.supabase.co', 'sb_publishable_QaAR-8mGn76W2qxzyucSOA_kKqDFsC0');
window.supabase = supabaseClient; // Делаем доступным в консоли
let currentUser = null;

// Функция проверки авторизации
async function checkAuth() {
    console.log('Checking auth...');
    
    // Проверяем сохраненный токен
    const savedToken = localStorage.getItem('kc_token');
    if (savedToken) {
        console.log('Found saved token, verifying...');
        try {
            // Используем getUser для проверки токена
            const { data: { user }, error } = await supabaseClient.auth.getUser(savedToken);
            
            if (!error && user) {
                const { data: profile } = await supabaseClient
                    .from('profiles')
                    .select('username, skin_url')
                    .eq('id', user.id)
                    .single();
                
                if (profile) {
                    currentUser = { success: true, username: profile.username, skin: profile.skin_url };
                    document.getElementById('login-overlay').classList.add('hidden');
                    updateUserUI(currentUser);
                    console.log('Session restored for:', profile.username);
                    return;
                }
            }
        } catch(e) {
            console.log('Session restore failed:', e);
        }
    }
    
    // Проверяем user от main процесса
    const user = await window.electronAPI.getCurrentUser();
    console.log('Auth check result:', user);
    if (user && user.success) {
        currentUser = user;
        document.getElementById('login-overlay').classList.add('hidden');
        updateUserUI(user);
    }
}

function updateUserUI(user) {
    const avatarImg = document.querySelector('.avatar');
    const usernameSpan = document.querySelector('.username');
    if (user.skin) {
        avatarImg.src = user.skin;
        renderMinecraftSkin(user.skin);
    }
    usernameSpan.textContent = user.username;
}

// 2D Skin Renderer
function renderMinecraftSkin(skinUrl) {
    const canvas = document.getElementById('minecraft-skin-2d');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = function() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        const s = 4;

        // Голова
        ctx.drawImage(img, 8, 8, 8, 8, 16, 0, 8*s, 8*s);
        // Туловище
        ctx.drawImage(img, 20, 20, 8, 12, 16, 8*s, 8*s, 12*s);
        // Левая рука
        ctx.drawImage(img, 44, 20, 4, 12, 16 - 4*s, 8*s, 4*s, 12*s);
        // Правая рука
        ctx.drawImage(img, 44, 20, 4, 12, 16 + 8*s, 8*s, 4*s, 12*s);
        // Левая нога
        ctx.drawImage(img, 4, 20, 4, 12, 16, 8*s + 12*s, 4*s, 12*s);
        // Правая нога
        ctx.drawImage(img, 4, 20, 4, 12, 16 + 4*s, 8*s + 12*s, 4*s, 12*s);
    };

    img.src = skinUrl;
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM загружен, настраиваем кнопки...');
    
    // Вызываем проверку авто-входа
    checkAuth();
    
    // Навигация страниц - используем onclick для надежности
    const navHome = document.getElementById('nav-home');
    const navFriends = document.getElementById('nav-friends');
    const navSettings = document.getElementById('nav-settings');
    
    console.log('Кнопки навигации:', navHome, navFriends, navSettings);
    
    if (navHome) {
        navHome.onclick = () => {
            console.log('Клик Главная');
            openPage('page-home');
        };
    }
    if (navFriends) {
        navFriends.onclick = () => {
            console.log('Клик Друзья');
            openPage('page-friends');
            if (window.handleSearch) handleSearch();
        };
    }
    if (navSettings) {
        navSettings.onclick = () => {
            console.log('Клик Настройки');
            openPage('page-settings');
        };
    }
    
    console.log('Навигация настроена');
    
    // Обновление значений слайдеров
    document.getElementById('ram-slider').addEventListener('input', (e) => {
        document.getElementById('ram-val').textContent = e.target.value + ' ГБ';
    });
    document.getElementById('sound-slider').addEventListener('input', (e) => {
        document.getElementById('sound-val').textContent = e.target.value + '%';
    });

    // Загружаем настройки ползунков из localStorage
    const saved = JSON.parse(localStorage.getItem('kineticSettings') || '{}');
    if (saved.ram) {
        const ramSlider = document.getElementById('ram-slider');
        const ramVal = document.getElementById('ram-val');
        if (ramSlider) ramSlider.value = saved.ram;
        if (ramVal) ramVal.innerText = saved.ram + " ГБ";
    }
    
    // Загружаем настройки из main процесса
    async function loadSettingsFromMain() {
        try {
            const settings = await window.electronAPI.getSettings();
            if (settings) {
                document.getElementById('ram-slider').value = settings.ram || 4;
                document.getElementById('ram-val').innerText = (settings.ram || 4) + " ГБ";
                document.getElementById('fullscreen-check').checked = settings.fullscreen || false;
                document.getElementById('sound-slider').value = settings.volume || 80;
                document.getElementById('sound-val').innerText = (settings.volume || 80) + "%";
            }
        } catch (e) {
            console.log('Using default settings');
        }
    }
    loadSettingsFromMain();

    window.saveSettings = async function() {
        const settings = {
            ram: parseInt(document.getElementById('ram-slider').value),
            fullscreen: document.getElementById('fullscreen-check').checked,
            volume: parseInt(document.getElementById('sound-slider').value),
            vsync: document.getElementById('vsync-check')?.checked ?? true,
            fpsLimit: document.getElementById('fps-limit')?.value ?? '60',
            autoLogin: document.getElementById('auto-login')?.checked ?? true,
            autoUpdateMods: document.getElementById('auto-update-mods')?.checked ?? true
        };
        // Save locally
        localStorage.setItem('kineticSettings', JSON.stringify(settings));
        // Save via IPC
        try {
            await window.electronAPI.saveSettings(settings);
            console.log('Настройки сохранены:', settings);
        } catch (e) {
            console.log('Error saving settings:', e);
        }
    };

    // Load server players for settings tab
    window.loadServerPlayers = async function() {
        try {
            const result = await window.electronAPI.pingServer();
            onlinePlayersList = result.players.list || [];
            
            const countEl = document.getElementById('online-players-count');
            const listEl = document.getElementById('online-players-list');
            
            if (countEl) {
                countEl.innerText = `${result.players.online} / ${result.players.max}`;
            }
            
            if (listEl) {
                if (result.players.list && result.players.list.length > 0) {
                    listEl.innerHTML = result.players.list.map(player => `
                        <div class="player-item">
                            <img src="https://minotar.net/helm/${player}/32" alt="${player}">
                            <span class="player-name">${player}</span>
                            <span class="player-status">Онлайн</span>
                        </div>
                    `).join('');
                } else {
                    listEl.innerHTML = '<p style="color:#666;text-align:center;padding:20px;">Нет игроков онлайн</p>';
                }
            }
        } catch (e) {
            console.log('Error loading players:', e);
            const listEl = document.getElementById('online-players-list');
            if (listEl) listEl.innerHTML = '<p style="color:#666;text-align:center;padding:20px;">Не удалось загрузить игроков</p>';
        }
    };

    function loadSettings() {
        try {
            const saved = JSON.parse(localStorage.getItem('kineticSettings'));
            if (saved) {
                document.getElementById('ram-slider').value = saved.ram || 4;
                document.getElementById('ram-val').innerText = (saved.ram || 4) + " ГБ";
                document.getElementById('fullscreen-check').checked = saved.fullscreen || false;
                document.getElementById('sound-slider').value = saved.volume || 50;
            }
        } catch(e) { console.log('No settings found'); }
    }

    // Load settings
    loadSettings();

    console.log('Скрипт загружен');

    // Deep linking - обработка URL с сайта
    window.electronAPI.onDeepLink(async (url) => {
        console.log('===Получен deep link===', url);
        try {
            const urlObj = new URL(url);
            let access_token = urlObj.searchParams.get('access_token');
            let refresh_token = urlObj.searchParams.get('refresh_token');
            
            if (!access_token) {
                access_token = urlObj.searchParams.get('token');
            }
            
            if (access_token) {
                await handleAuthToken(access_token, refresh_token);
            }
        } catch(e) {
            console.log('Ошибка парсинга URL:', e);
        }
    });
    
    // Deep linking - обработка токена с сайта
    window.electronAPI.onAuthSuccess(async (token, refreshToken) => {
        console.log('===Получен токен авторизации от сайта===', token, refreshToken);
        if (Array.isArray(token)) {
            await handleAuthToken(token[0], token[1]);
        } else {
            await handleAuthToken(token, refreshToken);
        }
    });
    
    async function handleAuthToken(token, refreshToken) {
        console.log('Обрабатываем токен:', token, refreshToken);
        try {
            const { data, error } = await supabaseClient.auth.setSession({
                access_token: token,
                refresh_token: refreshToken || token
            });
            
            if (error) {
                console.log('setSession error:', error.message);
                return;
            }
            
            if (data.user) {
                const { data: profile } = await supabaseClient
                    .from('profiles')
                    .select('username, skin_url')
                    .eq('id', data.user.id)
                    .single();
                
                if (profile) {
                    currentUser = { success: true, username: profile.username, skin: profile.skin_url };
                    document.getElementById('login-overlay').classList.add('hidden');
                    updateUserUI(currentUser);
                    localStorage.setItem('kc_token', token);
                    if (refreshToken) localStorage.setItem('kc_refresh_token', refreshToken);
                    console.log('Вход выполнен для:', profile.username);
                }
            }
        } catch (err) {
            console.error('Ошибка авторизации:', err);
        }
    }

    // Кнопка "Войти через сайт"
    const loginWebBtn = document.getElementById('login-web-btn');
    console.log('Кнопка найдена:', loginWebBtn);
    if (loginWebBtn) {
        loginWebBtn.addEventListener('click', () => {
            console.log('Открываю сайт...');
            try {
                window.electronAPI.openExternal('https://kinetic-craft-web.vercel.app/');
            } catch(e) {
                window.open('https://kinetic-craft-web.vercel.app/', '_blank');
            }
        });
    } else {
        // Пробуем найти по другому селектору
        const altBtn = document.querySelector('.btn-web');
        console.log('Альтернативная кнопка:', altBtn);
        if (altBtn) {
            altBtn.addEventListener('click', () => {
                console.log('Открываю сайт (альтернатива)...');
                try {
                    window.electronAPI.openExternal('https://kinetic-craft-web.vercel.app/');
                } catch(e) {
                    window.open('https://kinetic-craft-web.vercel.app/', '_blank');
                }
            });
        } else {
            // Просто открываем сайт при загрузке если не вошёл
            console.log('Кнопки нет, открываю сайт автоматически...');
            try {
                window.electronAPI.openExternal('https://kinetic-craft-web.vercel.app/');
            } catch(e) {
                window.open('https://kinetic-craft-web.vercel.app/', '_blank');
            }
        }
    }

    async function restoreSession() {
        const savedToken = localStorage.getItem('kc_token');
        const savedRefresh = localStorage.getItem('kc_refresh_token');
        
        if (savedToken && savedRefresh) {
            const { data, error } = await supabaseClient.auth.setSession({
                access_token: savedToken,
                refresh_token: savedRefresh
            });
            
            if (!error && data.user) {
                const { data: profile } = await supabaseClient
                    .from('profiles')
                    .select('username, skin_url')
                    .eq('id', data.user.id)
                    .single();
                
                if (profile) {
                    currentUser = { success: true, username: profile.username, skin: profile.skin_url };
                    document.getElementById('login-overlay').classList.add('hidden');
                    updateUserUI(currentUser);
                }
            }
        }
    }
    restoreSession();

    const minimizeBtn = document.getElementById('minimizeBtn');
    const closeBtn = document.getElementById('closeBtn');

    if (minimizeBtn) {
        minimizeBtn.addEventListener('click', () => {
            window.electronAPI.minimizeWindow();
        });
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            window.electronAPI.closeWindow();
        });
    }

    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');
    
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email')?.value;
            const password = document.getElementById('login-password')?.value;
            const submitBtn = loginForm.querySelector('.btn-login');

            if (submitBtn) submitBtn.disabled = true;
            if (submitBtn) submitBtn.textContent = 'ВХОД...';
            if (loginError) loginError.textContent = '';

            try {
                console.log("Sending login request...");
                const result = await window.electronAPI.loginPlayer(email, password);
                console.log("Login response:", result);
                
                if (result.success) {
                    currentUser = result;
                    document.getElementById('login-overlay').classList.add('hidden');
                    updateUserUI(result);
                    console.log("Вход выполнен для:", result.username);
                } else {
                    if (loginError) loginError.textContent = result.message || 'Ошибка входа';
                    if (submitBtn) submitBtn.disabled = false;
                    if (submitBtn) submitBtn.textContent = 'ВОЙТИ';
                }
            } catch (err) {
                console.error("Login exception:", err);
                if (loginError) loginError.textContent = 'Ошибка соединения: ' + err.message;
                if (submitBtn) submitBtn.disabled = false;
                if (submitBtn) submitBtn.textContent = 'ВОЙТИ';
            }
        });
    }

    const playBtn = document.getElementById('play-btn');
    const logoutBtn = document.getElementById('logout-btn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            console.log('Logging out...');
            localStorage.removeItem('kc_token');
            localStorage.removeItem('kc_refresh_token');
            await supabaseClient.auth.signOut();
            currentUser = null;
            document.getElementById('login-overlay').classList.remove('hidden');
            console.log('Logged out successfully');
        });
    }
    const downloadZone = document.getElementById('download-zone');
    
    if (playBtn) {
        playBtn.addEventListener('click', () => {
            if (!currentUser) {
                document.getElementById('login-overlay').classList.remove('hidden');
                return;
            }

            const username = currentUser.username;

            playBtn.disabled = true;
            playBtn.style.opacity = "0.5";
            if (downloadZone) downloadZone.style.display = "block";

            window.electronAPI.launchGame(username);
        });
    }

    const statusLabel = document.getElementById('status-text');
    const progressFill = document.getElementById('progress-fill');

    window.electronAPI.onUpdateStatus((text) => {
        if (statusLabel) statusLabel.innerText = text;
    });

    window.electronAPI.onSyncProgress((percent) => {
        if (progressFill) progressFill.style.width = `${percent}%`;
        const percentText = document.getElementById('percent-text');
        if (percentText) percentText.innerText = `${percent}%`;
    });

    window.electronAPI.onLaunchSuccess((status) => {
        if (status === 'running') {
            if (statusLabel) statusLabel.innerText = "Игра запущена!";
            if (playBtn) {
                playBtn.textContent = "ИГРА ЗАПУЩЕНА";
                playBtn.disabled = true;
            }
        } else if (status === 'closed') {
            if (statusLabel) statusLabel.innerText = "Игра завершена";
            if (playBtn) {
                playBtn.disabled = false;
                playBtn.style.opacity = "1";
                playBtn.textContent = "ВОЙТИ В ИГРУ";
            }
        }
    });

    window.electronAPI.onLaunchError((error) => {
        console.error('Ошибка:', error);
        if (statusLabel) statusLabel.innerText = `Ошибка: ${error}`;
        if (playBtn) {
            playBtn.disabled = false;
            playBtn.style.opacity = "1";
        }
    });

    const newsCards = document.querySelectorAll('.news-card');
    newsCards.forEach(card => {
        card.addEventListener('click', () => {
            console.log('Открытие новости...');
        });
    });

    // Sidebar (checking existence first)
    const menuBtn = document.getElementById('menuBtn');

    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) sidebar.classList.add('active');
        });
    }

    const sidebarClose = document.getElementById('sidebarClose');
    if (sidebarClose) {
        sidebarClose.addEventListener('click', () => {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) sidebar.classList.remove('active');
        });
    }

    // Tab switching
    window.switchTab = function(tab) {
        document.querySelectorAll('.sidebar-panel').forEach(p => p.classList.remove('active'));
        document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
        
        if (tab === 'friends') {
            document.getElementById('panel-friends').classList.add('active');
            document.getElementById('tab-friends').classList.add('active');
            loadServerPlayersForMenu();
            if (window.loadFriends) window.loadFriends();
        } else if (tab === 'chat') {
            document.getElementById('panel-chat').classList.add('active');
            document.getElementById('tab-chat').classList.add('active');
        } else if (tab === 'settings') {
            document.getElementById('panel-settings').classList.add('active');
            document.getElementById('tab-settings').classList.add('active');
            loadMenuSettings();
        }
    };

    window.switchSettingsMenu = function(menu) {
        document.querySelectorAll('.settings-menu-content').forEach(c => c.classList.remove('active'));
        document.querySelectorAll('.settings-menu-tab').forEach(t => t.classList.remove('active'));
        document.getElementById('menu-' + menu).classList.add('active');
        document.querySelector(`.settings-menu-tab[data-menu="${menu}"]`).classList.add('active');
    };

    // Load online players for menu
    async function loadServerPlayersForMenu() {
        try {
            const result = await window.electronAPI.pingServer();
            const onlineCount = document.getElementById('online-count');
            const maxPlayers = document.getElementById('max-players');
            if (onlineCount) onlineCount.innerText = result.players.online || 0;
            if (maxPlayers) maxPlayers.innerText = result.players.max || 100;
            
            const list = document.getElementById('sidebar-friends-list');
            if (list && result.players.list) {
                if (result.players.list.length > 0) {
                    list.innerHTML = result.players.list.map(player => `
                        <div class="friend-item online">
                            <img src="https://minotar.net/helm/${player}/32" class="friend-avatar">
                            <div class="friend-info">
                                <span class="friend-name">${player}</span>
                                <span class="friend-status">В игре</span>
                            </div>
                        </div>
                    `).join('');
                } else {
                    list.innerHTML = '<p style="color:#666;text-align:center;padding:20px;">Нет игроков онлайн</p>';
                }
            }
        } catch (e) {
            console.log('Error loading players:', e);
        }
    }

    // Load menu settings
    async function loadMenuSettings() {
        try {
            const settings = await window.electronAPI.getSettings();
            if (settings) {
                document.getElementById('menu-ram-slider').value = settings.ram || 4;
                document.getElementById('menu-ram-val').innerText = (settings.ram || 4) + ' ГБ';
                document.getElementById('menu-fullscreen').checked = settings.fullscreen || false;
                document.getElementById('menu-vsync').checked = settings.vsync !== false;
                document.getElementById('menu-volume').value = settings.volume || 80;
                document.getElementById('menu-volume-val').innerText = (settings.volume || 80) + '%';
                document.getElementById('menu-auto-update').checked = settings.autoUpdateMods !== false;
            }
        } catch (e) {
            console.log('Error loading settings:', e);
        }
    }

    // Save menu settings
    window.saveMenuSettings = async function() {
        const settings = {
            ram: parseInt(document.getElementById('menu-ram-slider').value),
            fullscreen: document.getElementById('menu-fullscreen').checked,
            vsync: document.getElementById('menu-vsync').checked,
            volume: parseInt(document.getElementById('menu-volume').value),
            autoUpdateMods: document.getElementById('menu-auto-update').checked
        };
        await window.electronAPI.saveSettings(settings);
        
        document.getElementById('menu-ram-val').innerText = settings.ram + ' ГБ';
        document.getElementById('menu-volume-val').innerText = settings.volume + '%';
    };

    // Friends System
    window.loadFriends = async function() {
        const user = (await supabaseClient.auth.getUser()).data.user;
        if (!user) return;

        // Fetch friendships
        const { data: incomingReqsRaw } = await supabaseClient
            .from('friendships')
            .select('*')
            .eq('friend_id', user.id)
            .eq('status', 'pending');

        const { data: friendsData1Raw } = await supabaseClient
            .from('friendships')
            .select('*')
            .eq('user_id', user.id)
            .eq('status', 'accepted');

        const { data: friendsData2Raw } = await supabaseClient
            .from('friendships')
            .select('*')
            .eq('friend_id', user.id)
            .eq('status', 'accepted');

        // Gather all needed profile IDs
        const profileIds = new Set();
        if (incomingReqsRaw) incomingReqsRaw.forEach(r => profileIds.add(r.user_id));
        if (friendsData1Raw) friendsData1Raw.forEach(r => profileIds.add(r.friend_id));
        if (friendsData2Raw) friendsData2Raw.forEach(r => profileIds.add(r.user_id));

        // Fetch profiles
        let profilesMap = {};
        if (profileIds.size > 0) {
            const { data: profilesData } = await supabaseClient
                .from('profiles')
                .select('id, username, skin_url')
                .in('id', Array.from(profileIds));
            
            if (profilesData) {
                profilesData.forEach(p => {
                    profilesMap[p.id] = p;
                });
            }
        }

        const requestsList = document.getElementById('sidebar-requests-list');
        const friendsList = document.getElementById('sidebar-friends-list');
        const searchList = document.getElementById('sidebar-search-list');
        
        if (requestsList) requestsList.innerHTML = '';
        if (friendsList) friendsList.innerHTML = '';

        if (incomingReqsRaw && incomingReqsRaw.length > 0 && requestsList) {
            requestsList.innerHTML = '<h4 style="color:#aaa; width:100%; margin-bottom: 5px;">Заявки:</h4>';
            incomingReqsRaw.forEach(req => {
                const profile = profilesMap[req.user_id];
                if (!profile) return;
                requestsList.innerHTML += `
                    <div class="friend-item">
                        <img src="${profile.skin_url || 'https://minotar.net/helm/' + profile.username + '/64.png'}" class="friend-avatar">
                        <div class="friend-info">
                            <span class="friend-name">${profile.username}</span>
                            <div class="friend-item-actions">
                                <button class="btn-accept" onclick="acceptFriendRequest('${req.user_id}')">Принять</button>
                                <button class="btn-decline" onclick="declineFriendRequest('${req.user_id}')">Отклонить</button>
                            </div>
                        </div>
                    </div>`;
            });
            requestsList.style.display = 'grid';
        } else if (requestsList) {
            requestsList.style.display = 'none';
        }

        const allFriends = [];
        if (friendsData1Raw) friendsData1Raw.forEach(f => {
            if (profilesMap[f.friend_id]) allFriends.push({ id: f.friend_id, ...profilesMap[f.friend_id] });
        });
        if (friendsData2Raw) friendsData2Raw.forEach(f => {
            if (profilesMap[f.user_id]) allFriends.push({ id: f.user_id, ...profilesMap[f.user_id] });
        });

        if (allFriends.length > 0 && friendsList) {
            friendsList.innerHTML = '<h4 style="color:#aaa; width:100%; margin-bottom: 5px;">Мои друзья:</h4>';
            allFriends.forEach(profile => {
                const isInGame = onlinePlayersList.includes(profile.username);
                friendsList.innerHTML += `
                    <div class="friend-item" onclick="openPrivateChat('${profile.id}', '${profile.username}')" style="cursor: pointer;">
                        <img src="${profile.skin_url || 'https://minotar.net/helm/' + profile.username + '/64.png'}" class="friend-avatar">
                        <div class="friend-info">
                            <span class="friend-name">${profile.username}</span>
                            <span class="friend-status">${isInGame ? 'В игре' : 'Оффлайн'}</span>
                        </div>
                    </div>`;
            });
            friendsList.style.display = 'grid';
        } else if (friendsList) {
            friendsList.innerHTML = '<p style="color:#888;font-size:12px;width:100%;text-align:center;">У вас пока нет друзей</p>';
            friendsList.style.display = 'grid';
        }
    };

    window.sendFriendRequest = async function(friendId) {
        const user = (await supabaseClient.auth.getUser()).data.user;
        if (!user || user.id === friendId) return;

        await supabaseClient.from('friendships').insert([
            { user_id: user.id, friend_id: friendId, status: 'pending' }
        ]);
        alert('Заявка отправлена!');
        handleSearch(); // refresh search results
    };

    window.acceptFriendRequest = async function(friendId) {
        const user = (await supabaseClient.auth.getUser()).data.user;
        if (!user) return;

        await supabaseClient.from('friendships')
            .update({ status: 'accepted' })
            .eq('user_id', friendId)
            .eq('friend_id', user.id);
        
        loadFriends();
    };

    window.declineFriendRequest = async function(friendId) {
        const user = (await supabaseClient.auth.getUser()).data.user;
        if (!user) return;

        await supabaseClient.from('friendships')
            .delete()
            .eq('user_id', friendId)
            .eq('friend_id', user.id);
        
        loadFriends();
    };

    // Search
    window.handleSearch = async function(context = 'sidebar') {
        const prefix = context === 'page' ? 'page-' : 'sidebar-';
        const val = document.getElementById(`${prefix}friend-search-input`)?.value.trim();
        const searchList = document.getElementById(`${prefix}search-list`);
        const friendsList = document.getElementById(`${prefix}friends-list`);
        const requestsList = document.getElementById(`${prefix}requests-list`);

        if (!val) {
            if (searchList) searchList.style.display = 'none';
            if (friendsList) friendsList.style.display = 'grid';
            if (requestsList && requestsList.innerHTML.includes('Заявки')) requestsList.style.display = 'grid';
            return;
        }

        if (searchList) searchList.style.display = 'grid';
        if (friendsList) friendsList.style.display = 'none';
        if (requestsList) requestsList.style.display = 'none';

        const { data } = await supabaseClient
            .from('profiles')
            .select('id, username, skin_url')
            .ilike('username', `%${val}%`);

        if (!searchList) return;
        searchList.innerHTML = '<h4 style="color:#aaa; width:100%; margin-bottom: 5px;">Результаты:</h4>';

        if (data && data.length > 0) {
            data.forEach(user => {
                const isInGame = onlinePlayersList.includes(user.username);
                searchList.innerHTML += `
                    <div class="friend-item">
                        <img src="${user.skin_url || 'https://minotar.net/helm/' + user.username + '/64.png'}" class="friend-avatar">
                        <div class="friend-info">
                            <span class="friend-name">${user.username}</span>
                            <span class="friend-status">${isInGame ? 'В игре' : 'Оффлайн'}</span>
                            <button class="btn-add-friend" onclick="sendFriendRequest('${user.id}')">Добавить в друзья</button>
                        </div>
                    </div>`;
            });
        } else {
            searchList.innerHTML += '<p style="color:#888;font-size:12px;width:100%;">Никого не найдено</p>';
        }
    };

    // Chat in menu
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');

    if (chatInput) {
        chatInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter' && chatInput.value.trim() && currentUser) {
                await sendMessageFromLauncher(chatInput.value.trim());
                chatInput.value = '';
            }
        });
    }

    function addChatMsg(user, text, source) {
        if (!chatMessages) return;
        const div = document.createElement('div');
        div.className = 'chat-msg' + (source === 'launcher' ? ' from-launcher' : (source === 'game' ? ' msg-game' : ''));
        div.innerHTML = `<span class="msg-user">${user}:</span> <span class="msg-text">${text}</span>`;
        chatMessages.appendChild(div);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Subscribe to game_chat table
    supabaseClient.channel('public:game_chat').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'game_chat' }, (p) => {
        addChatMsg(p.new.username, p.new.message, p.new.source);
    }).subscribe();

    // Subscribe to friendships table
    supabaseClient.channel('public:friendships').on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, (p) => {
        if (window.loadFriends) {
            window.loadFriends();
        }
    }).subscribe();

    // Send message from launcher
    window.sendMessageFromLauncher = async function(text) {
        if (!currentUser || !text.trim()) return;
        
        const { error } = await supabaseClient.from('game_chat').insert([
            { username: currentUser.username, message: text, source: 'launcher' }
        ]);
        
        if (error) console.error('Ошибка отправки:', error.message);
    };

    // Update RAM slider display in menu
    const menuRamSlider = document.getElementById('menu-ram-slider');
    if (menuRamSlider) {
        menuRamSlider.addEventListener('input', (e) => {
            document.getElementById('menu-ram-val').innerText = e.target.value + ' ГБ';
        });
    }

    // Update volume slider display in menu
    const menuVolume = document.getElementById('menu-volume');
    if (menuVolume) {
        menuVolume.addEventListener('input', (e) => {
            document.getElementById('menu-volume-val').innerText = e.target.value + '%';
        });
    }

    // Update search with enter key
    const friendSearchInput = document.getElementById('sidebar-friend-search-input');
    if (friendSearchInput) {
        friendSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                window.handleSearch('sidebar');
            }
        });
    }

    const pageFriendSearchInput = document.getElementById('page-friend-search-input');
    if (pageFriendSearchInput) {
        pageFriendSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                window.handleSearch('page');
            }
        });
    }

    // Load online players on startup
    loadServerPlayersForMenu();
    // Auto-refresh online players every 15 seconds
    setInterval(loadServerPlayersForMenu, 15000);

    function updateFriendsOnlineStatus() {
        const friendsList = document.getElementById('friends-list');
        if (!friendsList) return;

        friendsList.querySelectorAll('.friend-card').forEach(card => {
            const username = card.querySelector('.friend-name').textContent;
            const isInGame = onlinePlayersList.includes(username);
            const statusDot = card.querySelector('.status-dot');
            const statusText = card.querySelector('.friend-status-text');

            if (statusDot && statusText) {
                if (isInGame) {
                    card.classList.add('ingame');
                    statusDot.className = 'status-dot dot-ingame';
                    statusText.textContent = 'В игре';
                } else {
                    card.classList.remove('ingame');
                    statusDot.className = 'status-dot dot-offline';
                    statusText.textContent = 'Оффлайн';
                }
            }
        });
    }

    // Private Chat
    let currentPrivateChat = null;

    window.openPrivateChat = async function(friendId, friendName) {
        currentPrivateChat = { name: friendName, id: friendId };
        const chatZone = document.getElementById('private-chat-zone');
        chatZone.innerHTML = `
            <div class="chat-header">
                <button onclick="closePrivateChat()">⬅</button>
                <span>Чат с ${friendName}</span>
            </div>
            <div class="chat-messages" id="pmessages"></div>
            <div class="chat-footer">
                <input type="text" id="pmsg-input" placeholder="Сообщение...">
                <button onclick="sendPrivateMessage('${friendId}')">➤</button>
            </div>
        `;
        chatZone.classList.add('open');
        
        document.getElementById('pmsg-input').addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                sendPrivateMessage(friendId);
            }
        });
        
        loadPrivateMessages(friendId);
    };

    window.closePrivateChat = function() {
        document.getElementById('private-chat-zone').classList.remove('open');
        currentPrivateChat = null;
    };

    async function sendPrivateMessage(friendId) {
        const input = document.getElementById('pmsg-input');
        if (!input || !input.value.trim()) return;
        
        const user = (await supabaseClient.auth.getUser()).data.user;
        if (!user) return;

        const { error } = await supabaseClient
            .from('private_messages')
            .insert([{ 
                sender_id: user.id, 
                receiver_id: friendId,
                message: input.value 
            }]);

        if (error) {
            console.error("Error sending private message:", error);
            alert('Ошибка отправки сообщения: таблица private_messages не найдена или нет доступа!');
            return;
        }
        
        input.value = '';
    }

    // Subscribe to private messages
    supabaseClient.channel('private-messages-channel').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'private_messages' }, async (p) => {
        const user = (await supabaseClient.auth.getUser()).data.user;
        if (!user) return;
        
        const msg = p.new;
        if (msg.sender_id === user.id || msg.receiver_id === user.id) {
            if (currentPrivateChat && (currentPrivateChat.id === msg.sender_id || currentPrivateChat.id === msg.receiver_id)) {
                addPrivateMessage(msg.message, msg.sender_id === user.id);
            }
        }
    }).subscribe();

    async function loadPrivateMessages(friendId) {
        const container = document.getElementById('pmessages');
        if (!container) return;
        
        container.innerHTML = '';
        
        const { data } = await supabaseClient
            .from('private_messages')
            .select('*')
            .or(`sender_id.eq.${friendId},receiver_id.eq.${friendId}`)
            .order('created_at', { ascending: true });

        if (data) {
            const userId = (await supabaseClient.auth.getUser()).data.user?.id;
            for (const msg of data) {
                addPrivateMessage(msg.message, msg.sender_id === userId);
            }
        }
    }

    function addPrivateMessage(message, isMe) {
        const container = document.getElementById('pmessages');
        if (!container) return;
        
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-message' + (isMe ? ' own' : '');
        msgDiv.innerHTML = `<span class="msg-text">${message}</span>`;
        container.appendChild(msgDiv);
        container.scrollTop = container.scrollHeight;
    }
});
