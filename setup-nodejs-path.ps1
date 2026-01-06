# Script to permanently add Node.js to PATH
# Run this script as Administrator for permanent changes

# Check if D:\NodeJS exists
if (Test-Path "D:\NodeJS") {
    Write-Host "Found Node.js at D:\NodeJS" -ForegroundColor Green
    
    # Add to PATH for current session
    $env:Path += ";D:\NodeJS"
    Write-Host "Added to current session PATH" -ForegroundColor Green
    
    # Try to add to system PATH permanently (requires admin)
    try {
        $currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
        if ($currentPath -notlike "*D:\NodeJS*") {
            [Environment]::SetEnvironmentVariable("Path", $currentPath + ";D:\NodeJS", "User")
            Write-Host "Added D:\NodeJS to User PATH permanently!" -ForegroundColor Green
            Write-Host "Please restart your terminal for changes to take effect." -ForegroundColor Yellow
        } else {
            Write-Host "D:\NodeJS is already in your User PATH" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "Could not add to User PATH. You may need to run as Administrator." -ForegroundColor Red
        Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
    }
    
    # Create npm alias to use npm.cmd
    Set-Alias -Name npm -Value npm.cmd -Scope Global -Force -ErrorAction SilentlyContinue
    
    Write-Host "`nTesting npm..." -ForegroundColor Cyan
    npm --version
    
} else {
    Write-Host "Node.js not found at D:\NodeJS" -ForegroundColor Red
}

