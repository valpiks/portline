package main

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"github.com/pkg/sftp"
	wailsruntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

type ExternalEditSession struct {
	ID           string `json:"id"`
	ServerID     int64  `json:"serverId"`
	RemotePath   string `json:"remotePath"`
	LocalPath    string `json:"localPath"`
	OriginalHash string `json:"originalHash"`
	CurrentHash  string `json:"currentHash"`
	Dirty        bool   `json:"dirty"`
	State        string `json:"state"`
	StateMessage string `json:"stateMessage"`
	OpenedAt     string `json:"openedAt"`
	UploadedAt   string `json:"uploadedAt"`
	EditorPath   string `json:"editorPath"`
	AutoUpload   bool   `json:"autoUpload"`
}

const (
	externalEditStateActive  = "active"
	externalEditStateClosing = "closing"
	externalEditStateDirty   = "dirty"
	externalEditStateError   = "error"
)

func fileSHA256(filepath string) (string, error) {
	file, err := os.Open(filepath)
	if err != nil {
		return "", err
	}
	defer file.Close()

	hash := sha256.New()
	if _, err := io.Copy(hash, file); err != nil {
		return "", err
	}

	return hex.EncodeToString(hash.Sum(nil)), nil
}

func externalEditCachePath(serverID int64, sessionID string, remotePath string) (string, error) {
	baseDir, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}

	fileName := filepath.Base(remotePath)
	if fileName == "." || fileName == "/" || fileName == "" {
		return "", errors.New("invalid remote file path")
	}

	dir := filepath.Join(baseDir, "portline", "remote-edit", fmt.Sprintf("%d", serverID), sessionID)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return "", err
	}

	return filepath.Join(dir, fileName), nil
}

func (a *App) SelectExternalEditorApp() (string, error) {
	options := wailsruntime.OpenDialogOptions{
		Title: "Choose application",
	}

	switch runtime.GOOS {
	case "darwin":
		return a.selectMacOSApp()
	case "windows":
		options.Filters = []wailsruntime.FileFilter{
			{DisplayName: "Applications (*.exe)", Pattern: "*.exe"},
			{DisplayName: "All Files", Pattern: "*"},
		}
	default:
		options.Filters = []wailsruntime.FileFilter{
			{DisplayName: "Executables", Pattern: "*"},
		}
	}

	return wailsruntime.OpenFileDialog(a.ctx, options)
}

func (a *App) selectMacOSApp() (string, error) {
	script := `
		set appPath to choose file with prompt "Choose application:" default location (POSIX file "/Applications") of type {"com.apple.application-bundle"}
		POSIX path of appPath
	`

	cmd := exec.Command("osascript", "-e", script)
	output, err := cmd.Output()
	if err != nil {
		if exitErr, ok := err.(*exec.ExitError); ok && exitErr.ExitCode() == -128 {
			return "", errors.New("user cancelled")
		}
		return "", fmt.Errorf("failed to select application: %w", err)
	}

	path := strings.TrimSpace(string(output))
	return path, nil
}

func openWithDefaultApp(localPath string) error {
	switch runtime.GOOS {
	case "darwin":
		return exec.Command("open", localPath).Start()
	case "windows":
		return exec.Command("rundll32", "url.dll,FileProtocolHandler", localPath).Start()
	default:
		return exec.Command("xdg-open", localPath).Start()
	}
}

func openLocalFileWithEditor(editorPath string, localPath string) error {
	if editorPath == "" {
		return openWithDefaultApp(localPath)
	}

	cmd, _ := externalEditorCommand(editorPath, localPath)
	return cmd.Start()
}

