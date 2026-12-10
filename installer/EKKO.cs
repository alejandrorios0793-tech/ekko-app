// EKKO.exe — abre EKKO sin la ventana negra de comandos (usa el Node incluido en runtime\).
// Se compila con build-installer.js (csc.exe de Windows, sin instalar nada).
using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using System.Reflection;

[assembly: AssemblyTitle("EKKO")]
[assembly: AssemblyProduct("EKKO")]
[assembly: AssemblyCompany("PANCA STUDIO")]
[assembly: AssemblyCopyright("PANCA STUDIO - https://panca.studio - GPL-3.0")]

static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string node = Path.Combine(Path.Combine(dir, "runtime"), "node.exe");
        if (!File.Exists(node)) node = "node";
        string script = Path.Combine(Path.Combine(dir, "server"), "launcher.js");
        var psi = new ProcessStartInfo(node, "\"" + script + "\" " + string.Join(" ", args));
        psi.WorkingDirectory = dir;
        psi.UseShellExecute = false;
        psi.CreateNoWindow = true;
        try { Process.Start(psi); }
        catch (Exception e)
        {
            MessageBox.Show("No se pudo abrir EKKO.\n\n" + e.Message + "\n\nVuelve a instalar EKKO.", "EKKO", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
        return 0;
    }
}
