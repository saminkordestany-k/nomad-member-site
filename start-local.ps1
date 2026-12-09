$projectPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectPath

Write-Host "Local site: http://localhost:5500/" -ForegroundColor Green
Write-Host "برای توقف سرور، Ctrl+C را بزن." -ForegroundColor Yellow

python -m http.server 5500