func externalEditorCommand(editorPath string, localPath string) (*exec.Cmd, bool) {
	if editorPath == "" {
		switch runtime.GOOS {
		case "darwin":
			return exec.Command("open", localPath), false
		case "windows":
			return exec.Command("rundll32", "url.dll,FileProtocolHandler", localPath), false
		default:
			return exec.Command("xdg-open", localPath), false
		}
	}

	if cmd, ok := knownExternalEditorCommand(editorPath, localPath); ok {
		return cmd, true
	}

	if runtime.GOOS == "darwin" {
		switch editorPath {
		case "Visual Studio Code":
			if cliPath := findExecutable([]string{
				"code",
				"/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code",
				"/opt/homebrew/bin/code",
				"/usr/local/bin/code",
			}); cliPath != "" {
				return exec.Command(cliPath, "--wait", localPath), true
			}
		case "Zed":
			if cliPath := findExecutable([]string{
				"zed",
				"/Applications/Zed.app/Contents/MacOS/cli",
				"/opt/homebrew/bin/zed",
				"/usr/local/bin/zed",
				filepath.Join(os.Getenv("HOME"), ".local/bin/zed"),
			}); cliPath != "" {
				return exec.Command(cliPath, "--wait", localPath), true
			}
		}

		return exec.Command("open", "-W", "-a", editorPath, localPath), true
	}

	return exec.Command(editorPath, localPath), true
}

func knownExternalEditorCommand(editorPath string, localPath string) (*exec.Cmd, bool) {
	normalized := strings.ToLower(filepath.Base(strings.TrimSuffix(editorPath, string(filepath.Separator))))
	normalized = strings.TrimSuffix(normalized, ".exe")
	normalized = strings.TrimSuffix(normalized, ".cmd")
	normalized = strings.TrimSuffix(normalized, ".bat")
	normalized = strings.TrimSuffix(normalized, ".app")

	switch normalized {
	case "code", "code - insiders", "visual studio code":
		if cliPath := findExecutable([]string{
			editorPath,
			"code",
			"code-insiders",
			filepath.Join(os.Getenv("LOCALAPPDATA"), "Programs", "Microsoft VS Code", "bin", "code.cmd"),
			filepath.Join(os.Getenv("LOCALAPPDATA"), "Programs", "Microsoft VS Code Insiders", "bin", "code-insiders.cmd"),
			"/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code",
			"/Applications/Visual Studio Code - Insiders.app/Contents/Resources/app/bin/code",
			"/opt/homebrew/bin/code",
			"/usr/local/bin/code",
		}); cliPath != "" {
			return exec.Command(cliPath, "--wait", localPath), true
		}
	case "codium", "vscodium":
		if cliPath := findExecutable([]string{editorPath, "codium", "vscodium"}); cliPath != "" {
			return exec.Command(cliPath, "--wait", localPath), true
		}
	case "zed":
		if cliPath := findExecutable([]string{
			editorPath,
			"zed",
			"/Applications/Zed.app/Contents/MacOS/cli",
			"/opt/homebrew/bin/zed",
			"/usr/local/bin/zed",
			filepath.Join(os.Getenv("HOME"), ".local/bin/zed"),
		}); cliPath != "" {
			return exec.Command(cliPath, "--wait", localPath), true
		}
	}

	return nil, false
}

func findExecutable(candidates []string) string {
	for _, candidate := range candidates {
		if candidate == "" {
			continue
		}
		if strings.ContainsRune(candidate, filepath.Separator) {
			info, err := os.Stat(candidate)
			if err == nil && !info.IsDir() {
				return candidate
			}
			continue
		}
		if resolved, err := exec.LookPath(candidate); err == nil {
			return resolved
		}
	}

	return ""
}

