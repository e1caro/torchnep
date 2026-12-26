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
  if ($env:PICTURES) { # for whoever cannot open the files of a run
    $small = New-Object System.Drawing.Bitmap $bmp, 800, ([int](800 * $bmp.Height / $bmp.Width)); $m = New-Object IO.MemoryStream
    $small.Save($m, [System.Drawing.Imaging.ImageFormat]::Jpeg); Write-Host "PICTURE $name $([Convert]::ToBase64String($m.ToArray()))"
  }
}
$to = "$env:LOCALAPPDATA\Programs\Milop\Milop.exe"
$data = "$env:LOCALAPPDATA\Milop"
"sha256 " + (Get-FileHash $Exe -Algorithm SHA256).Hash.ToLower()

Start-Process -FilePath $Exe -ArgumentList '--instalar'
Ok (Until { $m = Main; $m.Count -eq 1 -and $m[0].ExecutablePath -eq $to }) 'installs itself and starts the installed copy'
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

# The window, with a real mouse: no bar, and the page moves it, makes it large and closes it.
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Threading;
public static class Win {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Rr, B; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out R r);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e);
  static void B(uint f) { mouse_event(f, 0, 0, 0, UIntPtr.Zero); Thread.Sleep(40); }
  public static void Click(int x, int y, int n) { SetCursorPos(x, y); mouse_event(1, 1, 0, 0, UIntPtr.Zero); Thread.Sleep(300); for (int i = 0; i < n; i++) { B(2); B(4); } Thread.Sleep(900); }
  public static void Drag(int x, int y, int dx, int dy) { SetCursorPos(x, y); mouse_event(1, 1, 0, 0, UIntPtr.Zero); Thread.Sleep(300); B(2); for (int i = 1; i <= 20; i++) { SetCursorPos(x + dx * i / 20, y + dy * i / 20); Thread.Sleep(40); } Thread.Sleep(200); B(4); Thread.Sleep(900); }
}
'@
function Handle { (Get-Process -Id (Windows)[0].ProcessId).MainWindowHandle }
function At { $r = New-Object Win+R; [Win]::GetWindowRect((Handle), [ref]$r) | Out-Null; $r }
function Say($r) { "$($r.L),$($r.T) $($r.Rr - $r.L)x$($r.B - $r.T)" }
[Win]::SetForegroundWindow((Handle)) | Out-Null; if ([Win]::IsZoomed((Handle))) { $r = At; [Win]::Click($r.Rr - 69, $r.T + 15, 1) }
$c = New-Object Win+R; [Win]::GetClientRect((Handle), [ref]$c) | Out-Null; $r = At
Ok ([Math]::Abs(($r.B - $r.T) - $c.B) -le 2) "the window has no bar of its own: $(Say $r), the page $($c.Rr)x$($c.B)"
[Win]::Drag($r.L + 300, $r.T + 12, -60, 40); $n = At
Ok ([Math]::Abs($n.L - $r.L + 60) -le 25 -and [Math]::Abs($n.T - $r.T - 40) -le 25) "it is moved by the top: $(Say $r) to $(Say $n)"
[Win]::Drag($n.Rr - 2, $n.T + 300, -80, 0); $r = At
Ok ([Math]::Abs($n.Rr - $r.Rr - 80) -le 25 -and $r.L -eq $n.L) "its edges stretch it: $(Say $n) to $(Say $r)"
Picture 'sin-barra.png'
[Win]::Click($r.L + 300, $r.T + 12, 2); Ok ([Win]::IsZoomed((Handle))) 'two clicks at the top make it large'
Picture 'grande.png'
$n = At; $a = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
[Win]::Click([Math]::Min($n.Rr, $a.Right) - 69, [Math]::Max($n.T, $a.Top) + 15, 1); Ok (-not [Win]::IsZoomed((Handle)) -and (Say (At)) -eq (Say $r)) "its button gives it its size back: $(Say (At))"
$h = Handle; [Win]::Click($r.Rr - 115, $r.T + 15, 1); Ok ([Win]::IsIconic($h)) 'its button takes it away to the taskbar'
Start-Process -FilePath $to; Ok (Until { -not [Win]::IsIconic($h) } 10) '...and opening Milop brings it back'; Start-Sleep 1
$r = At; [Win]::Click($r.Rr - 23, $r.T + 15, 1)
Ok (Until { (Windows).Count -eq 0 }) 'its button closes it'
Ok ((Main).Count -eq 1) '...and Milop stays by the clock'
Start-Process -FilePath $to
Ok (Until { (Windows).Count -eq 1 -and (Live 47800) } 60) 'opening it brings the window back'
Ok (Until { (Say (At)) -eq (Say $r) } 10) "...where it was: $(Say $r), now $(Say (At))"
(Get-Process -Id (Windows)[0].ProcessId).CloseMainWindow() | Out-Null
Ok (Until { (Windows).Count -eq 0 }) 'Windows can close it too'
Start-Process -FilePath $to; Until { (Windows).Count -eq 1 -and (Live 47800) } 60 | Out-Null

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

