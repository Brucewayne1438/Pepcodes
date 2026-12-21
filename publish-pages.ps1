# Re-publishes the static site to GitHub Pages (https://brucewayne1438.github.io)
# after you change vendors, codes or pages in the admin on this computer.
# Run it by double-clicking "Publish to GitHub Pages.bat".
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$git = 'C:\Program Files\Git\cmd\git.exe'
$env:PATH = "C:\Users\cc\nodejs;$env:PATH"
$env:SITE_URL = 'https://brucewayne1438.github.io'

# Use the running local database if the website is open, otherwise start it just for this export
if (Get-NetTCPConnection -LocalPort 27027 -State Listen -ErrorAction SilentlyContinue) {
  $env:MONGO_URI = 'mongodb://127.0.0.1:27027/peptidecodes'
} else {
  Remove-Item Env:MONGO_URI -ErrorAction SilentlyContinue
  $env:LOCAL_DB = '1'
}

Write-Host "`n1/3 Building the static site..." -ForegroundColor Cyan
Push-Location "$root\client"; npm run build:static; if ($LASTEXITCODE) { throw 'Build failed' }; Pop-Location
Push-Location "$root\server"; npm run export-static; if ($LASTEXITCODE) { throw 'Export failed' }; Pop-Location

Write-Host "`n2/3 Copying files..." -ForegroundColor Cyan
$pages = "$root\github-pages"
Get-ChildItem $pages -Force | Where-Object Name -ne '.git' | Remove-Item -Recurse -Force
Copy-Item "$root\client\dist-static\*" $pages -Recurse -Force
Copy-Item "$root\client\dist-static\.nojekyll" $pages -Force

Write-Host "`n3/3 Uploading to GitHub..." -ForegroundColor Cyan
& $git -C $pages add -A
& $git -C $pages diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host 'Nothing changed since the last publish.' -ForegroundColor Yellow; exit 0 }
& $git -C $pages commit -q -m "Update site $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
& $git -C $pages push origin main
Write-Host "`nDone. The live site updates in about a minute: https://brucewayne1438.github.io" -ForegroundColor Green
