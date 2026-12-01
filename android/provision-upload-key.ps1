#Requires -Version 7.0
param([string]$KeyDirectory = (Join-Path $env:USERPROFILE '.android-keys/xpot-upload'))

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$destination = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($KeyDirectory)
$relative = [IO.Path]::GetRelativePath($repo, $destination)
if (-not [IO.Path]::IsPathRooted($relative) -and $relative -notmatch '^\.\.([\/\\]|$)') {
    throw 'The signing key must be outside the repository.'
}
if (Test-Path -LiteralPath $destination) { throw 'Key directory already exists; preserve the existing key.' }
$tools = Get-Content -LiteralPath (Join-Path $env:USERPROFILE '.bubblewrap/config.json') -Raw | ConvertFrom-Json
$keytool = Join-Path $tools.jdkPath 'bin/keytool.exe'
if (-not (Test-Path -LiteralPath $keytool -PathType Leaf)) { throw 'Missing configured keytool.' }
$priorPassword = [Environment]::GetEnvironmentVariable('XPOT_ANDROID_STORE_PASSWORD', 'Process')
try {
    $password = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(36))
    $secure = ConvertTo-SecureString $password -AsPlainText -Force
    New-Item -Path $destination -ItemType Directory | Out-Null
    $keyPath = Join-Path $destination 'xpot-upload.p12'
    $passwordPath = Join-Path $destination 'password.dpapi'
    $secure | ConvertFrom-SecureString | Set-Content -LiteralPath $passwordPath -Encoding utf8NoBOM
    [Environment]::SetEnvironmentVariable('XPOT_ANDROID_STORE_PASSWORD', $password, 'Process')
    $password = $null
    $keyOutput = & $keytool -genkeypair -storetype PKCS12 -keystore $keyPath -storepass:env XPOT_ANDROID_STORE_PASSWORD -keypass:env XPOT_ANDROID_STORE_PASSWORD -alias upload -keyalg RSA -keysize 4096 -validity 10000 -dname 'CN=Xpot Upload, O=Skale Club LLC, C=US' 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'Upload key generation failed; inspect the new directory before retrying.' }
    $certificatePath = Join-Path $destination 'upload-certificate.der'
    $certificateOutput = & $keytool -exportcert -storetype PKCS12 -keystore $keyPath -storepass:env XPOT_ANDROID_STORE_PASSWORD -alias upload -file $certificatePath 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'Upload certificate export failed.' }
    $recovered = (Get-Content -LiteralPath $passwordPath -Raw).Trim() | ConvertTo-SecureString
    $roundtrip = [System.Net.NetworkCredential]::new('', $recovered).Password
    if ($roundtrip -cne [Environment]::GetEnvironmentVariable('XPOT_ANDROID_STORE_PASSWORD', 'Process')) {
        throw 'Protected password round-trip failed.'
    }
    $roundtrip = $null
    $fingerprint = ([regex]::Matches((Get-FileHash -LiteralPath $certificatePath -Algorithm SHA256).Hash, '..').Value) -join ':'
    @{ packageId = 'com.xpot.app'; keystore = $keyPath; protectedPassword = $passwordPath;
        uploadCertificateSha256 = $fingerprint; algorithm = 'RSA-4096'; passwordProtectedWith = 'Windows DPAPI CurrentUser';
        portableBackup = $false; created = $true } | ConvertTo-Json
} finally {
    [Environment]::SetEnvironmentVariable('XPOT_ANDROID_STORE_PASSWORD', $priorPassword, 'Process')
    if ($secure) { $secure.Dispose() }
    if ($recovered) { $recovered.Dispose() }
}
