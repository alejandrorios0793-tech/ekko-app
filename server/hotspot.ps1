# EKKO — Wi-Fi propio del computador (Zona con cobertura inalámbrica móvil de Windows).
# Uso: hotspot.ps1 -Action status|on|off [-Ssid nombre] [-Pass clave]   → responde una línea JSON
param([string]$Action = 'status', [string]$Ssid = '', [string]$Pass = '')
$ErrorActionPreference = 'Stop'
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $methods = [System.WindowsRuntimeSystemExtensions].GetMethods()
  $asTaskOp = ($methods | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  $asTaskAction = ($methods | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
  function Await($op, $type) { $t = $asTaskOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }
  function AwaitAction($op) { $t = $asTaskAction.Invoke($null, @($op)); $t.Wait(-1) | Out-Null }

  $null = [Windows.Networking.Connectivity.NetworkInformation, Windows.Networking.Connectivity, ContentType = WindowsRuntime]
  $null = [Windows.Networking.NetworkOperators.NetworkOperatorTetheringManager, Windows.Networking.NetworkOperators, ContentType = WindowsRuntime]
  $profile = [Windows.Networking.Connectivity.NetworkInformation]::GetInternetConnectionProfile()
  if (-not $profile) { throw 'SIN_INTERNET' }
  try { $tm = [Windows.Networking.NetworkOperators.NetworkOperatorTetheringManager]::CreateFromConnectionProfile($profile) }
  catch { throw 'SIN_WIFI' }
  $resultType = [Windows.Networking.NetworkOperators.NetworkOperatorTetheringOperationResult]

  if ($Action -eq 'on') {
    if ($Ssid) {
      $cfg = $tm.GetCurrentAccessPointConfiguration()
      $cfg.Ssid = $Ssid
      if ($Pass) { $cfg.Passphrase = $Pass }
      AwaitAction ($tm.ConfigureAccessPointAsync($cfg))
    }
    if ($tm.TetheringOperationalState -ne 'On') {
      $r = Await ($tm.StartTetheringAsync()) $resultType
      if ($r.Status -ne 'Success') { throw "NO_INICIA:$($r.Status) $($r.AdditionalErrorMessage)" }
    }
  } elseif ($Action -eq 'off') {
    if ($tm.TetheringOperationalState -eq 'On') { $null = Await ($tm.StopTetheringAsync()) $resultType }
  }
  $c = $tm.GetCurrentAccessPointConfiguration()
  [pscustomobject]@{ ok = $true; on = ($tm.TetheringOperationalState -eq 'On'); ssid = $c.Ssid; pass = $c.Passphrase; clients = $tm.ClientCount; max = $tm.MaxClientCount } | ConvertTo-Json -Compress
} catch {
  [pscustomobject]@{ ok = $false; error = "$($_.Exception.Message)" } | ConvertTo-Json -Compress
}
