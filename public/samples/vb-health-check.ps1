<#
  VB.NET health check: a first look at an unfamiliar solution.
  It only READS files. It changes nothing, sends nothing and prints no passwords.

  Usage:   powershell -ExecutionPolicy Bypass -File vb-health-check.ps1 -Path C:\Source\MyApp
  Save it: add   > report.txt

  Counts come from a text search, not from a compiler. Treat them as hints that show you where to look.
#>
param([Parameter(Mandatory = $true)][string]$Path)

$skip = '[\\/](bin|obj|packages|node_modules|\.git|\.vs)[\\/]'
$all = @(Get-ChildItem -LiteralPath $Path -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notmatch $skip })
$root = (Resolve-Path -LiteralPath $Path).ProviderPath
function Short($file) { $file.FullName.Substring($root.Length).TrimStart('\', '/') }

$projects = @($all | Where-Object { $_.Extension -eq '.vbproj' })
$code = @($all | Where-Object { $_.Extension -eq '.vb' -and $_.Name -notmatch '\.(Designer|g|g\.i)\.vb$' -and $_.Name -ne 'AssemblyInfo.vb' })
if ($code.Count -eq 0) { Write-Output "No VB.NET source files found in $root"; exit 1 }

Write-Output "VB.NET HEALTH CHECK"
Write-Output ("{0} VB.NET projects, {1} other projects, {2} source files (without designer files)" -f $projects.Count, @($all | Where-Object { $_.Extension -eq '.csproj' }).Count, $code.Count)

Write-Output "`n1. PROJECTS"
foreach ($p in $projects) {
  $text = [IO.File]::ReadAllText($p.FullName)
  $target = if ($text -match '<TargetFrameworks?>([^<]+)<') { $Matches[1] } elseif ($text -match '<TargetFrameworkVersion>([^<]+)<') { '.NET Framework ' + $Matches[1] } else { 'not stated' }
  $type = if ($text -match '<OutputType>([^<]+)<') { $Matches[1] } else { 'Library' }
  $strict = if ($text -match '<OptionStrict>([^<]+)<') { $Matches[1] } else { 'not set' }
  $cpu = @([regex]::Matches($text, '<PlatformTarget>([^<]+)<') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique) -join '/'
  if (-not $cpu) { $cpu = 'not set' }
  Write-Output ("  {0}`n     {1}, {2}, Option Strict {3}, CPU {4}" -f (Short $p), $target, $type, $strict, $cpu)
}

$checks = @(
  @('On Error Resume Next', 'hides failures: wrong data without a message', '^\s*On\s+Error\s+Resume\s+Next'),
  @('Other On Error GoTo', 'old error handling, hard to follow', '^\s*On\s+Error\s+GoTo\s+(?!0\b|-1)'),
  @('Catch without any code', 'the error disappears', 'EMPTYCATCH'),
  @('SQL joined with &', 'possible SQL injection, breaks on O''Brien', '"[^"]*\b(select|insert\s+into|update|delete\s+from)\b[^"]*"\s*&\s*[A-Za-z_]'),
  @('CDate, CDbl, CDec, Date.Parse', 'result depends on the regional settings', '\b(CDate|CDbl|CDec|Date\.Parse|DateTime\.Parse|Decimal\.Parse|Double\.Parse)\s*\('),
  @('CreateObject or GetObject', 'COM: must be installed, 32 or 64 bit matters', '\b(CreateObject|GetObject)\s*\('),
  @('DllImport or Declare', 'Windows or native code: check when you migrate', '<\s*DllImport|^\s*(Public|Private|Friend)?\s*Declare\s'),
  @('AddHandler', 'compare with the next line: possible memory leak', '^\s*AddHandler\s'),
  @('RemoveHandler', 'should exist for long-lived objects', '^\s*RemoveHandler\s'),
  @('Application.DoEvents', 'handlers can run twice at the same time', '\bDoEvents\s*\('),
  @('.Result or .Wait()', 'can freeze a window for ever', '\.Result\b(?!\s*=)|\.Wait\(\)'),
  @('BinaryFormatter', 'unsafe, and removed from modern .NET', '\bBinaryFormatter\b'),
  @('Password in code', 'check at once', '(?i)(password|pwd)\s*=\s*[^;"&\s]{3,};')
)
$count = @{}; $where = @{}; $sizes = @(); $longest = @()
foreach ($c in $checks) { $count[$c[0]] = 0; $where[$c[0]] = @{} }

foreach ($f in $code) {
  $lines = [IO.File]::ReadAllLines($f.FullName); $name = Short $f
  $sizes += [pscustomobject]@{ Lines = $lines.Count; File = $name }
  $start = -1; $title = ''; $catch = $false
  for ($i = 0; $i -lt $lines.Count; $i++) {
    $line = $lines[$i]
    if ($line -match "^\s*('|REM\s)" -or $line -match '^\s*$') { continue }
    # A Catch that is followed directly by End Try, Finally or another Catch does nothing.
    if ($catch -and $line -match '^\s*(End\s+Try|Finally|Catch)\b') { $count['Catch without any code']++; $where['Catch without any code'][$name] = 1 + $where['Catch without any code'][$name] }
    $catch = $line -match '^\s*Catch\b' -and $line -notmatch ':'
    foreach ($c in $checks) { if ($c[2] -ne 'EMPTYCATCH' -and $line -match $c[2]) { $count[$c[0]]++; $where[$c[0]][$name] = 1 + $where[$c[0]][$name] } }
    if ($line -match '^\s*((Public|Private|Friend|Protected|Shared|Overrides|Overridable|Overloads|Shadows|Async|Partial|NotOverridable|Iterator)\s+)*(Sub|Function)\s+(\w+)' -and $line -notmatch '\b(Declare|Delegate|MustOverride)\b') { $start = $i; $title = $Matches[4] }
    elseif ($start -ge 0 -and $line -match '^\s*End\s+(Sub|Function)\b') { if ($title -ne 'InitializeComponent') { $longest += [pscustomobject]@{ Lines = $i - $start + 1; Name = $title; File = $name } }; $start = -1 }
  }
}

Write-Output ("`n2. SIZE: {0:N0} lines" -f ($sizes | Measure-Object Lines -Sum).Sum)
Write-Output "  Largest files"
$sizes | Sort-Object Lines -Descending | Select-Object -First 5 | ForEach-Object { Write-Output ("  {0,7}  {1}" -f $_.Lines, $_.File) }
Write-Output "  Longest procedures"
$longest | Sort-Object Lines -Descending | Select-Object -First 5 | ForEach-Object { Write-Output ("  {0,7}  {1}   in {2}" -f $_.Lines, $_.Name, $_.File) }

Write-Output "`n3. WHAT TO LOOK AT"
foreach ($c in $checks) {
  if ($count[$c[0]] -eq 0) { continue }
  $top = $where[$c[0]].GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 1
  Write-Output ("  {0,6}  {1}: {2}`n          most in {3} ({4})" -f $count[$c[0]], $c[0], $c[1], $top.Key, $top.Value)
}

Write-Output "`n4. OUTSIDE THE CODE"
$refs = @($projects | ForEach-Object { [IO.File]::ReadAllText($_.FullName) })
Write-Output ("  {0} COM references, {1} DLL files with a fixed path, {2} NuGet package references" -f [regex]::Matches(($refs -join ''), '<COMReference ').Count, [regex]::Matches(($refs -join ''), '<HintPath>(?![^<]*packages\\)').Count, [regex]::Matches(($refs -join ''), '<PackageReference ').Count)
foreach ($n in 'app.config', 'web.config', 'packages.config') { $k = @($all | Where-Object { $_.Name -eq $n }).Count; if ($k) { Write-Output "  $k x $n" } }
$secret = @($all | Where-Object { $_.Extension -eq '.config' -and [IO.File]::ReadAllText($_.FullName) -match '(?i)(password|pwd)\s*=\s*[^;"\s]+' })
if ($secret.Count) { Write-Output ("  {0} .config files with a password in a connection string: {1}" -f $secret.Count, (($secret | Select-Object -First 5 | ForEach-Object { Short $_ }) -join ', ')) }
foreach ($e in '.aspx', '.xaml', '.rpt', '.rdlc', '.resx') { $k = @($all | Where-Object { $_.Extension -eq $e }).Count; if ($k) { Write-Output "  $k x *$e" } }
Write-Output "`nThe counts are hints from a text search. Open the places before you judge them."
