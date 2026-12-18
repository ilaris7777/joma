@echo off
setlocal
cd /d "%~dp0"
title Nirmon aanen asennus
echo.
echo  ==============================================================
echo   Nirmon aanen asennus: suomalainen miesaani, Piper fi_FI-harri
echo   Tama tehdaan vain kerran. Kestaa noin 2-5 minuuttia.
echo  ==============================================================
echo.

set "PYEXE="
for %%V in (3.12 3.13 3.11 3.10) do call :trypy %%V
if defined PYEXE goto havepy
for /f "delims=" %%P in ('python -c "import sys;print(sys.executable if sys.version_info[0]==3 and 10<=sys.version_info[1]<=13 else str())" 2^>nul') do set "PYEXE=%%P"
if defined PYEXE goto havepy
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if defined PYEXE goto havepy

echo  Python 3.12 puuttuu. Asennetaan se nyt Microsoftin winget-tyokalulla.
echo  Jos Windows kysyy lupaa, vastaa Kylla.
echo.
winget install -e --id Python.Python.3.12 --scope user --accept-source-agreements --accept-package-agreements
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "PYEXE=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
if not defined PYEXE goto fail_py

:havepy
echo  Kaytetaan Pythonia: %PYEXE%
if not exist "venv\Scripts\python.exe" "%PYEXE%" -m venv venv
if not exist "venv\Scripts\python.exe" goto fail_venv
echo  Asennetaan puhemoottori Piper...
"venv\Scripts\python.exe" -m pip install --disable-pip-version-check -q --upgrade pip
"venv\Scripts\python.exe" -m pip install --disable-pip-version-check -r requirements.txt
if errorlevel 1 goto fail_pip
echo.
echo  Ladataan Nirmon aanimalli, noin 60 Mt...
"venv\Scripts\python.exe" puhu.py --lataa --mallit mallit
if errorlevel 1 goto fail_dl
echo  Tehdaan koeaani...
"venv\Scripts\python.exe" puhu.py --mallit mallit --koe koe.wav
if errorlevel 1 goto fail_koe
echo  Kuuntele: Nirmo puhuu nyt kaiuttimista.
powershell -NoProfile -Command "(New-Object Media.SoundPlayer '%~dp0koe.wav').PlaySync()"
echo.
echo  ==============================================================
echo   VALMIS! Nirmon aani on asennettu.
echo   Kaynnista peli tavalliseen tapaan Kaynnista.bat-tiedostosta.
echo   Nirmon aani kaynnistyy jatkossa samalla pieneen ikkunaan.
echo  ==============================================================
echo.
start "Nirmon aani" /min "%~dp0venv\Scripts\python.exe" "%~dp0nirmo_puhe.py"
pause
exit /b 0

:trypy
if defined PYEXE exit /b 0
for /f "delims=" %%P in ('py -%1 -c "import sys;print(sys.executable)" 2^>nul') do set "PYEXE=%%P"
exit /b 0

:fail_py
echo.
echo  VIRHE: Pythonia ei saatu asennettua automaattisesti.
echo  Asenna Python 3.12 osoitteesta https://www.python.org/downloads/
echo  ja aja sitten tama tiedosto uudelleen.
goto end
:fail_venv
echo.
echo  VIRHE: Python-ymparistoa ei voitu luoda kansioon nirmo\puhe\venv.
goto end
:fail_pip
echo.
echo  VIRHE: Piperin asennus epaonnistui. Tarkista nettiyhteys ja aja uudelleen.
goto end
:fail_dl
echo.
echo  VIRHE: Aanimallin lataus epaonnistui. Tarkista nettiyhteys ja aja uudelleen.
goto end
:fail_koe
echo.
echo  VIRHE: Koeaanen teko epaonnistui. Ota kuva tasta ikkunasta ja laheta Claudelle.
:end
echo.
pause
exit /b 1
