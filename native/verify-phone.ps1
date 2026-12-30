# Verify an APK without installing it or connecting to a device.
param(
    [string] $Apk = "$PSScriptRoot/app/build/outputs/apk/phone/app-phone.apk",
    [string] $Previous,
    [string] $BuildTools = "$env:ANDROID_HOME/build-tools/37.0.0"
)
$ErrorActionPreference = 'Stop'
$Apk = (Resolve-Path -LiteralPath $Apk).Path
function Get-FarzSigningDigest([string] $File) {
    $report = & "$BuildTools/apksigner.bat" verify --print-certs $File
    if ($LASTEXITCODE -ne 0) { throw 'Invalid APK signature' }
    $digest = $report | Select-String 'certificate SHA-256 digest: ([a-fA-F0-9]{64})'
    if (@($digest).Count -ne 1) { throw 'Expected one signing certificate' }
    return $digest.Matches[0].Groups[1].Value
}
$signer = Get-FarzSigningDigest $Apk
if ($Previous -and $signer -ne (Get-FarzSigningDigest $Previous)) {
    throw 'Signing certificate changed'
}
& "$BuildTools/zipalign.exe" -c -P 16 4 $Apk
if ($LASTEXITCODE -ne 0) { throw 'APK alignment failed' }

$info = & "$BuildTools/aapt.exe" dump badging $Apk
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect APK metadata' }
if (!($info -match "^package: name='com\.farz\.app\.debug'")) { throw 'Unexpected phone package' }
if ($info -match '^application-debuggable') { throw 'APK allows debugging' }
if ($info -match 'uses-permission.*(INTERNET|MANAGE_EXTERNAL_STORAGE|READ_MEDIA_AUDIO|SYSTEM_ALERT_WINDOW|ACCESS_MEDIA_LOCATION)') {
    throw 'Unexpected high-privilege or network permission'
}
$manifest = & "$BuildTools/aapt.exe" dump xmltree $Apk AndroidManifest.xml
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect manifest' }
foreach ($attribute in @('allowBackup','fullBackupContent','usesCleartextTraffic')) {
    if (!($manifest -match "android:$attribute\(.*\)=\(type 0x12\)0x0$")) { throw "Check $attribute" }
}
if (!($manifest -match 'android:dataExtractionRules')) { throw 'Missing backup rules' }
$entries = & "$BuildTools/aapt.exe" list $Apk
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect APK contents' }
if ($entries -match '(?i)(credentials\.json|\.jks|\.pem|\.keystore|\.p12|\.env|\.db|\.sqlite|\.key)$') {
    throw 'Potential private file in APK'
}
$info | Select-String '^package:|^sdkVersion:|^targetSdkVersion:|^native-code:|^uses-permission:'
Get-FileHash -Algorithm SHA256 -LiteralPath $Apk | Format-List
