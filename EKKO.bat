@echo off
rem EKKO con la ventana de comandos visible (para revisar errores).
rem Para el uso diario, abre EKKO con el acceso directo (EKKO.vbs), sin esta ventana.
title EKKO - Control de transmision
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Falta Node.js. Descargalo de https://nodejs.org ^(version LTS^) e instala, luego abre EKKO de nuevo.
  echo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo  Instalando EKKO por primera vez, espera un momento...
  call npm install --omit=dev
)
node server/launcher.js
pause
