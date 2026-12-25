# FHH OS Desktop 1.0.4

FHH OS Desktop is an Electron-based desktop workspace for Windows 10/11, developed by FHHWindows. It runs as a normal Windows application; it is not a bootable operating system or a Windows replacement.

## Features

- Desktop workspace, Start menu, taskbar and movable application windows
- Notes with local autosave and a calculator
- FHH Focus timer with 15-, 25- and 45-minute sessions
- Simulated Terminal with a limited command allow-list (not a real shell)
- Virtual File Manager (does not browse personal Windows files)
- Browser panel, themes, wallpaper settings and local preferences
- Flappy mini-game and changelog

## Requirements

- Windows 10/11
- Node.js LTS and npm

## Run locally

```powershell
npm install
npm start
```

## Build Windows installer and portable executable

```powershell
npm run dist:win
```

Output is written to `release/`. The GitHub Actions workflow copies the generated files to stable release asset names: `FHH-OS-Desktop-Setup.exe` and `FHH-OS-Desktop-Portable.exe`.

## Versioning and release

The package version is `1.0.4`; the matching Git tag is `v1.0.4`. The workflow checks that these match before packaging. Before pushing a tag, verify it does not already exist. After the workflow succeeds, test both EXE assets from the GitHub Releases page.

## Data and security

Notes, virtual files and preferences are stored locally in the app's renderer storage. Back up important content before clearing app data. The Terminal is simulated and must never execute operating-system commands. The File Manager is virtual and does not access the real Windows filesystem. Electron uses context isolation, disabled Node integration and sandboxing. The embedded browser can display external websites; only visit pages you trust.

Windows builds may be unsigned and may trigger SmartScreen's unknown-publisher warning.
