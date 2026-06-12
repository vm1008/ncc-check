@echo off
echo Starting NCC Home Designer at http://localhost:8080
echo Press Ctrl+C to stop.
cd /d "%~dp0"
python -m http.server 8080 2>nul || py -m http.server 8080 2>nul || (
  echo Python not found. Install Python or open index.html via a local server.
  pause
)
