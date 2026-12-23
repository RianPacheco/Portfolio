@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0"
for /f %%i in ('powershell -NoProfile -Command "(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1).IPv4Address.IPAddress"') do set "IP=%%i"
if "%IP%"=="" ( echo Nao achei o IP da rede. Conecte ao Wi-Fi/cabo. & pause & exit /b 1 )
echo.
echo  Gerando versao atual do site (alguns segundos)...
cd /d "%ROOT%frontend"
call npx astro build --outDir "%ROOT%.dist-celular" >nul 2>&1
cls
echo ==================================================
echo.
echo    ABRA NO CELULAR (mesmo Wi-Fi):
echo.
echo        http://%IP%:4322/pt/
echo.
echo ==================================================
echo  Use so em rede de casa/privada. Nao use em Wi-Fi publico.
echo  Se o Windows perguntar sobre o Node.js: marque "Redes privadas" e Permitir.
echo  Mostra o site como ficou no ultimo build (sem recarga automatica).
echo.
echo  FECHE ESTA JANELA PARA PARAR (ou rode parar-no-celular.cmd).
echo.
call npx astro preview --host 0.0.0.0 --port 4322 --outDir "%ROOT%.dist-celular"
