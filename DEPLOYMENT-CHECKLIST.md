# FHHWindows Deployment Checklist

## Website
- [ ] `index.html` loads `assets/styles.css` and `assets/app.js`.
- [ ] Desktop and mobile layouts render correctly.
- [ ] English/Chinese language switch works.
- [ ] Navigation and FHH Lab demos work.
- [ ] Download links open the official GitHub Releases assets.
- [ ] Contact email is correct and monitored.

## FHH OS Desktop 1.0.4
- [ ] `npm install` completes in `desktop-app`.
- [ ] `npm start` launches the desktop window.
- [ ] Start menu and taskbar launch each app.
- [ ] Notes save and reload locally.
- [ ] Calculator mouse and keyboard input work.
- [ ] Focus timer starts, pauses, resets and completes.
- [ ] Terminal only runs its documented simulated commands.
- [ ] Virtual files can be created, renamed, moved to trash and restored.
- [ ] Browser panel opens and navigates to trusted HTTPS sites.
- [ ] Theme, wallpaper and lock screen work.
- [ ] Existing local data remains intact after upgrading.

## Release
- [ ] Package version is `1.0.4`.
- [ ] Tag `v1.0.4` does not already exist.
- [ ] GitHub Actions workflow succeeds.
- [ ] Both EXE assets appear in the GitHub Release.
- [ ] Installer and portable build are tested on Windows.
- [ ] Website download links are tested after publication.
