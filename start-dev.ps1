# Native local launcher for MindGrow (no Docker required)
Write-Host "Applying Django migrations..." -ForegroundColor Cyan
Push-Location "$PSScriptRoot\backend"
python manage.py migrate
Pop-Location

Write-Host "Starting Django API on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\backend'; python manage.py runserver 127.0.0.1:8000"

Write-Host "Starting Next.js Frontend on http://localhost:3000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$PSScriptRoot\frontend'; npm run dev"
