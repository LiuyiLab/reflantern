$ErrorActionPreference = 'Stop'
dotnet publish -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=true -o out/package
if ($LASTEXITCODE) { throw 'Publish failed' }
Copy-Item ../office/target/release/glimmer-office.exe, ../office/target/Office-Licenses.txt out/package/
Copy-Item ../LICENSE, NOTICE.md out/package/
python guide.py
if ($LASTEXITCODE) { throw 'Guide generation failed' }
python ../privacy_scan.py --package windows/out/package
if ($LASTEXITCODE) { throw 'Blocked package' }
$compiler = 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'
& $compiler /Qp install.iss
if ($LASTEXITCODE) { throw 'Installer build failed' }
$installer = (Get-ChildItem out/release/*Setup.exe).FullName
$dest = Join-Path $env:RUNNER_TEMP "reflantern Check"
$shell = New-Object -ComObject WScript.Shell
$desktop = [Environment]::GetFolderPath('DesktopDirectory')
$old = Join-Path $desktop 'Muse Glimmer.lnk'
if ($env:GITHUB_ACTIONS -eq 'true' -and !(Test-Path $old)) {
    $legacy = $shell.CreateShortcut($old)
    $legacy.TargetPath = "$dest\MuseGlimmer.exe"
    $legacy.Save()
}
$inst = Start-Process $installer -ArgumentList @('/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART',"/DIR=""$dest""") -Wait -PassThru
if ($inst.ExitCode) {throw "Installation failed: $($inst.ExitCode)"}
$link = Join-Path $desktop '卷中灯 reflantern.lnk'
# WScript.Shell rejects non-ANSI paths on an English runner. Check the actual
# localized link and read its bytes under an ASCII alias without saving it.
if (!(Test-Path -LiteralPath $link -PathType Leaf)) {throw 'Missing localized desktop shortcut'}
$testLink = Join-Path $env:RUNNER_TEMP ("shortcut-"+[guid]::NewGuid().ToString("N")+".lnk")
Copy-Item -LiteralPath $link -Destination $testLink
if ((Get-FileHash -LiteralPath $testLink).Hash -ne (Get-FileHash -LiteralPath $link).Hash -or
    $shell.CreateShortcut($testLink).TargetPath -ne "$dest\MuseGlimmer.exe") {throw 'Wrong desktop shortcut'}
Write-Host 'PASS: localized desktop shortcut and exact executable path'
if ($legacy -and (Test-Path $old)) {throw 'Legacy shortcut still present'}
if ((Get-Item "$dest/MuseGlimmer.exe").VersionInfo.ProductName -ne '卷中灯 reflantern') {throw 'Wrong product name'}
foreach($name in @('MuseGlimmer.exe','glimmer-office.exe','Office-Licenses.txt','Guide.html','LICENSE','NOTICE.md')){
    if ((Get-FileHash "$dest/$name").Hash -ne (Get-FileHash "out/package/$name").Hash) { throw "Wrong payload: $name" }
}
python ../tests/mcp_stdio.py "$dest/MuseGlimmer.exe"
if ($LASTEXITCODE) { throw "Installed MCP check failed" }
Push-Location out
Remove-Item checks.txt -ErrorAction SilentlyContinue
$check = Start-Process "$dest/MuseGlimmer.exe" -ArgumentList '--check' -PassThru -Wait
Get-Content checks.txt
if ($check.ExitCode) {throw 'Installed client failed smoke test'}
$study = Start-Process "$dest/MuseGlimmer.exe" -ArgumentList '--check-study' -PassThru -Wait
if ($study.ExitCode) { if(Test-Path study-error.txt){ Get-Content study-error.txt }; throw 'Installed offline WebView2 study UI failed' }
Get-Content checks.txt -Tail 1
Write-Host 'PASS: installed study bridge, packaged JavaScript and WebView2'
if ($env:REFLANTERN_TEST_DOCX -eq '1') {
    Push-Location ../..
    try {
        New-Item -ItemType Directory -Force windows/out/recheck | Out-Null
        $env:READ_WORD = 'windows/out/research'
        $env:READ_CAPTION = 'windows/out/research'
        node tests/research-b.js tests/research/B windows/out/recheck
        if ($LASTEXITCODE) {throw 'Installed DOCX B failed'}
        node tests/research-c.js tests/research/C windows/out/recheck
        if ($LASTEXITCODE) {throw 'Installed DOCX C failed'}
    } finally { Pop-Location }
}
$render = Start-Process "$dest/MuseGlimmer.exe" -ArgumentList '--preview' -PassThru -Wait
if ($render.ExitCode) {throw 'Installed client failed to open its UI'}
$uninstall = Start-Process "$dest/unins000.exe" -ArgumentList '/VERYSILENT /NORESTART' -PassThru -Wait
if ($uninstall.ExitCode -or (Test-Path "$dest/MuseGlimmer.exe")) {throw 'Uninstall failed'}
Write-Host 'PASS: installation, UI, local inference and uninstallation'
Copy-Item package/Guide.html release/reflantern-3.3.1-r2-Windows-Guide.html
Get-ChildItem release -File | ForEach-Object { '{0}  {1}' -f (Get-FileHash $_.FullName).Hash.ToLower(),$_.Name } | Set-Content SHA256SUMS -Encoding ascii
Move-Item SHA256SUMS release/
Pop-Location
python ../privacy_scan.py --package windows/out/release
if ($LASTEXITCODE) {throw 'Blocked distribution'}
