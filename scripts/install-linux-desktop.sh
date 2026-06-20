#!/usr/bin/env bash
set -euo pipefail

#===============================================
# Portline Linux Installer
#===============================================

readonly APP_ID="portline"
readonly APP_NAME="Portline"
readonly VERSION="1.0.0"

# Output colors
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m' # No Color

#===============================================
# Functions
#===============================================

log_info() {
    echo -e "${GREEN}[✓]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[!]${NC} $1"
}

log_error() {
    echo -e "${RED}[✗]${NC} $1"
}

log_step() {
    echo -e "\n${BLUE}▶${NC} $1"
}

missing_runtime_libraries() {
    if ! command -v ldd >/dev/null 2>&1; then
        return 0
    fi

    ldd "${SOURCE_BIN}" 2>/dev/null | awk '/not found/ { print $1 }' | sort -u
}

detect_install_command() {
    local missing_libs="$1"
    local gtk_pkg=""
    local webkit_pkg=""

    if echo "${missing_libs}" | grep -q 'libgtk-3'; then
        gtk_pkg="libgtk-3-0"
    fi

    if echo "${missing_libs}" | grep -q 'libwebkit2gtk-4.1'; then
        webkit_pkg="libwebkit2gtk-4.1-0"
    elif echo "${missing_libs}" | grep -q 'libwebkit2gtk-4.0'; then
        webkit_pkg="libwebkit2gtk-4.0-37"
    fi

    if [ -z "${gtk_pkg}${webkit_pkg}" ]; then
        return
    fi

    if command -v apt-get >/dev/null 2>&1; then
        echo "sudo apt-get update && sudo apt-get install -y ${gtk_pkg} ${webkit_pkg}"
        return
    fi

    if command -v dnf >/dev/null 2>&1; then
        gtk_pkg="${gtk_pkg:+gtk3}"
        case "${webkit_pkg}" in
            libwebkit2gtk-4.1-0) webkit_pkg="webkit2gtk4.1" ;;
            libwebkit2gtk-4.0-37) webkit_pkg="webkit2gtk4.0" ;;
        esac
        echo "sudo dnf install -y ${gtk_pkg} ${webkit_pkg}"
        return
    fi

    if command -v zypper >/dev/null 2>&1; then
        gtk_pkg="${gtk_pkg:+gtk3}"
        case "${webkit_pkg}" in
            libwebkit2gtk-4.1-0) webkit_pkg="webkit2gtk-4_1" ;;
            libwebkit2gtk-4.0-37) webkit_pkg="webkit2gtk-4_0" ;;
        esac
        echo "sudo zypper install -y ${gtk_pkg} ${webkit_pkg}"
        return
    fi

    if command -v pacman >/dev/null 2>&1; then
        gtk_pkg="${gtk_pkg:+gtk3}"
        case "${webkit_pkg}" in
            libwebkit2gtk-4.1-0) webkit_pkg="webkit2gtk-4.1" ;;
            libwebkit2gtk-4.0-37) webkit_pkg="webkit2gtk" ;;
        esac
        echo "sudo pacman -S --needed ${gtk_pkg} ${webkit_pkg}"
    fi
}

check_runtime_dependencies() {
    local missing_libs
    missing_libs="$(missing_runtime_libraries)"

    if [ -z "${missing_libs}" ]; then
        log_info "Runtime libraries found"
        return
    fi

    log_warn "Missing runtime libraries:"
    echo "${missing_libs}" | sed 's/^/  - /'

    local install_command
    install_command="$(detect_install_command "${missing_libs}")"

    if [ -z "${install_command}" ]; then
        log_error "Unable to detect a supported package manager"
        echo "Install WebKitGTK and GTK3 runtime packages for your distribution, then run this installer again."
        exit 1
    fi

    echo ""
    echo "The missing packages can be installed with:"
    echo "  ${install_command}"
    echo ""
    echo -n "Install dependencies now? [Y/n]: "
    read -r response
    if [[ "${response}" =~ ^[Nn]$ ]]; then
        log_error "Installation aborted: ${APP_NAME} cannot start without these libraries"
        exit 1
    fi

    if ! bash -lc "${install_command}"; then
        log_error "Unable to install dependencies automatically"
        echo "Try running this command manually:"
        echo "  ${install_command}"
        exit 1
    fi

    missing_libs="$(missing_runtime_libraries)"
    if [ -n "${missing_libs}" ]; then
        log_error "Libraries are still missing after installation:"
        echo "${missing_libs}" | sed 's/^/  - /'
        exit 1
    fi

    log_info "Runtime dependencies installed"
}

print_banner() {
    cat << "EOF"
╔══════════════════════════════════════════════════╗
║                                                  ║
║     ██████╗  ██████╗ ██████╗ ████████╗           ║
║     ██╔══██╗██╔═══██╗██╔══██╗╚══██╔══╝           ║
║     ██████╔╝██║   ██║██████╔╝   ██║              ║
║     ██╔═══╝ ██║   ██║██╔══██╗   ██║              ║
║     ██║     ╚██████╔╝██║  ██║   ██║              ║
║     ╚═╝      ╚═════╝ ╚═╝  ╚═╝   ╚═╝              ║
║                                                  ║
║           			                   ║
╚══════════════════════════════════════════════════╝
EOF
}

#===============================================
# Path detection
#===============================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${SCRIPT_DIR}/.." 2>/dev/null || echo "${SCRIPT_DIR}")"

# Binary lookup
if [ -f "${SCRIPT_DIR}/${APP_ID}" ]; then
    SOURCE_BIN="${SCRIPT_DIR}/${APP_ID}"
elif [ -f "${PROJECT_DIR}/build/bin/${APP_ID}" ]; then
    SOURCE_BIN="${PROJECT_DIR}/build/bin/${APP_ID}"
