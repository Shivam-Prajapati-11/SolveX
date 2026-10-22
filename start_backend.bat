@echo off
echo Starting FastAPI Backend on port 5000 with Python 3.10...
cd /d "%~dp0BACKEND"
py -3.10 -m uvicorn main:app --reload --host 0.0.0.0 --port 5000
pause
