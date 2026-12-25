# FHH OS Desktop 1.0.5

Electron 45 desktop productivity workspace for Windows.

The project tracks a currently supported Electron release line; review the official Electron release schedule before future releases.

## Apps

- Workspace dashboard
- Local unified search (tasks, quick notes, virtual files)
- Tasks and Focus
- Control Center
- Notes and virtual file workspace
- Web shortcuts that open in the system browser

## Development

```powershell
npm install
npm start
```

## Build

```powershell
npm run dist:win
```

Artifacts are written to `release/`.

## Security notes

The app disables `webviewTag`, enables context isolation and renderer sandboxing, and keeps Node integration disabled. The preload exposes one narrow `openExternal` method; the main process accepts only HTTP and HTTPS URLs.
