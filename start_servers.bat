@echo off
echo Starting SafeText Guardian servers...
echo.
echo Starting Main Backend (Port 8000)...
start "SafeText Backend" cmd /k "python run.py"
timeout /t 2 /nobreak >nul
echo.
echo Starting ML Model Server (Port 8001)...
start "SafeText ML Server" cmd /k "cd safetext && python server.py"
echo.
echo Both servers are starting in separate windows.
echo Close those windows to stop the servers.
pause

