@echo off
setlocal
cd /d "%~dp0"

echo ==========================================
echo   Farkha w Eish MERN - Local Launcher
echo ==========================================
echo.

if not exist "server\node_modules" (
  echo [1/2] Installing server packages...
  pushd "server"
  call npm install
  if errorlevel 1 (
    echo Server npm install failed.
    pause
    exit /b 1
  )
  popd
)

if not exist "client\node_modules" (
  echo [2/2] Installing client packages...
  pushd "client"
  call npm install
  if errorlevel 1 (
    echo Client npm install failed.
    pause
    exit /b 1
  )
  popd
)

echo Opening backend and frontend terminals...
start "Farkha Backend" cmd /k "cd /d ""%~dp0server"" && npm start"
timeout /t 2 /nobreak >nul
start "Farkha Frontend" cmd /k "cd /d ""%~dp0client"" && npm start"

echo.
echo Backend health: http://localhost:5000/api/health
echo Frontend:       http://localhost:3000
echo If port 3000 is busy React may use 3001; that is supported now.
echo.
pause
