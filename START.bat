@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 goto runpy
where python >nul 2>nul
if %errorlevel%==0 goto runpython
echo Python не найден. Установите Python 3 или запустите сервер через Node.js.
pause
exit /b 1
:runpy
py -m http.server 4173 --bind 127.0.0.1
 goto end
:runpython
python -m http.server 4173 --bind 127.0.0.1
:end
pause
