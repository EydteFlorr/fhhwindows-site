# FHHWindows

**FHH OS Desktop 1.0.5 — A focused productivity workspace for Windows.**

FHHWindows builds calm, practical desktop software. FHH OS Desktop is not a replacement for Windows; it is a focused layer for planning work, finding information and managing a personal workspace.

## What is included

- **FHH Workspace** — a daily overview of open tasks, completed work and note length, with direct actions.
- **FHH Search** — local search across saved tasks, quick notes and the virtual file workspace. Search queries remain on the device.
- **FHH Tasks** — lightweight task capture and completion tracking.
- **FHH Focus** — timed focus and break sessions.
- **FHH Control Center** — centralized theme, desktop emblem and taskbar preferences.
- **Local files and notes** — virtual workspace and quick notes stored locally.
- **Web shortcuts** — opens trusted HTTP/HTTPS destinations in the user's Windows default browser. No embedded webview.

## Design principles

1. Useful before decorative: each main app should solve a recognizable workflow problem.
2. Calm by default: a small number of clear entry points and restrained motion.
3. Local-first: tasks, notes, settings and virtual files stay in local application storage.
4. Safe boundaries: external websites open in the system browser; renderer code does not receive Node.js access.

## Project structure

```text
FHHWindows_Git/
├── .github/workflows/release-windows.yml
├── assets/
├── desktop-app/
│   ├── package.json
│   └── src/
│       ├── index.html
│       ├── desktop.css
│       ├── desktop.js
│       ├── main.js
│       └── preload.js
├── index.html
├── README.md
├── DEPLOYMENT-CHECKLIST.md
└── PUBLISHING-TO-GITHUB.md
```

## Run locally

Requirements: Node.js LTS and npm.

```powershell
cd desktop-app
npm install
npm start
```

Build Windows installer and portable package:

```powershell
npm run dist:win
```

## Keyboard shortcuts

- `Ctrl + K` — open FHH Search.
- `Ctrl + Alt + W` — open FHH Workspace.
- `Ctrl + Alt + Shift + C` — open Control Center.

## Release

Push source to `main`, then create and push a version tag such as `v1.0.5`. GitHub Actions builds Windows installer and portable executables and attaches them to a GitHub Release. Review `.github/workflows/release-windows.yml` before publishing.

## Privacy and limitations

FHH OS Desktop 1.0.5 stores its workspace data locally. It does not sync between devices, provide cloud backup, or index arbitrary Windows folders. FHH Search indexes only tasks, quick notes and files created inside its virtual workspace.

## License

Unless a separate license file says otherwise, this repository is distributed without an open-source license.
