# FoodBridge AI - Clean Submission Packaging Script
# Generates a submission ZIP archive excluding build outputs, dependencies, binaries, and secrets.

param (
    [string]$OutputFile = "FoodBridge-AI-Clean-Submission.zip"
)

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
Write-Host "Packaging FoodBridge AI from root: $RootDir" -ForegroundColor Cyan

$AbsoluteOutputFile = Join-Path $RootDir $OutputFile
if (Test-Path $AbsoluteOutputFile) {
    Write-Host "Removing existing archive: $AbsoluteOutputFile" -ForegroundColor Yellow
    Remove-Item -Force $AbsoluteOutputFile
}

# Exclusion patterns (regex matching relative path)
$ExcludePatterns = @(
    '(^|[\\/])\.git([\\/]|$)',
    '(^|[\\/])node_modules([\\/]|$)',
    '(^|[\\/])target([\\/]|$)',
    '(^|[\\/])dist([\\/]|$)',
    '(^|[\\/])build([\\/]|$)',
    '(^|[\\/])out([\\/]|$)',
    '(^|[\\/])mysql_data([\\/]|$)',
    '(^|[\\/])mongo_data([\\/]|$)',
    '(^|[\\/])\.idea([\\/]|$)',
    '(^|[\\/])\.vscode([\\/]|$)',
    '(^|[\\/])logs([\\/]|$)',
    '(^|[\\/])\.env$',
    '(^|[\\/])\.env\.(local|development|test|production)',
    '\.jar$',
    '\.war$',
    '\.class$',
    '\.log$',
    '\.tmp$',
    '\.zip$',
    '\.tar\.gz$',
    'Thumbs\.db$',
    'desktop\.ini$'
)

# Collect all files
Write-Host "Scanning files..." -ForegroundColor Cyan
$AllFiles = Get-ChildItem -Path $RootDir -Recurse -File

$FilesToInclude = [System.Collections.Generic.List[System.IO.FileInfo]]::new()

foreach ($file in $AllFiles) {
    $relPath = $file.FullName.Substring($RootDir.Length).TrimStart('\', '/')
    $excluded = $false
    foreach ($pattern in $ExcludePatterns) {
        if ($relPath -match $pattern) {
            $excluded = $true
            break
        }
    }
    if (-not $excluded) {
        $FilesToInclude.Add($file)
    }
}

Write-Host "Found $($FilesToInclude.Count) source and configuration files to package." -ForegroundColor Green

# Create ZipArchive
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zipStream = [System.IO.File]::Open($AbsoluteOutputFile, [System.IO.FileMode]::Create)
$zipArchive = [System.IO.Compression.ZipArchive]::new($zipStream, [System.IO.Compression.ZipArchiveMode]::Create)

try {
    foreach ($file in $FilesToInclude) {
        $relPath = $file.FullName.Substring($RootDir.Length).TrimStart('\', '/').Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zipArchive, $file.FullName, $relPath, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
}
finally {
    $zipArchive.Dispose()
    $zipStream.Dispose()
}

$zipFileInfo = Get-Item $AbsoluteOutputFile
$zipSizeMb = [Math]::Round($zipFileInfo.Length / 1MB, 2)

Write-Host "Package created successfully!" -ForegroundColor Green
Write-Host "Output: $AbsoluteOutputFile ($zipSizeMb MB)" -ForegroundColor Green

# Validation check
Write-Host "Verifying archive integrity..." -ForegroundColor Cyan
$verifyArchive = [System.IO.Compression.ZipFile]::OpenRead($AbsoluteOutputFile)
try {
    $forbiddenFound = @()
    foreach ($entry in $verifyArchive.Entries) {
        if ($entry.FullName -match '(^|[\\/])(\.git([\\/]|$)|node_modules([\\/]|$)|target([\\/]|$)|dist([\\/]|$)|build([\\/]|$)|out([\\/]|$)|mysql_data([\\/]|$)|mongo_data([\\/]|$)|logs([\\/]|$)|hs_err.*|replay.*|\.env$|\.env\.(local|development|test|production)|\.jar$|\.war$|\.class$)') {
            $forbiddenFound += $entry.FullName
        }
    }
    if ($forbiddenFound.Count -gt 0) {
        Write-Host "WARNING: Forbidden files found in package: $($forbiddenFound -join ', ')" -ForegroundColor Red
        exit 1
    } else {
        Write-Host "Archive validation passed: 0 forbidden artifacts detected." -ForegroundColor Green
    }
}
finally {
    $verifyArchive.Dispose()
}
