$env:JAVA_HOME = "$PSScriptRoot\jdk21\jdk-21.0.2+13"
$env:_JAVA_OPTIONS = "-Djava.io.tmpdir=`"$PSScriptRoot\tmp`""

# Make sure tmp directory exists
if (!(Test-Path "$PSScriptRoot\tmp")) {
    New-Item -ItemType Directory -Path "$PSScriptRoot\tmp" -Force | Out-Null
}

$adb = "$env:USERPROFILE\AppData\Local\Android\Sdk\platform-tools\adb.exe"

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "   SANVAHAN ANDROID AUTOMATED RUNNER" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# 1. Detect connected devices
Write-Host "Detecting USB-connected Android devices..." -ForegroundColor Yellow
$devicesList = & $adb devices
$devices = $devicesList | Select-String -Pattern "\bdevice\b"

if (-not $devices) {
    Write-Host "ERROR: No USB-connected Android device detected!" -ForegroundColor Red
    Write-Host "Please check:" -ForegroundColor Yellow
    Write-Host "  1. Your phone is connected via USB." -ForegroundColor Yellow
    Write-Host "  2. Developer Options & USB Debugging are enabled on your phone." -ForegroundColor Yellow
    Write-Host "  3. You accepted the 'Allow USB debugging' prompt on your phone screen." -ForegroundColor Yellow
    Exit 1
}

Write-Host "Found device(s):" -ForegroundColor Green
$devices | ForEach-Object { Write-Host "  $($_.Line)" -ForegroundColor Green }

# 2. Ask user if they want Live Reload (Hot Reload) or Standard build
Write-Host ""
Write-Host "Select execution mode:" -ForegroundColor Cyan
Write-Host "  [1] Live Reload (Recommended for Development: instant web updates)"
Write-Host "  [2] Production Build (Compile static offline APK)"
$choice = Read-Host "Enter choice [1 or 2, default is 1]"
if ($choice -ne "2") { $choice = "1" }

if ($choice -eq "1") {
    Write-Host "Running in LIVE RELOAD mode..." -ForegroundColor Green
    npm run build
    npx cap sync
    
    # Expose reverse port forwarding
    Write-Host "Setting up USB port-reversing for hot-reload on port 5173..." -ForegroundColor Yellow
    & $adb reverse tcp:5173 tcp:5173
    
    # Run with live reload targeting localhost:5173
    npx cap run android -l --host=localhost --port=5173 --no-sync
} else {
    Write-Host "Running in PRODUCTION BUILD mode..." -ForegroundColor Green
    npm run build
    npx cap sync
    npx cap run android --no-sync
}
