# FHH OS Desktop

FHH OS Desktop is an Electron-based Windows desktop workspace that brings the FHH desktop concept into a standalone application.

## Included in this first desktop build

- Desktop workspace, app icons, Start menu and taskbar
- Movable application windows with minimize and close controls
- FHH Notes with local autosave
- FHH Calc with basic arithmetic
- FHH Terminal with a safe, simulated command allow-list (not a real shell)
- File Manager-style workspace overview (does not browse private Windows files)
- Settings with dark/light appearance
- About / build information

This is a desktop environment application that runs on Windows. It is not a replacement for Windows, a bootable operating system, or a virtual machine. The File Manager is currently a workspace overview and does not access the user's real filesystem.

## Requirements to build on Windows 10/11

1. Install Node.js LTS from https://nodejs.org/.
2. Open this `desktop-app` folder in a terminal (PowerShell is fine).
3. Install dependencies:

   ```powershell
   npm install
   ```

4. Run the app during development:

   ```powershell
   npm start
   ```

5. Build both Windows distributables:

   ```powershell
   npm run dist:win
   ```

6. Find the output in `release/`:
   - `FHH-OS-Desktop-1.0.0-x64.exe` — NSIS installer
   - `FHH-OS-Desktop-1.0.0-Portable.exe` — portable executable

The exact architecture suffix may differ. The first build is unsigned, so Windows SmartScreen may show an unknown-publisher warning. Do not bypass warnings for software you do not trust; only test builds you created yourself.

## Publishing downloads

The repository includes `.github/workflows/release-windows.yml`. After the source has been pushed to GitHub, create and push a version tag such as `v1.0.0`. GitHub Actions will build the Windows installer and portable EXE on a Windows runner and publish both as assets in a GitHub Release. The website Downloads buttons point to the stable asset names used by that workflow.

## Security notes

The renderer uses context isolation, no Node integration, a restrictive Content Security Policy, and a minimal preload bridge. The terminal is simulated and never runs operating-system commands. The file manager is currently a sample workspace view, not a real file browser.
