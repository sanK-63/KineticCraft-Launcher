import telebot
from telebot import types
import subprocess
import os

TOKEN = os.getenv('TELEGRAM_BOT_TOKEN') 
ADMIN_ID = 1144136681

bot = telebot.TeleBot(TOKEN)
server_proc = None

def main_menu():
    markup = types.ReplyKeyboardMarkup(resize_keyboard=True)
    btn_start = types.KeyboardButton("🚀 Запустить сервер")
    btn_stop = types.KeyboardButton("🛑 Остановить сервер")
    btn_status = types.KeyboardButton("📊 Статус")
    markup.add(btn_start, btn_stop)
    markup.add(btn_status)
    return markup

@bot.message_handler(commands=['start'])
def send_welcome(message):
    if message.from_user.id == ADMIN_ID:
        bot.reply_to(message, "Система управления KineticCraft готова!", reply_markup=main_menu())
    else:
        bot.reply_to(message, "Доступ запрещен.")

@bot.message_handler(func=lambda message: True)
def handle_messages(message):
    global server_proc
    if message.from_user.id != ADMIN_ID:
        return

    if message.text == "🚀 Запустить сервер":
        if server_proc and server_proc.poll() is None:
            bot.send_message(ADMIN_ID, "⚠️ Сервер уже запущен!")
        else:
            bot.send_message(ADMIN_ID, "⏳ Запускаю сервер...")
            try:
                server_proc = subprocess.Popen("cd /d C:\\Users\\_sanK\\Desktop\\KineticCraftServer && start.bat", shell=True)
                bot.send_message(ADMIN_ID, "✅ Сервер запущен!")
            except Exception as e:
                bot.send_message(ADMIN_ID, f"❌ Ошибка: {e}")

    elif message.text == "🛑 Остановить сервер":
        if server_proc and server_proc.poll() is None:
            server_proc.terminate()
            bot.send_message(ADMIN_ID, "🛑 Сервер останавливается...")
            server_proc = None
        else:
            bot.send_message(ADMIN_ID, "❌ Сервер не запущен.")

    elif message.text == "📊 Статус":
        if server_proc and server_proc.poll() is None:
            bot.send_message(ADMIN_ID, "🟢 Статус: СЕРВЕР РАБОТАЕТ")
        else:
            bot.send_message(ADMIN_ID, "🔴 Статус: ВЫКЛЮЧЕН")

bot.polling(none_stop=True)