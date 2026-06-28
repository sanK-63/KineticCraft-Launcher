import sys
import os

print("Скрипт запущен...", flush=True)

sys.stdout.reconfigure(encoding='utf-8')

os.environ["TELEGRAM_BOT_TOKEN"] = "8718492714:AAHALTR3J4w1YnsUTPLJ56DxCZnAnrS7G4Y"
os.environ["SERVER_ADMIN_ID"] = "1144136681"
os.environ["TRUSTED_USERS"] = "1144136681,1671521269"
os.environ["START_SCRIPT"] = "run.bat"
os.environ["SERVER_WORKING_DIR"] = "."

import telebot
import subprocess
import platform
import threading

TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
ADMIN_ID = int(os.getenv("SERVER_ADMIN_ID", "0"))
TRUSTED_USERS = set(int(x) for x in os.getenv("TRUSTED_USERS", "").split(",") if x.strip())

START_SCRIPT = os.getenv("START_SCRIPT", "run.bat")
WORKING_DIR = os.getenv("SERVER_WORKING_DIR", ".")

TRUSTED_TEMP_FILE = "trusted_temp.txt"

server_proc = None
proc_lock = threading.Lock()
bot = None

def is_allowed(user_id):
    return user_id == ADMIN_ID or user_id in TRUSTED_USERS

def _start_script():
    creationflags = 0
    if platform.system() == "Windows" and hasattr(subprocess, "CREATE_NEW_CONSOLE"):
        creationflags = subprocess.CREATE_NEW_CONSOLE
    return subprocess.Popen([START_SCRIPT], cwd=WORKING_DIR, creationflags=creationflags)

def _save_temp_id(user_id):
    with open(TRUSTED_TEMP_FILE, "a") as f:
        f.write(str(user_id) + "\n")

def setup_handlers(telebot):
    @telebot.message_handler(commands=['collect_id'])
    def collect_id(message):
        if message.from_user.id != ADMIN_ID:
            telebot.reply_to(message, "⛔ Нет доступа.")
            return
        _save_temp_id(message.from_user.id)
        telebot.reply_to(message, f"ID `{message.from_user.id}` сохранён.", parse_mode="Markdown")

    @telebot.message_handler(commands=['get_temp_ids'])
    def get_temp_ids(message):
        if message.from_user.id != ADMIN_ID:
            telebot.reply_to(message, "⛔ Нет доступа.")
            return
        if os.path.exists(TRUSTED_TEMP_FILE):
            with open(TRUSTED_TEMP_FILE, "r") as f:
                ids = f.read().strip()
            telebot.reply_to(message, f"Сохранённые ID:\n```{ids}```", parse_mode="Markdown")
        else:
            telebot.reply_to(message, "Нет сохранённых ID.")

    @telebot.message_handler(commands=['myid'])
    def show_my_id(message):
        telebot.reply_to(message, f"Ваш Telegram ID: `{message.from_user.id}`", parse_mode="Markdown")

    @telebot.message_handler(commands=['start_server'])
    def start_game_server(message):
        if not is_allowed(message.from_user.id):
            telebot.reply_to(message, "⛔ У тебя нет прав.")
            return
        global server_proc
        with proc_lock:
            if server_proc is not None and server_proc.poll() is None:
                telebot.reply_to(message, "⚠ Сервер уже запущен.")
                return
            try:
                server_proc = _start_script()
                telebot.send_message(message.chat.id, f"✅ Сервер запущен. PID: {server_proc.pid}")
            except Exception as e:
                telebot.reply_to(message, f"❌ Ошибка: {e}")

    @telebot.message_handler(commands=['status'])
    def check_status(message):
        with proc_lock:
            if server_proc is None or server_proc.poll() is not None:
                telebot.send_message(message.chat.id, "Сервер не запущен.")
                server_proc = None
            else:
                telebot.send_message(message.chat.id, f"Сервер работает. PID: {server_proc.pid}")

    @telebot.message_handler(commands=['stop_server'])
    def stop_server(message):
        if not is_allowed(message.from_user.id):
            telebot.reply_to(message, "⛔ У тебя нет прав.")
            return
        global server_proc
        with proc_lock:
            if server_proc is None:
                telebot.reply_to(message, "Сервер не запущен.")
                return
            try:
                server_proc.terminate()
                try:
                    server_proc.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    server_proc.kill()
            except Exception:
                pass
            finally:
                telebot.send_message(message.chat.id, "🛑 Сервер остановлен.")
                server_proc = None

ASCII_LOGO = """
                             ____  __.
        ___________    ____ |    |/ _|
       /  ___/\\__  \\  /    \\|      <  
       \\___ \\  / __ \\|   |  \\    |  \\ 
 _____/____  >(____  /___|  /____|__ \\
/_____/    \\/      \\/     \\/        \\/
"""

def main():
    global bot
    print(ASCII_LOGO, flush=True)
    print(f"TOKEN: {TOKEN[:10]}...", flush=True)
    print(f"ADMIN_ID: {ADMIN_ID}", flush=True)
    if not TOKEN:
        print("TELEGRAM_BOT_TOKEN не установлен.", flush=True)
        input("Нажми Enter для выхода...")
        return
    bot = telebot.TeleBot(TOKEN)
    setup_handlers(bot)
    print(f"Бот запущен. Admin: {ADMIN_ID}, Trusted: {TRUSTED_USERS}", flush=True)
    bot.infinity_polling()

if __name__ == "__main__":
    main()