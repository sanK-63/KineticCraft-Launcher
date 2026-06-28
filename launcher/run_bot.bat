@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Telegram Bot Control
python bot_control.py
pause