# FHHWindows

**Software, systems, and ideas.**

FHHWindows is an independent software and systems studio based in Shanghai, China. This repository contains the public website, browser-based experiments, and FHH OS Desktop for Windows.

> **Current desktop release source:** 1.0.4. A version is considered publicly released only after its GitHub Actions build succeeds and both Windows assets are verified on the Releases page.

## Projects

- **FHH OS Desktop** — an Electron desktop workspace for Windows with a launcher, window manager, Notes, Calc, Focus timer, simulated Terminal, virtual File Manager, browser panel, settings and a small built-in game.
- **FHH Lab** — browser-based experiments that run locally in a modern browser.
- **FHH Website** — the public company and product site, designed as a static GitHub Pages project.

## Repository structure

```text
FHHWindows_Git/
├── .github/workflows/release-windows.yml
├── .idea/                         # local PyCharm settings; ignored by Git
├── assets/
│   ├── app.js
│   └── styles.css
├── desktop-app/
│   ├── package.json
│   ├── README.md
│   └── src/
│       ├── desktop.js
│       ├── desktop.css
│       ├── index.html
│       ├── main.js
│       └── preload.js
├── .gitignore
├── DEPLOYMENT-CHECKLIST.md
├── index.html
├── PUBLISHING-TO-GITHUB.md
└── README.md
```

The `.git` directory is created by Git when you clone the repository. It is intentionally not included in downloadable source bundles. Never delete it when updating an existing local clone.

## Website

The website is static HTML, CSS and JavaScript and is hosted with GitHub Pages. It does not require a backend, database, Python, or Flask. Open `index.html` in a browser for a local preview. The website loads its styles and scripts from `assets/`.

## FHH OS Desktop 1.0.4

FHH OS Desktop is an Electron application that runs on Windows 10/11. It is not a bootable operating system, a virtual machine, or a replacement for Windows.

### Included applications

- Desktop workspace, Start menu, taskbar and movable windows
- Notes with local autosave
- Calculator
- Focus timer with 15, 25 and 45 minute sessions
- Simulated Terminal with an allow-listed command set; it does not run Windows shell commands
- Virtual File Manager; it does not browse the user's real Windows filesystem
- Browser panel, settings, themes, changelog and About screen
- Flappy mini-game

The virtual workspace and preferences are stored locally in the Electron app's local storage. Back up important content before clearing application data or uninstalling.

### Run from source

Requirements: Windows 10/11 and Node.js LTS.

```powershell
cd desktop-app
npm install
npm start
```

### Build Windows packages

```powershell
npm run dist:win
```

The installer and portable executable are written to `desktop-app/release/`. See [`desktop-app/README.md`](desktop-app/README.md).

## Releases

Official downloads are distributed from [FHHWindows GitHub Releases](https://github.com/EydteFlorr/fhhwindows-site/releases). The website links target the latest release assets. A new desktop version is built by pushing a matching tag (for example `v1.0.4`). GitHub Actions verifies that the tag matches `desktop-app/package.json` before building.

Do not create or push `v1.0.4` if that tag already exists. Verify the release assets and test both EXE files before announcing the release.

## Security and product boundaries

- The Terminal is a simulator and must not evaluate user input or execute shell commands.
- The File Manager uses a virtual workspace and does not access personal Windows files.
- Electron renderer Node.js integration is disabled; context isolation and sandboxing are enabled.
- The browser panel displays external web pages. Do not enter sensitive credentials into untrusted sites.
- Builds may be unsigned, so Windows SmartScreen may show an unknown-publisher warning. Only install files from the official repository Releases page.

## Contact

Product feedback and collaboration: **huangjingxuan360@126.com**

---

© FHHWindows. All rights reserved.
