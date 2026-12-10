' EKKO - abre el programa sin la ventana negra de comandos.
' Lo usan el acceso directo del escritorio y el inicio con Windows.
Option Explicit
Dim sh, fso, dir, args, rc, i
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir

rc = sh.Run("cmd /c where node", 0, True)
If rc <> 0 Then
  MsgBox "Falta Node.js." & vbCrLf & vbCrLf & "Descargalo de https://nodejs.org (version LTS), instalalo y abre EKKO de nuevo.", vbExclamation, "EKKO"
  WScript.Quit 1
End If

If Not fso.FolderExists(dir & "\node_modules") Then
  ' primera vez: se instala con una ventana visible para que se vea el avance
  rc = sh.Run("cmd /c title Instalando EKKO && echo Instalando EKKO por primera vez, espera un momento... && npm install --omit=dev", 1, True)
End If

args = ""
For i = 0 To WScript.Arguments.Count - 1
  args = args & " " & WScript.Arguments(i)
Next
sh.Run "node server\launcher.js" & args, 0, False
