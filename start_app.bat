@echo off
echo Starting Time Series Analyzer...
echo.

REM Start Backend Server
echo Starting Backend Server...
start "TimeSeriesAnalyzer-Backend" cmd /k "cd /d c:\PythonEnv\TimeSeriesAnalyzer && venv\Scripts\activate && cd backend && python main.py"

REM Wait a bit for backend to start
timeout /t 3 /nobreak >nul

REM Start Frontend Server
echo Starting Frontend Server...
start "TimeSeriesAnalyzer-Frontend" cmd /k "cd /d c:\PythonEnv\TimeSeriesAnalyzer\frontend && npm run dev"

REM Wait a bit for frontend to start
timeout /t 5 /nobreak >nul

REM Open browser
echo Opening browser...
start http://localhost:5173

echo.
echo Time Series Analyzer is now running!
echo Backend: http://localhost:8001
echo Frontend: http://localhost:5173
echo.
echo Close this window to keep servers running, or press any key to exit.
pause >nul