func (a *App) OpenSFTPFileExternal(serverID int64, remotePath string, editorPath string) (ExternalEditSession, error) {
	if serverID == 0 {
		return ExternalEditSession{}, errors.New("server is required")
	}
	if remotePath == "" {
		return ExternalEditSession{}, errors.New("remote path is required")
	}

	settings, err := LoadSettingsFromDisk()
	if err != nil {
		return ExternalEditSession{}, err
	}
	sessionID := fmt.Sprintf("%d", time.Now().UnixNano())
	localPath, err := externalEditCachePath(serverID, sessionID, remotePath)
	if err != nil {
		return ExternalEditSession{}, err
	}

	err = a.withSFTP(serverID, func(c *sftp.Client) error {
		src, err := c.Open(remotePath)
		if err != nil {
			return err
		}
		defer src.Close()

		info, err := src.Stat()
		if err != nil {
			return err
		}
		if info.IsDir() {
			return errors.New("cannot open directory in external editor")
		}

		dst, err := os.OpenFile(localPath, os.O_CREATE|os.O_TRUNC|os.O_WRONLY, 0600)

		if err != nil {
			return err
		}
		defer dst.Close()

		_, err = io.Copy(dst, src)
		return err
	})
	if err != nil {
		return ExternalEditSession{}, err
	}

	hash, err := fileSHA256(localPath)
	if err != nil {
		return ExternalEditSession{}, err
	}

	session := ExternalEditSession{
		ID:           sessionID,
		ServerID:     serverID,
		RemotePath:   remotePath,
		LocalPath:    localPath,
		OriginalHash: hash,
		CurrentHash:  hash,
		Dirty:        false,
		State:        externalEditStateActive,
		StateMessage: "Editor is open",
		OpenedAt:     time.Now().Format(time.RFC3339),
		EditorPath:   editorPath,
		AutoUpload:   settings.ExternalEditAutoUpload,
	}

	a.externalEditMu.Lock()
	a.externalEditSessions[session.ID] = session
	a.externalEditMu.Unlock()

	cmd, waitForClose := externalEditorCommand(editorPath, localPath)
	if err := cmd.Start(); err != nil {
		a.removeExternalEditSession(session.ID, true)
		return ExternalEditSession{}, err
	}
	if waitForClose {
		go a.finishExternalEditSessionAfterEditorClose(session.ID, cmd)
	}

	return session, nil
}

func (a *App) finishExternalEditSessionAfterEditorClose(sessionID string, cmd *exec.Cmd) {
	if err := cmd.Wait(); err != nil {
		wailsruntime.LogError(a.ctx, fmt.Sprintf("external editor exited with error: %v", err))
	}

	if !a.setExternalEditSessionState(sessionID, externalEditStateClosing, "Editor closed; checking local changes") {
		return
	}

	session, ok := a.getExternalEditSession(sessionID)
	if !ok {
		return
	}
	currentHash, err := fileSHA256(session.LocalPath)
	if err != nil {
		wailsruntime.LogError(a.ctx, fmt.Sprintf("external edit hash failed: %v", err))
		a.setExternalEditSessionState(sessionID, externalEditStateError, "Could not read local edit cache")
		return
	}

	if currentHash != session.OriginalHash {
		if session.AutoUpload {
			a.setExternalEditSessionState(sessionID, externalEditStateClosing, "Uploading external changes")
			if err := a.UploadExternalEditSession(sessionID); err != nil {
				wailsruntime.LogError(a.ctx, fmt.Sprintf("external edit auto upload failed: %v", err))
				a.setExternalEditSessionState(sessionID, externalEditStateError, "Auto-upload failed")
				return
			}
			a.removeExternalEditSession(sessionID, true)
			return
		}

		session.CurrentHash = currentHash
		session.Dirty = true
		session.State = externalEditStateDirty
		session.StateMessage = "Editor closed with local changes"
		a.externalEditMu.Lock()
		a.externalEditSessions[sessionID] = session
		a.externalEditMu.Unlock()
		return
	}

	a.removeExternalEditSession(sessionID, true)
}

