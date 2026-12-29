@echo off
cd /d "%~dp0.."
python ferramentas\changelog.py %*
pause
