# FHHWindows — Software, systems, and ideas

The FHHWindows public website and the FHH OS Desktop application project.

## Project structure

```text
FHHWindows_Website/
├── index.html                 # Public website (GitHub Pages)
├── assets/
│   ├── styles.css
│   └── app.js
└── desktop-app/               # Windows desktop application source
    ├── package.json
    ├── README.md
    └── src/
        ├── index.html
        ├── desktop.css
        ├── desktop.js
        ├── main.js
        └── preload.js
```

## Website

This is a static HTML, CSS and JavaScript site. Open `index.html` locally to preview it, or publish the repository through GitHub Pages. No Python, Flask, database, or build step is required for the website.

The Downloads section currently marks FHH OS Desktop and the standalone apps as Coming Soon. Do not add download links until Windows builds have been tested and uploaded to GitHub Releases.

## FHH OS Desktop

The `desktop-app/` directory contains an Electron desktop application project. It includes a desktop workspace, Start menu, taskbar, movable app windows, Notes, Calc, a safe simulated Terminal, a workspace-style File Manager, Settings, and About.

To build on Windows 10/11:

1. Install Node.js LTS: https://nodejs.org/
2. Open PowerShell in `desktop-app/`.
3. Run `npm install`.
4. Run `npm start` to test the app.
5. Run `npm run dist:win` to create the Windows installer and portable executable.
6. Find the files in `desktop-app/release/`.

See `desktop-app/README.md` for details, limitations and publishing steps.

## Important product scope

FHH OS Desktop is an application that runs on top of Windows. It is not a replacement for Windows, a bootable OS image, or a virtual machine. The current File Manager is a safe workspace overview and does not browse personal Windows files. The Terminal is simulated and does not execute shell commands.


## Public software downloads

FHH OS Desktop Windows builds are published through GitHub Releases. See [PUBLISHING-TO-GITHUB.md](PUBLISHING-TO-GITHUB.md) for the release workflow. The website Downloads section links directly to the latest installer and portable executable.
