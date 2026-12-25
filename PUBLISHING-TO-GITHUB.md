# Publishing FHHWindows 1.0.5

Run these commands from the repository root in PowerShell after local testing:

```powershell
git status
git add -A
git diff --cached --check
git diff --cached --stat
git commit -m "Release FHHWindows 1.0.5"
git push origin main
```

Confirm the workflow exists at `.github/workflows/release-windows.yml` and that the `main` push succeeded. Check that the remote tag does not already exist:

```powershell
git ls-remote --tags origin refs/tags/v1.0.5
```

If there is no output, create and push the release tag:

```powershell
git tag v1.0.5
git push origin v1.0.5
```

Then inspect the Actions run and the GitHub Releases page. Do not create the tag until the Windows app has been tested locally.
