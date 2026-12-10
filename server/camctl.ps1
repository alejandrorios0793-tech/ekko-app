# EKKO · control del enfoque de cámaras USB (DirectShow IAMCameraControl)
# Uso: powershell -File camctl.ps1 -Name "HD Pro Webcam C920" -Action get|auto|manual|set -Value 30   (o -Serve: una orden por línea "nombre|acción|valor")
param([string]$Name = "", [string]$Action = "get", [int]$Value = -1, [switch]$Serve)

$code = @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;

[ComImport, Guid("29840822-5B84-11D0-BD3B-00A0C911CE86"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ICreateDevEnum { [PreserveSig] int CreateClassEnumerator([In] ref Guid clsid, out IEnumMoniker e, int flags); }

[ComImport, Guid("C6E13370-30AC-11d0-A18C-00A0C9118956"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAMCameraControl {
  [PreserveSig] int GetRange(int p, out int min, out int max, out int step, out int def, out int caps);
  [PreserveSig] int Set(int p, int value, int flags);
  [PreserveSig] int Get(int p, out int value, out int flags);
}

[ComImport, Guid("55272A00-42CB-11CE-8135-00AA004BB851"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IPropertyBag {
  [PreserveSig] int Read([MarshalAs(UnmanagedType.LPWStr)] string name, ref object val, IntPtr log);
  [PreserveSig] int Write([MarshalAs(UnmanagedType.LPWStr)] string name, ref object val);
}

public static class EkkoCam {
  const int FOCUS = 6, AUTO = 1, MANUAL = 2;
  static string Q(string s) { return "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"") + "\""; }

  public static string Run(string filter, string action, int setValue) {
    var devEnum = (ICreateDevEnum)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("62BE5D10-60EB-11d0-BD3B-00A0C911CE86")));
    Guid cat = new Guid("860BB310-5D01-11d0-BD3B-00A0C911CE86");
    IEnumMoniker em;
    devEnum.CreateClassEnumerator(ref cat, out em, 0);
    var res = new List<string>();
    if (em == null) return "[]";
    var mon = new IMoniker[1];
    while (em.Next(1, mon, IntPtr.Zero) == 0) {
      object bagObj; Guid bagId = typeof(IPropertyBag).GUID;
      mon[0].BindToStorage(null, null, ref bagId, out bagObj);
      object v = null; ((IPropertyBag)bagObj).Read("FriendlyName", ref v, IntPtr.Zero);
      string name = v as string;
      if (filter.Length > 0 && !string.Equals(name, filter, StringComparison.OrdinalIgnoreCase)) continue;
      object filt = null; Guid fid = new Guid("56a86895-0ad4-11ce-b03a-0020af0ba770");
      try { mon[0].BindToObject(null, null, ref fid, out filt); } catch { res.Add("{\"name\":" + Q(name) + ",\"supported\":false}"); continue; }
      var cc = filt as IAMCameraControl;
      int min, max, step, def, caps, val, flags;
      if (cc == null || cc.GetRange(FOCUS, out min, out max, out step, out def, out caps) != 0 || (caps & AUTO) == 0) {
        res.Add("{\"name\":" + Q(name) + ",\"supported\":false}");
      } else {
        cc.Get(FOCUS, out val, out flags);
        if (action == "manual") cc.Set(FOCUS, val, MANUAL);
        else if (action == "auto") cc.Set(FOCUS, val, AUTO);
        else if (action == "set") cc.Set(FOCUS, Math.Max(min, Math.Min(max, setValue)), MANUAL);
        cc.Get(FOCUS, out val, out flags);
        res.Add("{\"name\":" + Q(name) + ",\"supported\":true,\"auto\":" + ((flags & AUTO) != 0 ? "true" : "false") + ",\"value\":" + val + ",\"min\":" + min + ",\"max\":" + max + "}");
      }
      if (filt != null) Marshal.ReleaseComObject(filt);
    }
    return "[" + string.Join(",", res.ToArray()) + "]";
  }
}
"@

try {
  Add-Type -TypeDefinition $code -Language CSharp -ErrorAction Stop
  [Console]::OutputEncoding = [Text.Encoding]::UTF8
  if ($Serve) { while ($null -ne ($line = [Console]::In.ReadLine())) { $p = $line.Split("|"); try { Write-Output ([EkkoCam]::Run($p[0], $p[1], [int]$p[2])) } catch { Write-Output ("{""error"":" + (ConvertTo-Json $_.Exception.Message) + "}") }; [Console]::Out.Flush() } } else { Write-Output ([EkkoCam]::Run($Name, $Action, $Value)) }
} catch {
  Write-Output ('{"error":' + (ConvertTo-Json $_.Exception.Message) + '}')
}
