# FHHWindows 1.0.5 Deployment Checklist

- [ ] Back up the existing project folder.
- [ ] Keep the existing `.git` directory when replacing project files.
- [ ] Confirm Node.js LTS and npm are available in PowerShell.
- [ ] Run `npm install` in `desktop-app`.
- [ ] Run `npm start` and verify Workspace, Search, Tasks, Focus and Control Center.
- [ ] Verify Search finds task text, quick-note text and virtual files.
- [ ] Verify web shortcuts open the Windows default browser.
- [ ] Verify no embedded browser/webview is present.
- [ ] Test light/dark mode and taskbar preferences.
- [ ] Run `npm run dist:win` on Windows and install/test both EXE artifacts.
- [ ] Push source to `main`.
- [ ] Push tag `v1.0.5` only after local and release checks pass.
- [ ] Verify the GitHub Release assets and download links.
