using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

// Windows runs a screensaver with /s to show it, /c for its settings and /p for the small preview. Opened by hand it is the editor.
static class Program
{
    public static readonly string Home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TankArch");
    public static string Files;

    [STAThread]
    static void Main(string[] args)
    {
        string mode = args.Length == 0 ? "/c" : args[0].ToLowerInvariant();
        if (mode.StartsWith("/p")) return;
        Files = Path.Combine(Home, Assembly.GetExecutingAssembly().ManifestModule.ModuleVersionId.ToString("N"));
        Unpack();
        AppDomain.CurrentDomain.AssemblyResolve += (s, e) => { string dll = Path.Combine(Files, new AssemblyName(e.Name).Name + ".dll"); return File.Exists(dll) ? Assembly.LoadFrom(dll) : null; };
        Application.EnableVisualStyles();
        if (mode.StartsWith("/s")) Saver(); else Application.Run(new Window("", false));
    }
    static void Saver()
    {
        Cursor.Hide();
        foreach (Screen screen in Screen.AllScreens) new Window("#screensaver", true) { Bounds = screen.Bounds }.Show();
        Leave.Watch();
        Application.Run();
    }
    // The page and its libraries travel inside the file. One folder for each version, complete or absent.
    static void Unpack()
    {
        if (Directory.Exists(Files)) return;
        string part = Files + "." + Process.GetCurrentProcess().Id;
        using (Stream pack = Assembly.GetExecutingAssembly().GetManifestResourceStream("pack.zip")) using (var zip = new ZipArchive(pack)) zip.ExtractToDirectory(part);
        try { Directory.Move(part, Files); } catch (IOException) when (Directory.Exists(Files)) { Directory.Delete(part, true); }
    }
}

// The page takes keyboard and mouse for itself, so the last input is asked to Windows.
static class Leave
{
    [StructLayout(LayoutKind.Sequential)] struct Input { public uint Size, Time; }
    [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref Input input);
    static uint Last() { var i = new Input { Size = 8 }; GetLastInputInfo(ref i); return i.Time; }

    public static void Watch()
    {
        var clock = Stopwatch.StartNew(); uint last = Last(); Point at = Cursor.Position;
        var timer = new Timer { Interval = 100 };
        timer.Tick += (s, e) =>
        {
            uint now = Last(); Point here = Cursor.Position; bool still = here == at, far = Math.Abs(here.X - at.X) + Math.Abs(here.Y - at.Y) > 10;
            if (clock.ElapsedMilliseconds < 800) { last = now; at = here; return; }
            if (now != last && (still || far)) Application.Exit(); // a mouse that trembles is not a person
            last = now;
        };
        timer.Start();
    }
}

sealed class Window : Form
{
    const string Host = "tankarch.invalid"; // never looked up: it stands for the folder of the page
    readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(10, 18, 48) };

    public Window(string hash, bool saver)
    {
        Text = "TankArch"; BackColor = Color.FromArgb(10, 18, 48); Controls.Add(web);
        if (saver) { FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.Manual; ShowInTaskbar = false; TopMost = true; }
        else { ClientSize = new Size(1280, 760); StartPosition = FormStartPosition.CenterScreen; }
        Load += async (s, e) =>
        {
            try
            {
                string chip = RuntimeInformation.ProcessArchitecture.ToString().ToLowerInvariant();
                CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(Program.Files, chip));
                await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Home, "data")));
                CoreWebView2 page = web.CoreWebView2;
                page.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Program.Files, "www"), CoreWebView2HostResourceAccessKind.Deny);
                page.Settings.AreDefaultContextMenusEnabled = page.Settings.AreDevToolsEnabled = page.Settings.IsStatusBarEnabled = false;
                page.NavigationStarting += (x, n) => { if (new Uri(n.Uri).Host != Host) n.Cancel = true; };
                page.NewWindowRequested += (x, n) => n.Handled = true;
                page.ContainsFullScreenElementChanged += (x, n) => Fill(page.ContainsFullScreenElement);
                page.WebMessageReceived += (x, m) => { if (m.TryGetWebMessageAsString() == "screensaver") Install(); };
                page.Navigate("https://" + Host + "/index.html" + hash);
            }
            catch (WebView2RuntimeNotFoundException) { if (!saver) MessageBox.Show("TankArch needs the WebView2 Runtime of Microsoft Edge:\nhttps://go.microsoft.com/fwlink/p/?LinkId=2124703", Text); }
        };
    }
    void Fill(bool on) { WindowState = FormWindowState.Normal; FormBorderStyle = on ? FormBorderStyle.None : FormBorderStyle.Sizable; if (on) WindowState = FormWindowState.Maximized; }

    // Copied where it will not be moved from, then handed to the screensaver settings of Windows.
    static void Install()
    {
        string here = Assembly.GetExecutingAssembly().Location, kept = Path.Combine(Program.Home, "TankArch.scr");
        try { if (!string.Equals(here, kept, StringComparison.OrdinalIgnoreCase)) File.Copy(here, kept, true); }
        catch (IOException e) { MessageBox.Show(e.Message, "TankArch"); return; }
        Process.Start("rundll32.exe", "desk.cpl,InstallScreenSaver " + kept);
    }
}
