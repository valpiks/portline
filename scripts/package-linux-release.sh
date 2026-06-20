#!/usr/bin/env bash
set -euo pipefail

APP_ID="${APP_ID:-portline}"
APP_NAME="${APP_NAME:-Portline}"
VERSION="${VERSION:?VERSION is required}"
PACKAGE_RELEASE="${PACKAGE_RELEASE:-1}"
ARCH="${ARCH:?ARCH is required}"
DIST_DIR="${DIST_DIR:-dist}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BIN_PATH="${ROOT_DIR}/build/bin/${APP_ID}"
ICON_PATH="${ROOT_DIR}/build/appicon.png"
ICON_128_PATH="${ROOT_DIR}/build/linux/icons/${APP_ID}-128.png"
ICON_256_PATH="${ROOT_DIR}/build/linux/icons/${APP_ID}-256.png"
ICON_512_PATH="${ROOT_DIR}/build/linux/icons/${APP_ID}-512.png"
DESKTOP_PATH="${ROOT_DIR}/build/linux/${APP_ID}.desktop"

if [ ! -f "${BIN_PATH}" ]; then
    echo "Missing binary: ${BIN_PATH}" >&2
    exit 1
fi

mkdir -p "${ROOT_DIR}/${DIST_DIR}"

case "${ARCH}" in
    amd64)
        DEB_ARCH="amd64"
        RPM_ARCH="x86_64"
        ;;
    arm64)
        DEB_ARCH="arm64"
        RPM_ARCH="aarch64"
        ;;
    *)
        echo "Unsupported Linux arch: ${ARCH}" >&2
        exit 1
        ;;
esac

detect_webkit_deb_dependency() {
    if ldd "${BIN_PATH}" | grep -q 'libwebkit2gtk-4.1'; then
        echo "libwebkit2gtk-4.1-0"
        return
    fi

    if ldd "${BIN_PATH}" | grep -q 'libwebkit2gtk-4.0'; then
        echo "libwebkit2gtk-4.0-37"
        return
    fi

    echo "Unable to detect WebKitGTK runtime dependency from ${BIN_PATH}" >&2
    ldd "${BIN_PATH}" >&2 || true
    exit 1
}

WEBKIT_DEB_DEP="$(detect_webkit_deb_dependency)"

DEB_ROOT="${ROOT_DIR}/${DIST_DIR}/deb-root"
rm -rf "${DEB_ROOT}"
mkdir -p \
    "${DEB_ROOT}/DEBIAN" \
    "${DEB_ROOT}/usr/bin" \
    "${DEB_ROOT}/usr/share/applications" \
    "${DEB_ROOT}/usr/share/icons/hicolor/128x128/apps" \
    "${DEB_ROOT}/usr/share/icons/hicolor/256x256/apps" \
    "${DEB_ROOT}/usr/share/icons/hicolor/512x512/apps" \
    "${DEB_ROOT}/usr/share/icons/hicolor/1024x1024/apps" \
    "${DEB_ROOT}/usr/share/doc/${APP_ID}" \
    "${DEB_ROOT}/usr/share/pixmaps"

install -m 0755 "${BIN_PATH}" "${DEB_ROOT}/usr/bin/${APP_ID}"
install -m 0644 "${DESKTOP_PATH}" "${DEB_ROOT}/usr/share/applications/${APP_ID}.desktop"
sed -i "s|^Exec=.*|Exec=/usr/bin/${APP_ID}|" "${DEB_ROOT}/usr/share/applications/${APP_ID}.desktop"
install -m 0644 "${ICON_128_PATH}" "${DEB_ROOT}/usr/share/icons/hicolor/128x128/apps/${APP_ID}.png"
install -m 0644 "${ICON_256_PATH}" "${DEB_ROOT}/usr/share/icons/hicolor/256x256/apps/${APP_ID}.png"
install -m 0644 "${ICON_512_PATH}" "${DEB_ROOT}/usr/share/icons/hicolor/512x512/apps/${APP_ID}.png"
install -m 0644 "${ICON_PATH}" "${DEB_ROOT}/usr/share/icons/hicolor/1024x1024/apps/${APP_ID}.png"
install -m 0644 "${ICON_256_PATH}" "${DEB_ROOT}/usr/share/pixmaps/${APP_ID}.png"
install -m 0644 "${ROOT_DIR}/build/linux/README.md" "${DEB_ROOT}/usr/share/doc/${APP_ID}/README.md"

cat > "${DEB_ROOT}/DEBIAN/control" << EOF
Package: ${APP_ID}
Version: ${VERSION}-${PACKAGE_RELEASE}
Section: utils
Priority: optional
Architecture: ${DEB_ARCH}
Maintainer: Portline Maintainers
Depends: libc6, libgtk-3-0, ${WEBKIT_DEB_DEP}
Provides: ${APP_ID}
Replaces: ${APP_ID} (<< ${VERSION}-${PACKAGE_RELEASE})
Breaks: ${APP_ID} (<< ${VERSION}-${PACKAGE_RELEASE})
Description: ${APP_NAME} desktop SSH workspace
 ${APP_NAME} is a desktop SSH, SFTP, tunnel, and diagnostics client.
EOF

