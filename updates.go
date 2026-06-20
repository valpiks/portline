package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"runtime"
	"strconv"
	"strings"
	"time"

	"github.com/pkg/browser"
)

type UpdateInfo struct {
	CurrentVersion string `json:"currentVersion"`
	LatestVersion  string `json:"latestVersion"`
	HasUpdate      bool   `json:"hasUpdate"`
	Notes          string `json:"notes"`
	PublishedAt    string `json:"publishedAt"`
	DownloadURL    string `json:"downloadUrl"`
	SHA256         string `json:"sha256"`
	Platform       string `json:"platform"`
}

type UpdateManifest struct {
	Version     string                    `json:"version"`
	Notes       string                    `json:"notes"`
	PublishedAt string                    `json:"publishedAt"`
	Platforms   map[string]UpdatePlatform `json:"platforms"`
}

type UpdatePlatform struct {
	URL    string `json:"url"`
	SHA256 string `json:"sha256"`
}

func (a *App) CheckForUpdates() (UpdateInfo, error) {
	return checkForUpdates()
}

func (a *App) GetAppVersion() string {
	return appVersion
}

func (a *App) OpenUpdateDownloadPage() error {
	if runtime.GOOS == "linux" {
		return browser.OpenURL(updateReleasePageURL)
	}

	info, err := checkForUpdates()
	if err == nil && info.DownloadURL != "" {
		return browser.OpenURL(info.DownloadURL)
	}
	return browser.OpenURL(updateReleasePageURL)
}

func checkForUpdates() (UpdateInfo, error) {
	platform := currentUpdatePlatform()

	manifest, err := fetchUpdateManifest()
	if err != nil {
		return UpdateInfo{
			CurrentVersion: appVersion,
			Platform:       platform,
		}, err
	}

	asset, ok := manifest.Platforms[platform]
	if !ok {
		return UpdateInfo{
			CurrentVersion: appVersion,
			LatestVersion:  manifest.Version,
			Notes:          manifest.Notes,
			PublishedAt:    manifest.PublishedAt,
			Platform:       platform,
		}, fmt.Errorf("update is not available for platform %s", platform)
	}

	return UpdateInfo{
		CurrentVersion: appVersion,
		LatestVersion:  manifest.Version,
		HasUpdate:      isNewerVersion(manifest.Version, appVersion),
		Notes:          manifest.Notes,
		PublishedAt:    manifest.PublishedAt,
		DownloadURL:    asset.URL,
		SHA256:         asset.SHA256,
		Platform:       platform,
	}, nil
}

func fetchUpdateManifest() (UpdateManifest, error) {
	client := &http.Client{Timeout: 8 * time.Second}

	resp, err := client.Get(updateManifestURL)
	if err != nil {
		return UpdateManifest{}, err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return UpdateManifest{}, fmt.Errorf("update manifest returned HTTP %d", resp.StatusCode)
	}

	var manifest UpdateManifest
	if err := json.NewDecoder(resp.Body).Decode(&manifest); err != nil {
		return UpdateManifest{}, err
	}

	if strings.TrimSpace(manifest.Version) == "" {
		return UpdateManifest{}, errors.New("update manifest version is empty")
	}
	if manifest.Platforms == nil {
		return UpdateManifest{}, errors.New("update manifest platforms are empty")
	}

	return manifest, nil
}

func isNewerVersion(latest, current string) bool {
	latestParts := parseVersion(latest)
	currentParts := parseVersion(current)

	for i := 0; i < 3; i++ {
		if latestParts[i] > currentParts[i] {
			return true
		}
		if latestParts[i] < currentParts[i] {
			return false
		}
	}

	return false
}

func parseVersion(version string) [3]int {
	version = strings.TrimSpace(version)
	version = strings.TrimPrefix(version, "v")

	parts := strings.Split(version, ".")
	var result [3]int

	for i := 0; i < len(parts) && i < 3; i++ {
		value, err := strconv.Atoi(parts[i])
		if err != nil {
			continue
		}
		result[i] = value
	}

	return result
}

func currentUpdatePlatform() string {
	switch runtime.GOOS {
	case "darwin":
		if runtime.GOARCH == "arm64" {
			return "darwin-arm64"
		}
		return "darwin-amd64"
	case "windows":
		if runtime.GOARCH == "arm64" {
			return "windows-arm64"
		}
		return "windows-amd64"
	case "linux":
		if runtime.GOARCH == "arm64" {
			return "linux-arm64"
		}
		return "linux-amd64"
	default:
		return runtime.GOOS + "-" + runtime.GOARCH
	}
}