# The screens off and on again. Without a window, Milop writes the address of its interface, with the key to it.
Add-Type 'using System; using System.Runtime.InteropServices; public static class Hand { [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e); public static void Move() { mouse_event(1, 5, 5, 0, UIntPtr.Zero); } }'
$script:web = @{}
function Quiet($port, $dir) {
  Start-Process -FilePath $Exe -ArgumentList '--sin-ventana', '--datos', "$PWD\$dir", '--puerto', "$port", '--puerto-red', "$($port + 1)", '--puerto-alexa', '-1' -RedirectStandardOutput "$dir.txt" -RedirectStandardError "$dir.log"
  if (-not (Until { (Get-Content "$dir.txt" -Raw -ErrorAction SilentlyContinue) -match '\S' })) { throw "it does not start: $(Get-Content "$dir.log" -Raw)" }
  $url = (Get-Content "$dir.txt" -Raw).Trim(); Invoke-WebRequest $url -SessionVariable s -TimeoutSec 30 | Out-Null
  $script:web[$port] = @{ at = ([Uri]$url).GetLeftPart('Authority'); session = $s }
}
function Tell($port, $action) {
  $w = $script:web[$port]
  (Invoke-RestMethod "$($w.at)/api/control" -Method Post -WebSession $w.session -Headers @{ 'X-Milop' = '1' } -ContentType 'application/json' -Body "{`"device`":`"*`",`"action`":`"$action`"}" -TimeoutSec 60).text
}
function Dark($port) {
  $w = $script:web[$port]; $l = Invoke-RestMethod "$($w.at)/api/status" -WebSession $w.session -TimeoutSec 60
  [bool]@($l | ForEach-Object { $_ })[0].dark
}
function Light { # how much light there is in the whole screen
  $b = [System.Windows.Forms.SystemInformation]::VirtualScreen; $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  [System.Drawing.Graphics]::FromImage($bmp).CopyFromScreen($b.Left, $b.Top, 0, 0, $bmp.Size)
  $sum = 0; for ($x = 3; $x -lt $b.Width; $x += 37) { for ($y = 3; $y -lt $b.Height; $y += 37) { $c = $bmp.GetPixel($x, $y); $sum += $c.R + $c.G + $c.B } }; $sum
}
Quiet 47820 'noche'
$said = Tell 47820 'dark'; Ok ($said -match '^Pantallas.* apagadas') "it turns the screens off: $said"
Start-Sleep 4; Ok (Dark 47820) '...and they stay off while nobody touches anything'
[Hand]::Move(); Ok (Until { -not (Dark 47820) } 10) '...until the mouse moves'
$said = Tell 47820 'bright'; Ok ($said -match '^Pantallas.* encendidas') "it turns them on: $said"

$env:MILOP_TAPAR = '1' # as in a computer that would go to sleep with its screen off: they are covered instead
Quiet 47830 'tapada'; Remove-Item env:MILOP_TAPAR
$before = Light; $said = Tell 47830 'dark'
Ok (Until { (Light) -eq 0 } 10) "a computer that would go to sleep has its screens covered in black: $said $before before, $(Light) now"; Picture 'tapada.png'
Start-Sleep 3; Ok ((Dark 47830) -and (Light) -eq 0) '...and they stay so'
[Hand]::Move(); Ok (Until { (Light) -gt 0 } 10) '...until somebody is there'
Tell 47830 'dark' | Out-Null; Start-Sleep 4; Ok ((Light) -eq 0) '...and again'
Tell 47830 'bright' | Out-Null; Ok (Until { (Light) -gt 0 -and -not (Dark 47830) } 10) '...until it is asked for'
foreach ($d in 'noche', 'tapada') { "log of ${d}:"; Get-Content "$d.log" }
if (Test-Path demo\milop.log) { 'log:'; Get-Content demo\milop.log }
Get-Process Milop -ErrorAction SilentlyContinue | Stop-Process -Force
if ($script:failed) { throw "$script:failed failed" }
'all right'
