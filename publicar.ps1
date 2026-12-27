# Publica o app: powershell -ExecutionPolicy Bypass -File .\publicar.ps1
$ErrorActionPreference = "Stop"
$raiz = $PSScriptRoot
function Passo($comando) { Invoke-Expression $comando; if ($LASTEXITCODE -ne 0) { Set-Location $raiz; Write-Host "Falhou: $comando"; exit 1 } }

Set-Location "$raiz\scripts"
if (-not (Test-Path node_modules)) { Passo "npm install" }
Passo "node gerar-semente.mjs"
Set-Location "$raiz\app-mobile"
if (-not (Test-Path node_modules)) { Passo "npm install" }
Passo "npm run build"
Passo "npx firebase-tools deploy --only hosting"
Set-Location $raiz
Write-Host "Publicado em https://ibbaf-letras.web.app"
