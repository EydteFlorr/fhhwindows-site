# Publishing FHHWindows and FHH OS Desktop

This repository uses GitHub Pages for the static website, GitHub Actions to build Windows packages, and GitHub Releases to distribute them.

## Update website or application source

From PowerShell in the repository root:

```powershell
git status
git add .
git diff --cached --check
git commit -m "Update FHHWindows project"
git push origin main
```

The `.gitignore` excludes `.idea`, `node_modules`, build output and local files. Keep the local `.git` folder; do not replace it with a downloaded source archive.

## Publish desktop version 1.0.4

1. Confirm `desktop-app/package.json` says `1.0.4`.
2. Run `npm install` and `npm start` inside `desktop-app`; test the main features.
3. Build locally with `npm run dist:win` if you have a Windows build environment.
4. Commit and push the source to `main`.
5. Check GitHub Releases to confirm `v1.0.4` does not already exist.
6. Create and push the matching tag:

```powershell
git tag v1.0.4
git push origin v1.0.4
```

The GitHub Actions workflow validates that the tag matches the package version, builds the installer and portable executable on Windows, and publishes both assets.

## Verify before sharing downloads

- Open the repository's Actions tab and wait for the workflow to succeed.
- Open the latest GitHub Release.
- Confirm `FHH-OS-Desktop-Setup.exe` and `FHH-OS-Desktop-Portable.exe` are attached.
- Test both files on Windows.
- Test the website's download links.

Do not reuse a tag that already exists. For future releases, update the package version and all visible version references, then create a new matching tag.
