# Portline

Portline is a desktop SSH workspace for saved servers, SSH keys, SFTP, service tunnels, Docker service discovery, diagnostics, and import/export.

The app is built with Wails, Go, React, TypeScript, Vite, TailwindCSS, SQLite, and `golang.org/x/crypto/ssh`.

## Features

- Saved SSH servers with favorites and connection history.
- SSH key management: create, discover, import by path, attach keys to servers, and load keys into `ssh-agent`.
- SSH connection checks with readable error messages.
- SFTP file browser with remote file editing support.
- Embedded terminal from the SFTP workspace.
- Saved service tunnels for HTTP, PostgreSQL, MySQL, Redis, S3/MinIO, and raw TCP.
- Docker service discovery over SSH.
- Service health checks, tunnel status, autostart, and local port suggestions.
- JSON import/export for app configuration.
- Onboarding, help center, diagnostics, themes, language settings, and update checks.

## Platform Notes

- macOS builds are packaged as a universal `.dmg` in GitHub Actions.
- Windows builds are packaged as amd64/arm64 zip archives.
- Linux release builds are packaged as `.deb` and `.rpm` packages so GTK and WebKitGTK runtime dependencies are installed by the system package manager.

### macOS

Open the DMG, drag `Portline.app` to `Applications`, then open it from `Applications`.

If macOS blocks the app because it is not notarized, run the script included in the DMG:

```bash
./fix-macos-quarantine.sh
```

Or run the commands manually:

```bash
sudo xattr -rd com.apple.quarantine /Applications/Portline.app
sudo chmod -R 755 /Applications/Portline.app
```

### Linux

For Debian/Ubuntu-based distributions, install the `.deb` package:

```bash
sudo apt install ./portline-linux-amd64.deb
```

If the package is in a shared folder such as `/media/psf`, install it from Terminal:

```bash
sudo dpkg -i /media/psf/portline-linux-amd64.deb
sudo apt-get install -f
```

Installing a newer `.deb` with the same package name upgrades the existing app in place:

```bash
sudo apt install ./portline-linux-amd64.deb
```

The package version must be higher than the installed one, for example `1.0.8-123.1` over `1.0.8-122.1` or `1.0.8` over `1.0.7`. App data in `~/.config/portline` is kept during package upgrades.

If you intentionally need to reinstall or install a lower package version, use:

```bash
sudo apt install --reinstall --allow-downgrades ./portline-linux-amd64.deb
```

For Fedora/RHEL/openSUSE-style distributions, install the `.rpm` package with your system package manager, for example:

```bash
sudo dnf install ./portline-linux-amd64.rpm
```

Raw local Linux `wails build` output is only a binary. To install the desktop entry and icon locally from the repository, run:

```bash
scripts/install-linux-desktop.sh
```

## Data Storage

Portline stores app data in the user config directory:

- macOS: `~/Library/Application Support/portline`
- Linux: `~/.config/portline`
- Windows: `%AppData%\portline`

The SQLite database is `portline.db`.

Legacy `sshclient` data is migrated on first run where possible:

- `sshclient.db` in the old working directory
- old `sshclient` config directory
- old frontend localStorage keys

Private key contents, passphrases, and passwords are not stored in SQLite. Private keys are referenced by path only.

## Development

Install frontend dependencies:

```bash
cd frontend
npm install
```

Run the app in development mode:

```bash
wails dev
```

Build the frontend before backend checks on a clean checkout because Go embeds `frontend/dist`:

```bash
cd frontend
npm run build
cd ..
```

Run backend checks:

```bash
go test ./...
```

Build the local desktop app:

```bash
wails build --clean
```

Regenerate Wails bindings after exported Go API changes:

```bash
wails generate module
```

## Release

Release automation is configured in `.github/workflows/release.yml`.

Before publishing:

1. Make sure `version.go` points to the correct GitHub release repository.
2. Enable GitHub Actions write permissions:
   `Settings -> Actions -> General -> Workflow permissions -> Read and write permissions`.
3. Do not commit local databases or build outputs.
4. Run:

```bash
go test ./...
cd frontend && npm run build
```

Create a release by pushing a tag:

```bash
git tag v1.0.1
git push origin v1.0.1
```

The workflow publishes:

- `portline-darwin-universal.dmg`
- `portline-windows-amd64.zip`
- `portline-windows-arm64.zip`
- `portline-linux-amd64.deb`
- `portline-linux-arm64.deb`
- `portline-linux-amd64.rpm`
- `portline-linux-arm64.rpm`
- `latest.json`
- `checksums.txt`

## Current Limitations

- macOS release builds are distributed as an unsigned/ad-hoc signed DMG. Gatekeeper can still require manual user approval because the app is not notarized with a paid Apple Developer ID.
- Linux arm64 builds may require a native arm64 runner if WebKitGTK cross-compilation fails.
- Encrypted private keys without `ssh-agent` still need a dedicated passphrase flow.
- Host keys currently use `ssh.InsecureIgnoreHostKey()` and should be replaced with known-hosts verification before handling high-trust environments.
