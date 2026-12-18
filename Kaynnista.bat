@echo off
cd /d "%~dp0"
rem Nirmon aani kaynnistyy, jos se on asennettu kerran tiedostolla nirmo\puhe\Asenna-aani.bat
if exist "nirmo\puhe\venv\Scripts\python.exe" if exist "nirmo\puhe\mallit\fi_FI-harri-medium.onnx" start "Nirmon aani" /min "%~dp0nirmo\puhe\venv\Scripts\python.exe" "%~dp0nirmo\puhe\nirmo_puhe.py"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0palvelin.ps1"
