@echo off
powershell -NoProfile -Command "$c=Get-NetTCPConnection -LocalPort 4322 -State Listen -ErrorAction SilentlyContinue; if($c){ $c | Select -Expand OwningProcess -Unique | ForEach-Object { taskkill /PID $_ /T /F | Out-Null }; 'Servidor da porta 4322 encerrado.' } else { 'Nada rodando na porta 4322.' }"
pause