cat > "${DEB_ROOT}/DEBIAN/postinst" << 'EOF'
#!/usr/bin/env bash
set -e
rm -f /home/*/.local/share/applications/portline.desktop 2>/dev/null || true
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -f -t -q /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi
if command -v xdg-desktop-menu >/dev/null 2>&1; then
    xdg-desktop-menu forceupdate >/dev/null 2>&1 || true
fi
EOF
chmod 0755 "${DEB_ROOT}/DEBIAN/postinst"

cat > "${DEB_ROOT}/DEBIAN/postrm" << 'EOF'
#!/usr/bin/env bash
set -e
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -f -t -q /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi
if command -v xdg-desktop-menu >/dev/null 2>&1; then
    xdg-desktop-menu forceupdate >/dev/null 2>&1 || true
fi
EOF
chmod 0755 "${DEB_ROOT}/DEBIAN/postrm"

dpkg-deb --build --root-owner-group "${DEB_ROOT}" "${ROOT_DIR}/${DIST_DIR}/${APP_ID}-linux-${ARCH}.deb"

if command -v rpmbuild >/dev/null 2>&1; then
    RPM_TOP="${ROOT_DIR}/${DIST_DIR}/rpmbuild"
    rm -rf "${RPM_TOP}"
    mkdir -p "${RPM_TOP}/BUILD" "${RPM_TOP}/RPMS" "${RPM_TOP}/SOURCES" "${RPM_TOP}/SPECS" "${RPM_TOP}/SRPMS"

    cat > "${RPM_TOP}/SPECS/${APP_ID}.spec" << EOF
Name:           ${APP_ID}
Version:        ${VERSION}
Release:        ${PACKAGE_RELEASE}%{?dist}
Summary:        ${APP_NAME} desktop SSH workspace
License:        Proprietary
URL:            https://github.com/%{?github_repository}
Provides:       ${APP_ID}
Obsoletes:      ${APP_ID} < ${VERSION}

AutoReqProv:    yes

%description
${APP_NAME} is a desktop SSH, SFTP, tunnel, and diagnostics client.

%install
rm -rf %{buildroot}
install -D -m 0755 "${BIN_PATH}" %{buildroot}/usr/bin/${APP_ID}
install -D -m 0644 "${DESKTOP_PATH}" %{buildroot}/usr/share/applications/${APP_ID}.desktop
sed -i "s|^Exec=.*|Exec=/usr/bin/${APP_ID}|" %{buildroot}/usr/share/applications/${APP_ID}.desktop
install -D -m 0644 "${ICON_128_PATH}" %{buildroot}/usr/share/icons/hicolor/128x128/apps/${APP_ID}.png
install -D -m 0644 "${ICON_256_PATH}" %{buildroot}/usr/share/icons/hicolor/256x256/apps/${APP_ID}.png
install -D -m 0644 "${ICON_512_PATH}" %{buildroot}/usr/share/icons/hicolor/512x512/apps/${APP_ID}.png
install -D -m 0644 "${ICON_PATH}" %{buildroot}/usr/share/icons/hicolor/1024x1024/apps/${APP_ID}.png
install -D -m 0644 "${ICON_256_PATH}" %{buildroot}/usr/share/pixmaps/${APP_ID}.png
install -D -m 0644 "${ROOT_DIR}/build/linux/README.md" %{buildroot}/usr/share/doc/${APP_ID}/README.md

%files
/usr/bin/${APP_ID}
/usr/share/applications/${APP_ID}.desktop
/usr/share/icons/hicolor/128x128/apps/${APP_ID}.png
/usr/share/icons/hicolor/256x256/apps/${APP_ID}.png
/usr/share/icons/hicolor/512x512/apps/${APP_ID}.png
/usr/share/icons/hicolor/1024x1024/apps/${APP_ID}.png
/usr/share/pixmaps/${APP_ID}.png
/usr/share/doc/${APP_ID}/README.md

%post
rm -f /home/*/.local/share/applications/${APP_ID}.desktop 2>/dev/null || true
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -f -t -q /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi
if command -v xdg-desktop-menu >/dev/null 2>&1; then
    xdg-desktop-menu forceupdate >/dev/null 2>&1 || true
fi

%postun
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -f -t -q /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi
if command -v xdg-desktop-menu >/dev/null 2>&1; then
    xdg-desktop-menu forceupdate >/dev/null 2>&1 || true
fi

%changelog
* Fri Jun 19 2026 Portline Maintainers - ${VERSION}-${PACKAGE_RELEASE}
- Package ${APP_NAME} for Linux.
EOF

    rpmbuild \
        --target "${RPM_ARCH}" \
        --define "_topdir ${RPM_TOP}" \
        --define "github_repository ${GITHUB_REPOSITORY:-valpiks/portline}" \
        -bb "${RPM_TOP}/SPECS/${APP_ID}.spec"
    find "${RPM_TOP}/RPMS" -type f -name '*.rpm' -exec cp {} "${ROOT_DIR}/${DIST_DIR}/${APP_ID}-linux-${ARCH}.rpm" \;
else
    echo "rpmbuild not found; skipping RPM package" >&2
fi

rm -rf "${DEB_ROOT}" "${ROOT_DIR}/${DIST_DIR}/rpmbuild"
