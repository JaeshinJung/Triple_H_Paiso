@echo off
chcp 65001 >nul
title FishCredit
cd /d "%~dp0frontend"

where node >nul 2>nul
if errorlevel 1 goto nonode

rem 설치 안 됐거나, 다른 OS에서 설치됐거나, 의존성이 바뀌었으면 다시 설치
if not exist "node_modules\.bin\vite.cmd" goto install
fc /b package-lock.json node_modules\.lock-copy >nul 2>nul
if errorlevel 1 goto install
goto run

:install
echo 필요한 파일을 설치하고 있어요. 처음에는 몇 분 걸릴 수 있어요...
call npm ci --no-audit --no-fund
if errorlevel 1 goto installfail
copy /y package-lock.json node_modules\.lock-copy >nul

:run
echo.
echo 실행 중이에요. 잠시 뒤 브라우저가 열려요.
echo 끝내려면 이 창을 닫으세요.
echo.
call npm run dev -- --open
pause
exit /b

:installfail
echo.
echo 설치에 실패했어요. 인터넷 연결을 확인하고 다시 실행해 주세요.
pause
exit /b 1

:nonode
echo Node.js가 설치되어 있지 않아요.
where winget >nul 2>nul
if errorlevel 1 goto manual
echo 자동으로 설치할게요. 권한 요청 창이 뜨면 허용해 주세요.
winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
if errorlevel 1 goto manual
echo.
echo Node.js 설치가 끝났어요. 이 창을 닫고 start.bat을 다시 실행해 주세요.
pause
exit /b

:manual
echo 열리는 페이지에서 LTS 버전을 받아 설치한 뒤 start.bat을 다시 실행해 주세요.
start "" https://nodejs.org/ko
pause
exit /b 1
