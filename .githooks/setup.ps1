$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot/.."
$dir = '.tools/formatter'
New-Item -ItemType Directory -Force $dir | Out-Null
$archive = "$dir/biome.tgz"
if (!(Test-Path $archive)) {
    $ProgressPreference = 'SilentlyContinue'
    Invoke-WebRequest -UseBasicParsing 'https://registry.npmjs.org/@biomejs/cli-win32-x64/-/cli-win32-x64-2.6.12.tgz' -OutFile $archive
}
$sha = [Security.Cryptography.SHA512]::Create()
$hash = [Convert]::ToBase64String($sha.ComputeHash([IO.File]::ReadAllBytes((Resolve-Path $archive).Path)))
if ($hash -ne 'qhKrlRlhBo0gnkcWEgewBMBnq9Czv79vZvywR6PtVPO72KLdLF5pjsL+tOSSxXeCtHCCjObsEg+RLjF3L33sNw==') {
    throw "Invalid Biome download. Remove $archive and retry."
}
tar -xzf $archive -C $dir package/biome.exe
if ($LASTEXITCODE) { throw 'Cannot extract Biome' }
& "$dir/package/biome.exe" --version
if ($LASTEXITCODE) { throw 'Cannot run Biome' }
git config --local core.hooksPath .githooks
if ($LASTEXITCODE) { throw 'Cannot configure Git hooks' }
