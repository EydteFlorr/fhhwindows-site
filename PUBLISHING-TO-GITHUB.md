# Publishing FHHWindows and FHH OS Desktop

This project uses two free GitHub services:

- **GitHub Pages** serves the public website.
- **GitHub Releases** hosts the Windows installer and portable EXE files.
- **GitHub Actions** builds the Windows EXE files on a hosted Windows runner.

## 1. Upload the project

Copy the contents of this folder into the root of the existing `fhhwindows-site` repository. Keep the `.github/workflows/release-windows.yml` file; it is required for automated builds.

Commit and push the changes to the `main` branch. GitHub Pages will deploy the website as usual.

## 2. Publish the first Windows build

From the repository folder in PowerShell, run:

```powershell
git tag v1.0.0
git push origin v1.0.0
```

The tag starts the GitHub Actions workflow. Open the repository's **Actions** tab and wait for `Build and publish FHH OS Desktop for Windows` to finish. If it succeeds, GitHub creates a public Release containing:

- `FHH-OS-Desktop-Setup.exe` — Windows installer
- `FHH-OS-Desktop-Portable.exe` — portable Windows executable

The website's Downloads buttons link directly to these files through the `releases/latest/download/` URLs. They will return a not-found response until the first Release containing those exact assets has been published.

## 3. Publish future versions

Update the version in `desktop-app/package.json`, commit and push the changes, then create a new tag (for example `v1.0.1`) and push it:

```powershell
git tag v1.0.1
git push origin v1.0.1
```

The latest-release download links on the website remain the same; GitHub serves the assets from the newest release.

## 4. Contact address

The website contact address is set to `huangjingxuan360@126.com` in both the visible email text and its `mailto:` link.

## Important notes

- The EXE files are not included in the source ZIP. They are built by GitHub Actions on a Windows runner and uploaded to GitHub Releases.
- The first installer is unsigned unless a code-signing certificate is configured. Windows may show an unknown-publisher warning. Users should only install releases published from the official FHHWindows repository.
- FHH OS Desktop is a desktop environment application that runs on Windows; it is not a bootable operating system or a replacement for Windows.
