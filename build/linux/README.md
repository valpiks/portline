# Portline for Linux

Install the native package for your distribution.

## Debian and Ubuntu

```bash
sudo apt install ./portline-linux-amd64.deb
```

If the package is in a shared folder such as `/media/psf`, install it from
Terminal:

```bash
sudo dpkg -i /media/psf/portline-linux-amd64.deb
sudo apt-get install -f
```

For arm64 systems, use `portline-linux-arm64.deb`.

Installing a newer package upgrades Portline in place. User data in
`~/.config/portline` is kept during upgrades.

The package version must be newer than the installed package. Release packages
use a Debian/RPM package release suffix, for example `1.0.8-123.1`, so rebuilt
packages for the same Portline app version can still upgrade cleanly.

If you intentionally need to reinstall or install a lower package version, use:

```bash
sudo apt install --reinstall --allow-downgrades ./portline-linux-amd64.deb
```

## Fedora, RHEL, and openSUSE

```bash
sudo dnf install ./portline-linux-amd64.rpm
```

For arm64 systems, use `portline-linux-arm64.rpm`.

You can also use your distribution package manager, for example `rpm`, `dnf`,
`yum`, or `zypper`.

## Runtime Dependencies

The packages declare GTK and WebKitGTK dependencies. Install Portline through
the package manager so these dependencies are resolved before launch.

Portline stores app data in `~/.config/portline`.
