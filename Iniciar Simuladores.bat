@echo off
setlocal
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo No se encontro npm. Instala Node.js y vuelve a intentarlo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo No se encontraron las dependencias del proyecto.
  echo Abre una terminal en esta carpeta y ejecuta: npm install
  pause
  exit /b 1
)

echo Iniciando Simuladores. Para detener el servidor, presiona Ctrl+C.
npm run dev -- --open
pause