else
    log_error "${APP_ID} binary was not found"
    echo "Run first: wails build --clean"
    exit 1
fi

# Icon lookup
if [ -f "${SCRIPT_DIR}/${APP_ID}.png" ]; then
    SOURCE_ICON="${SCRIPT_DIR}/${APP_ID}.png"
elif [ -f "${PROJECT_DIR}/build/appicon.png" ]; then
    SOURCE_ICON="${PROJECT_DIR}/build/appicon.png"
else
    SOURCE_ICON=""
    log_warn "Icon was not found"
fi
SOURCE_ICON_128="${PROJECT_DIR}/build/linux/icons/${APP_ID}-128.png"
SOURCE_ICON_256="${PROJECT_DIR}/build/linux/icons/${APP_ID}-256.png"
SOURCE_ICON_512="${PROJECT_DIR}/build/linux/icons/${APP_ID}-512.png"
if [ ! -f "${SOURCE_ICON_128}" ]; then
    SOURCE_ICON_128="${SOURCE_ICON}"
fi
if [ ! -f "${SOURCE_ICON_256}" ]; then
    SOURCE_ICON_256="${SOURCE_ICON}"
fi
if [ ! -f "${SOURCE_ICON_512}" ]; then
    SOURCE_ICON_512="${SOURCE_ICON}"
fi

# Target directories
BIN_DIR="${HOME}/.local/bin"
ICON_BASE_DIR="${HOME}/.local/share/icons/hicolor"
ICON_DIR="${ICON_BASE_DIR}/1024x1024/apps"
PIXMAPS_DIR="${HOME}/.local/share/pixmaps"
DESKTOP_DIR="${HOME}/.local/share/applications"

#===============================================
# Installation
#===============================================

clear
print_banner

log_step "Checking environment..."
if [[ $EUID -eq 0 ]]; then
    log_warn "Running as root is not recommended"
    echo -n "Continue? [y/N]: "
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        exit 0
    fi
fi

log_step "Checking runtime dependencies..."
check_runtime_dependencies

log_step "Creating directories..."
mkdir -p \
    "${BIN_DIR}" \
    "${ICON_BASE_DIR}/128x128/apps" \
    "${ICON_BASE_DIR}/256x256/apps" \
    "${ICON_BASE_DIR}/512x512/apps" \
    "${ICON_BASE_DIR}/1024x1024/apps" \
    "${PIXMAPS_DIR}" \
    "${DESKTOP_DIR}"
log_info "Directories created"

log_step "Installing binary..."
install -m 0755 "${SOURCE_BIN}" "${BIN_DIR}/${APP_ID}"
log_info "${APP_NAME} → ${BIN_DIR}/${APP_ID}"

if [ -n "${SOURCE_ICON}" ] && [ -f "${SOURCE_ICON}" ]; then
    log_step "Installing icon..."
    install -m 0644 "${SOURCE_ICON_128}" "${ICON_BASE_DIR}/128x128/apps/${APP_ID}.png"
    install -m 0644 "${SOURCE_ICON_256}" "${ICON_BASE_DIR}/256x256/apps/${APP_ID}.png"
    install -m 0644 "${SOURCE_ICON_512}" "${ICON_BASE_DIR}/512x512/apps/${APP_ID}.png"
    install -m 0644 "${SOURCE_ICON}" "${ICON_DIR}/${APP_ID}.png"
    install -m 0644 "${SOURCE_ICON_256}" "${PIXMAPS_DIR}/${APP_ID}.png"
    log_info "Icon → ${ICON_BASE_DIR}/.../${APP_ID}.png"
fi

log_step "Creating .desktop file..."
cat > "${DESKTOP_DIR}/${APP_ID}.desktop" << EOF
[Desktop Entry]
Type=Application
Name=${APP_NAME}
Comment=${APP_NAME} application for Linux
Exec=${BIN_DIR}/${APP_ID}
Icon=${APP_ID}
Terminal=false
NoDisplay=false
DBusActivatable=false
Categories=Utility;Network;RemoteAccess;
Keywords=portline;ssh;sftp;tunnel;
StartupWMClass=${APP_ID}
EOF
chmod 0644 "${DESKTOP_DIR}/${APP_ID}.desktop"
log_info "Desktop file created"

log_step "Updating desktop databases..."
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "${DESKTOP_DIR}" 2>/dev/null || true
    log_info "Application database updated"
fi

if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -f -t -q "${HOME}/.local/share/icons/hicolor" 2>/dev/null || true
    log_info "Icon cache updated"
fi

if command -v xdg-desktop-menu >/dev/null 2>&1; then
    xdg-desktop-menu forceupdate 2>/dev/null || true
    log_info "Application menu updated"
fi

# PATH check
if [[ ":$PATH:" != *":${HOME}/.local/bin:"* ]]; then
    log_warn "${HOME}/.local/bin is not in PATH"
    echo ""
    echo "  Add this to ~/.bashrc or ~/.zshrc:"
    echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
    echo "  Then run: source ~/.bashrc"
    echo ""
fi

#===============================================
# Finish
#===============================================

echo ""
echo "╔═════════════════════════════════════════════════════════╗"
echo "║                                                  	  ║"
echo "║   ${APP_NAME} ${VERSION} installed successfully!         	  ║"
echo "║                                                 	  ║"
echo "║   Launch:     ${APP_ID}                          	  ║"
echo "║   Menu:       ${APP_NAME}                           	  ║"
echo "║   Remove:     rm -f ${BIN_DIR}/${APP_ID}   ║"
echo "║                                                  	  ║"
echo "╚═════════════════════════════════════════════════════════╝"
echo ""
