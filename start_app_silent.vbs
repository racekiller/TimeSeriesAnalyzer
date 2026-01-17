Set WshShell = CreateObject("WScript.Shell")

' Start Backend
WshShell.Run "cmd /c cd /d c:\PythonEnv\TimeSeriesAnalyzer && venv\Scripts\activate && cd backend && python main.py", 0, False

' Wait 3 seconds
WScript.Sleep 3000

' Start Frontend
WshShell.Run "cmd /c cd /d c:\PythonEnv\TimeSeriesAnalyzer\frontend && npm run dev", 0, False

' Wait 5 seconds
WScript.Sleep 5000

' Open browser
WshShell.Run "http://localhost:5173", 1, False
