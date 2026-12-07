@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || goto bad_folder
if not exist "LOCAL-SERVER.cjs" goto missing_files
if not exist "index.html" goto missing_files
title TikTok LIVE Games
set "PORT=8901"
set "HOST=127.0.0.1"
set "URL=http://127.0.0.1:8901/"
echo TikTok LIVE Games: %URL%
echo Nhan Ctrl+C de dung may chu.
where node.exe >nul 2>&1
if errorlevel 1 goto try_python
node.exe LOCAL-SERVER.cjs --open
set "RESULT=%ERRORLEVEL%"
goto finish

:try_python
if defined TIKTOK_USERNAME goto need_node
py.exe -3 --version >nul 2>&1
if not errorlevel 1 goto run_py
python.exe -c "import sys; sys.exit(sys.version_info.major != 3)" >nul 2>&1
if not errorlevel 1 goto run_python
echo Cai Node.js 20 tro len hoac Python 3.
set "RESULT=1"
goto finish

:run_py
set "PYTHON=py.exe -3"
goto python_server

:run_python
set "PYTHON=python.exe"

:python_server
%PYTHON% -c "from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler; import webbrowser; server = ThreadingHTTPServer(('127.0.0.1', 8901), SimpleHTTPRequestHandler); webbrowser.open('http://127.0.0.1:8901/'); server.serve_forever()"
set "RESULT=%ERRORLEVEL%"
goto finish

:need_node
echo Cai Node.js 20 tro len de nhan su kien TikTok LIVE.
set "RESULT=1"
goto finish

:missing_files
echo Hay giai nen toan bo tep ZIP truoc khi chay START-LOCAL.bat.
set "RESULT=1"

:finish
popd
if "%RESULT%"=="0" exit /b 0
echo Khong khoi dong duoc may chu. Kiem tra thong bao ben tren.
pause
exit /b %RESULT%

:bad_folder
echo Khong mo duoc thu muc du an.
pause
exit /b 1