func (a *App) ListExternalEditSessions() ([]ExternalEditSession, error) {
	a.externalEditMu.Lock()
	defer a.externalEditMu.Unlock()

	result := make([]ExternalEditSession, 0, len(a.externalEditSessions))
	for _, session := range a.externalEditSessions {
		currentHash, err := fileSHA256(session.LocalPath)
		if err == nil {
			session.CurrentHash = currentHash
			session.Dirty = currentHash != session.OriginalHash
			if session.State == "" {
				session.State = externalEditStateActive
			}
			if session.State == externalEditStateActive && session.StateMessage == "" {
				session.StateMessage = "Editor is open"
			}
			if session.State == externalEditStateDirty || session.State == externalEditStateError {
				session.Dirty = currentHash != session.OriginalHash
			}
		}
		result = append(result, session)
	}

	return result, nil
}

func (a *App) UploadExternalEditSession(sessionID string) error {
	a.externalEditMu.Lock()
	session, ok := a.externalEditSessions[sessionID]
	a.externalEditMu.Unlock()

	if !ok {
		return errors.New("external edit session not found")
	}

	data, err := os.ReadFile(session.LocalPath)
	if err != nil {
		return err
	}

	err = a.withSFTP(session.ServerID, func(c *sftp.Client) error {
		dst, err := c.OpenFile(session.RemotePath, os.O_WRONLY|os.O_TRUNC)
		if err != nil {
			return err
		}
		defer dst.Close()

		_, err = dst.Write(data)
		return err
	})
	if err != nil {
		return err
	}

	hash, err := fileSHA256(session.LocalPath)
	if err != nil {
		return err
	}

	session.OriginalHash = hash
	session.CurrentHash = hash
	session.Dirty = false
	if session.State != externalEditStateClosing {
		session.State = externalEditStateActive
		session.StateMessage = "Uploaded; editor is still open"
	}
	session.UploadedAt = time.Now().Format(time.RFC3339)

	a.externalEditMu.Lock()
	a.externalEditSessions[sessionID] = session
	a.externalEditMu.Unlock()

	return nil
}

func (a *App) getExternalEditSession(sessionID string) (ExternalEditSession, bool) {
	a.externalEditMu.Lock()
	defer a.externalEditMu.Unlock()
	session, ok := a.externalEditSessions[sessionID]
	return session, ok
}

func (a *App) setExternalEditSessionState(sessionID string, state string, message string) bool {
	a.externalEditMu.Lock()
	defer a.externalEditMu.Unlock()
	session, ok := a.externalEditSessions[sessionID]
	if !ok {
		return false
	}
	session.State = state
	session.StateMessage = message
	a.externalEditSessions[sessionID] = session
	return true
}

func (a *App) RevealExternalEditLocalFile(sessionID string) error {
	a.externalEditMu.Lock()
	session, ok := a.externalEditSessions[sessionID]
	a.externalEditMu.Unlock()

	if !ok {
		return errors.New("external edit session not found")
	}

	return openLocalFileWithEditor("", filepath.Dir(session.LocalPath))
}

func (a *App) DiscardExternalEditSession(sessionID string) error {
	a.removeExternalEditSession(sessionID, true)
	return nil
}

func (a *App) CloseExternalEditSession(sessionID string) error {
	a.removeExternalEditSession(sessionID, true)

	return nil
}

func (a *App) removeExternalEditSession(sessionID string, removeLocalFile bool) {
	a.externalEditMu.Lock()
	session, ok := a.externalEditSessions[sessionID]
	if ok {
		delete(a.externalEditSessions, sessionID)
	}
	a.externalEditMu.Unlock()

	if ok && removeLocalFile {
		_ = os.Remove(session.LocalPath)
	}
}

func (a *App) closeAllExternalEditSessions() {
	a.externalEditMu.Lock()
	sessions := make([]ExternalEditSession, 0, len(a.externalEditSessions))
	for _, session := range a.externalEditSessions {
		sessions = append(sessions, session)
	}
	a.externalEditSessions = make(map[string]ExternalEditSession)
	a.externalEditMu.Unlock()

	for _, session := range sessions {
		_ = os.Remove(session.LocalPath)
	}
}
