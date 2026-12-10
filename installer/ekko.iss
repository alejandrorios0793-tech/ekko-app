; EKKO — instalador de Windows (Inno Setup 6). Se arma con: node scripts/build-installer.js
; Instala para el usuario (sin pedir administrador) en %LOCALAPPDATA%\Programs\EKKO.
; Al actualizar nunca toca la carpeta data (configuración, cultos, canciones, videos).

#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
#ifndef StageDir
  #define StageDir "..\dist\app"
#endif

[Setup]
AppId={{6B1E2F3A-9C7D-4E58-A1B2-3F4C5D6E7A80}
AppName=EKKO
AppVersion={#AppVersion}
AppVerName=EKKO {#AppVersion}
AppPublisher=PANCA STUDIO
AppPublisherURL=https://panca.studio
AppSupportURL=https://panca.studio
AppCopyright=© PANCA STUDIO · Licencia GPL-3.0
VersionInfoCompany=PANCA STUDIO
VersionInfoDescription=EKKO - transmisiones para iglesias
DefaultDirName={localappdata}\Programs\EKKO
DefaultGroupName=EKKO
DisableProgramGroupPage=yes
DisableDirPage=auto
PrivilegesRequired=lowest
OutputDir=..\dist
OutputBaseFilename=EKKO-Setup-{#AppVersion}
SetupIconFile=..\public\icons\ekko.ico
UninstallDisplayIcon={app}\EKKO.exe
UninstallDisplayName=EKKO
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear acceso directo en el escritorio"; GroupDescription: "Accesos directos:"
Name: "startup"; Description: "Abrir EKKO al encender el computador"; GroupDescription: "Inicio:"; Flags: unchecked

[Files]
Source: "{#StageDir}\*"; DestDir: "{app}"; Excludes: "data\*"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{app}\data"

[Icons]
Name: "{autoprograms}\EKKO"; Filename: "{app}\EKKO.exe"; WorkingDir: "{app}"; IconFilename: "{app}\public\icons\ekko.ico"; Comment: "Transmisiones de la iglesia"
Name: "{autodesktop}\EKKO"; Filename: "{app}\EKKO.exe"; WorkingDir: "{app}"; IconFilename: "{app}\public\icons\ekko.ico"; Comment: "Transmisiones de la iglesia"; Tasks: desktopicon
Name: "{userstartup}\EKKO"; Filename: "{app}\EKKO.exe"; Parameters: "--startup"; WorkingDir: "{app}"; IconFilename: "{app}\public\icons\ekko.ico"; Tasks: startup

[Run]
Filename: "{app}\EKKO.exe"; Description: "Abrir EKKO ahora"; Flags: nowait postinstall skipifsilent
; actualización desde el botón de EKKO (/RELANZAR=1): se vuelve a abrir solo
Filename: "{app}\EKKO.exe"; Parameters: "--actualizado"; Flags: nowait; Check: Relanzar

[UninstallRun]
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -Command ""Get-CimInstance Win32_Process -Filter \""Name='node.exe'\"" | Where-Object {{ $_.ExecutablePath -eq '{app}\runtime\node.exe' } | ForEach-Object {{ Stop-Process -Id $_.ProcessId -Force }"""; Flags: runhidden; RunOnceId: "StopEkko"

[UninstallDelete]
Type: files; Name: "{userstartup}\EKKO.lnk"

[Code]
function Relanzar: Boolean;
begin
  Result := WizardSilent and (ExpandConstant('{param:relanzar|0}') = '1');
end;

// Antes de instalar o actualizar se cierra EKKO si está abierto (solo el Node de EKKO, nada más)
function PrepareToInstall(var NeedsRestart: Boolean): String;
var
  Code: Integer;
begin
  Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'),
    '-NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process -Filter \"Name=''node.exe''\" | Where-Object { $_.ExecutablePath -eq ''' + ExpandConstant('{app}') + '\runtime\node.exe'' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"',
    '', SW_HIDE, ewWaitUntilTerminated, Code);
  // se espera un momento a que Windows suelte los archivos de EKKO antes de reemplazarlos
  Sleep(2500);
  Result := '';
end;

// Avisa si OBS no está instalado (EKKO lo necesita y lo abre solo)
procedure CurPageChanged(CurPageID: Integer);
begin
  if (CurPageID = wpFinished) and not FileExists(ExpandConstant('{commonpf64}\obs-studio\bin\64bit\obs64.exe')) then
    SuppressibleMsgBox('EKKO trabaja junto con OBS Studio y lo abre solo.' + #13#10 + #13#10 +
      'No encontré OBS en este computador. Descárgalo gratis de obsproject.com e instálalo.', mbInformation, MB_OK, IDOK);
end;

// Al desinstalar se pregunta si se borran también los datos de la iglesia
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if (CurUninstallStep = usPostUninstall) and DirExists(ExpandConstant('{app}\data')) then
    if SuppressibleMsgBox('¿Borrar también la configuración, los cultos guardados, las canciones y los videos de EKKO?' + #13#10 + #13#10 +
      'Si vas a volver a instalar EKKO, elige No.', mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then
      DelTree(ExpandConstant('{app}'), True, True, True);
end;
