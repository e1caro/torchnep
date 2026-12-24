# Installs Milop on this Windows, uses it, and takes it away again. windows.ps1 <Milop.exe> <folder for pictures>
param([string]$Exe, [string]$Out)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force $Out | Out-Null
$script:failed = 0
function Ok($cond, $what) { if ($cond) { "ok    $what" } else { "FAIL  $what"; $script:failed++ } }
function Until([scriptblock]$cond, $secs = 30) { for ($i = 0; $i -lt $secs * 2; $i++) { if (& $cond) { return $true }; Start-Sleep -Milliseconds 500 }; return $false }
function Milops { @(Get-CimInstance Win32_Process -Filter "Name='Milop.exe'") }
function Main { @(Milops | Where-Object { $_.CommandLine -notmatch '--ventana' }) }
function Windows { @(Milops | Where-Object { $_.CommandLine -match '--ventana' }) }
# The page holds a connection open once it has loaded and run.
function Live($port) { @(Get-NetTCPConnection -RemotePort $port -State Established -ErrorAction SilentlyContinue | Where-Object { (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName -match 'msedgewebview2' }).Count -gt 0 }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Picture($name) {
  $b = [System.Windows.Forms.SystemInformation]::VirtualScreen
  $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  [System.Drawing.Graphics]::FromImage($bmp).CopyFromScreen($b.Left, $b.Top, 0, 0, $bmp.Size)
  $bmp.Save((Join-Path (Resolve-Path $Out) $name), [System.Drawing.Imaging.ImageFormat]::Png)
}
$to = "$env:LOCALAPPDATA\Programs\Milop\Milop.exe"
$data = "$env:LOCALAPPDATA\Milop"
"sha256 " + (Get-FileHash $Exe -Algorithm SHA256).Hash.ToLower()

Start-Process -FilePath $Exe -ArgumentList '--instalar'
Ok (Until { (Test-Path $to) -and (Main).Count -eq 1 }) 'installs itself and starts the installed copy'
Ok ((Main)[0].ExecutablePath -eq $to) '...from its own folder'
Ok (Until { (Windows).Count -eq 1 }) 'the window opens'
Ok (Until { Live 47800 } 60) 'the interface has loaded in it'
Ok (Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Milop.lnk") 'it is in the start menu'
Ok (Test-Path (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Milop.lnk')) '...and on the desktop'
Ok ((Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').Milop -match 'oculto') 'it starts with Windows'
Ok ((Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Milop').DisplayName -eq 'Milop') 'it can be removed from Settings'
Start-Sleep 4; Picture 'primera-vez.png'
Ok ((Get-Item "$data\llave").Length -gt 60) 'the key of the data is locked by Windows'
Ok (@(Get-NetTCPConnection -State Listen -LocalPort 47800).LocalAddress -eq '127.0.0.1') 'the interface is only open to this computer'
Ok (@(Get-NetTCPConnection -State Listen -LocalPort 47802).LocalAddress -eq '127.0.0.1') '...and so is the door for Alexa'

Start-Process -FilePath $to; Start-Sleep 3
Ok ((Main).Count -eq 1) 'opening it again does not start a second one'
$w = (Windows)[0].ProcessId
(Get-Process -Id $w).CloseMainWindow() | Out-Null
Ok (Until { (Windows).Count -eq 0 }) 'the window closes'
Ok ((Main).Count -eq 1) '...and Milop stays by the clock'
Start-Process -FilePath $to
Ok (Until { (Windows).Count -eq 1 -and (Live 47800) } 60) 'opening it brings the window back'

# A newer version over it (the same program with a few bytes more).
Copy-Item $Exe newer.exe; $f = [IO.File]::Open((Resolve-Path newer.exe), 'Append'); $f.Write((New-Object byte[] 16), 0, 16); $f.Close()
$old = (Main)[0].ProcessId
Start-Process -FilePath .\newer.exe -ArgumentList '--instalar'
Ok (Until { $m = Main; $m.Count -eq 1 -and $m[0].ProcessId -ne $old -and $m[0].ExecutablePath -eq $to } 40) 'a newer version takes the place of the running one'
Ok ((Get-FileHash $to).Hash -eq (Get-FileHash newer.exe).Hash) '...on disk too'
Ok (Until { Live 47800 } 60) '...and opens the same data'

Start-Process -FilePath $to -ArgumentList '--desinstalar', '--sin-preguntar'
Ok (Until { (Milops).Count -eq 0 -and -not (Test-Path $to) }) 'it can be taken away'
Ok (-not (Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Milop.lnk")) '...with its shortcuts'
Ok (Test-Path "$data\milop.dat") '...and the data stays unless one says otherwise'
if (Test-Path "$data\milop.log") { Copy-Item "$data\milop.log" (Join-Path $Out 'milop.log'); 'log:'; Get-Content "$data\milop.log" }

# With invented data, for the picture, and a notification.
Start-Process -FilePath $Exe -ArgumentList '--datos', "$PWD\demo", '--demo', '--puerto', '47810', '--puerto-red', '47811', '--puerto-alexa', '-1'
Ok (Until { Live 47810 } 60) 'it runs with another folder too'
Start-Sleep 7; Picture 'ventana.png'
if (Test-Path demo\milop.log) { 'log:'; Get-Content demo\milop.log }
Get-Process Milop -ErrorAction SilentlyContinue | Stop-Process -Force
if ($script:failed) { throw "$script:failed failed" }
'all right'
