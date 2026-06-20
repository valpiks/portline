package main

import (
	"encoding/json"
	"os"
	"path/filepath"
)

type AppSettings struct {
	Language               string      `json:"language"`
	Theme                  string      `json:"theme"`
	CustomTheme            ThemeColors `json:"customTheme"`
	DefaultExternalEditor  string      `json:"defaultExternalEditor"`
	ExternalEditAutoUpload bool        `json:"externalEditAutoUpload"`
	TerminalAutoCwd        bool        `json:"terminalAutoCwd"`
	TerminalFontSize       int         `json:"terminalFontSize"`
	UpdateChannel          string      `json:"updateChannel"`
	AutoCheckUpdates       bool        `json:"autoCheckUpdates"`
	KeyboardShortcuts      Shortcuts   `json:"keyboardShortcuts"`
}

type Shortcuts struct {
	CommandPalette string `json:"commandPalette"`
	SaveFile       string `json:"saveFile"`
	CloseTerminal  string `json:"closeTerminal"`
	ExitFullscreen string `json:"exitFullscreen"`
}

type ThemeColors struct {
	AppBg               string `json:"appBg"`
	ShellBg             string `json:"shellBg"`
	ShellText           string `json:"shellText"`
	Primary             string `json:"primary"`
	PrimaryHover        string `json:"primaryHover"`
	PrimarySoft         string `json:"primarySoft"`
	PrimaryText         string `json:"primaryText"`
	Panel               string `json:"panel"`
	PanelMuted          string `json:"panelMuted"`
	Focus               string `json:"focus"`
	ScrollbarThumb      string `json:"scrollbarThumb"`
	ScrollbarThumbHover string `json:"scrollbarThumbHover"`
	ScrollbarTrack      string `json:"scrollbarTrack"`
}

func defaultSettings() AppSettings {
	return AppSettings{
		Language:               "en",
		Theme:                  "plain",
		CustomTheme:            defaultThemeColors(),
		DefaultExternalEditor:  "",
		ExternalEditAutoUpload: true,
		TerminalAutoCwd:        true,
		TerminalFontSize:       13,
		UpdateChannel:          "stable",
		AutoCheckUpdates:       true,
		KeyboardShortcuts: Shortcuts{
			CommandPalette: "Cmd+K",
			SaveFile:       "Cmd+S",
			CloseTerminal:  "Escape",
			ExitFullscreen: "Escape",
		},
	}
}

func defaultThemeColors() ThemeColors {
	return ThemeColors{
		AppBg:               "#eef2f1",
		ShellBg:             "#19211f",
		ShellText:           "#ffffff",
		Primary:             "#216b59",
		PrimaryHover:        "#185444",
		PrimarySoft:         "#dff4ec",
		PrimaryText:         "#ffffff",
		Panel:               "#ffffff",
		PanelMuted:          "#fbfaf7",
		Focus:               "#d5efe7",
		ScrollbarThumb:      "#9fb8af",
		ScrollbarThumbHover: "#7fa398",
		ScrollbarTrack:      "#e9eeec",
	}
}

func isValidTheme(theme string) bool {
	switch theme {
	case "plain", "ocean", "graphite", "violet", "amber", "custom":
		return true
	default:
		return false
	}
}

func normalizeSettings(settings AppSettings) AppSettings {
	defaults := defaultSettings()

	if settings.Language != "en" && settings.Language != "ru" {
		settings.Language = defaults.Language
	}
	if !isValidTheme(settings.Theme) {
		settings.Theme = defaults.Theme
	}
	if settings.TerminalFontSize < 11 || settings.TerminalFontSize > 18 {
		settings.TerminalFontSize = defaults.TerminalFontSize
	}
	if settings.UpdateChannel != "stable" && settings.UpdateChannel != "beta" {
		settings.UpdateChannel = defaults.UpdateChannel
	}
	if settings.KeyboardShortcuts.CommandPalette == "" {
		settings.KeyboardShortcuts.CommandPalette = defaults.KeyboardShortcuts.CommandPalette
	}
	if settings.KeyboardShortcuts.SaveFile == "" {
		settings.KeyboardShortcuts.SaveFile = defaults.KeyboardShortcuts.SaveFile
	}
	if settings.KeyboardShortcuts.CloseTerminal == "" {
		settings.KeyboardShortcuts.CloseTerminal = defaults.KeyboardShortcuts.CloseTerminal
	}
	if settings.KeyboardShortcuts.ExitFullscreen == "" {
		settings.KeyboardShortcuts.ExitFullscreen = defaults.KeyboardShortcuts.ExitFullscreen
	}
	settings.CustomTheme = normalizeThemeColors(settings.CustomTheme)

	return settings
}

func normalizeThemeColors(colors ThemeColors) ThemeColors {
	defaults := defaultThemeColors()

	if colors.AppBg == "" {
		colors.AppBg = defaults.AppBg
	}
	if colors.ShellBg == "" {
		colors.ShellBg = defaults.ShellBg
	}
	if colors.ShellText == "" {
		colors.ShellText = defaults.ShellText
	}
	if colors.Primary == "" {
		colors.Primary = defaults.Primary
	}
	if colors.PrimaryHover == "" {
		colors.PrimaryHover = defaults.PrimaryHover
	}
	if colors.PrimarySoft == "" {
		colors.PrimarySoft = defaults.PrimarySoft
	}
	if colors.PrimaryText == "" {
		colors.PrimaryText = defaults.PrimaryText
	}
	if colors.Panel == "" {
		colors.Panel = defaults.Panel
	}
	if colors.PanelMuted == "" {
		colors.PanelMuted = defaults.PanelMuted
	}
	if colors.Focus == "" {
		colors.Focus = defaults.Focus
	}
	if colors.ScrollbarThumb == "" {
		colors.ScrollbarThumb = defaults.ScrollbarThumb
	}
	if colors.ScrollbarThumbHover == "" {
		colors.ScrollbarThumbHover = defaults.ScrollbarThumbHover
	}
	if colors.ScrollbarTrack == "" {
		colors.ScrollbarTrack = defaults.ScrollbarTrack
	}

	return colors
}

func settingsPath() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}

	appDir := filepath.Join(dir, "portline")
	if err := os.MkdirAll(appDir, 0755); err != nil {
		return "", err
	}

	return filepath.Join(appDir, "settings.json"), nil
}

func legacySettingsPath() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}

	return filepath.Join(dir, "sshclient", "settings.json"), nil
}

func appConfigDir() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}

	return filepath.Join(dir, "portline"), nil
}

func legacyAppConfigDir() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}

	return filepath.Join(dir, "sshclient"), nil
}

func LoadSettingsFromDisk() (AppSettings, error) {
	path, err := settingsPath()
	if err != nil {
		return defaultSettings(), err
	}

	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		legacyPath, legacyErr := legacySettingsPath()
		if legacyErr != nil {
			return defaultSettings(), nil
		}
		data, err = os.ReadFile(legacyPath)
		if os.IsNotExist(err) {
			return defaultSettings(), nil
		}
	}
	if err != nil {
		return defaultSettings(), err
	}

	type diskSettings struct {
		Language               string      `json:"language"`
		Theme                  string      `json:"theme"`
		CustomTheme            ThemeColors `json:"customTheme"`
		DefaultExternalEditor  string      `json:"defaultExternalEditor"`
		ExternalEditAutoUpload *bool       `json:"externalEditAutoUpload"`
		TerminalAutoCwd        *bool       `json:"terminalAutoCwd"`
		TerminalFontSize       int         `json:"terminalFontSize"`
		UpdateChannel          string      `json:"updateChannel"`
		AutoCheckUpdates       *bool       `json:"autoCheckUpdates"`
		KeyboardShortcuts      Shortcuts   `json:"keyboardShortcuts"`
	}

	var disk diskSettings
	if err := json.Unmarshal(data, &disk); err != nil {
		return defaultSettings(), err
	}

	settings := defaultSettings()
	settings.Language = disk.Language
	settings.Theme = disk.Theme
	settings.CustomTheme = disk.CustomTheme
	settings.DefaultExternalEditor = disk.DefaultExternalEditor
	if disk.ExternalEditAutoUpload != nil {
		settings.ExternalEditAutoUpload = *disk.ExternalEditAutoUpload
	}
	if disk.TerminalAutoCwd != nil {
		settings.TerminalAutoCwd = *disk.TerminalAutoCwd
	}
	settings.TerminalFontSize = disk.TerminalFontSize
	settings.UpdateChannel = disk.UpdateChannel
	if disk.AutoCheckUpdates != nil {
		settings.AutoCheckUpdates = *disk.AutoCheckUpdates
	}
	settings.KeyboardShortcuts = disk.KeyboardShortcuts

	return normalizeSettings(settings), nil
}

func SaveSettingsToDisk(settings AppSettings) error {
	path, err := settingsPath()
	if err != nil {
		return err
	}

	settings = normalizeSettings(settings)

	data, err := json.MarshalIndent(settings, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(path, data, 0644)
}

func (a *App) GetSettings() (AppSettings, error) {
	return LoadSettingsFromDisk()
}

func (a *App) SaveSettings(settings AppSettings) error {
	return SaveSettingsToDisk(normalizeSettings(settings))
}

func (a *App) ClearLocalAppData() error {
	a.serviceTunnelsMu.Lock()
	serviceIDs := make([]int64, 0, len(a.serviceTunnels))
	for id := range a.serviceTunnels {
		serviceIDs = append(serviceIDs, id)
	}
	a.serviceTunnelsMu.Unlock()

	for _, id := range serviceIDs {
		_ = a.StopServiceTunnel(id)
	}

	a.closeAllExternalEditSessions()
	a.closeAllTerminalSessions()

	if a.db != nil {
		if err := a.db.Close(); err != nil {
			return err
		}
		a.db = nil
	}

	paths := make([]string, 0, 3)
	if dir, err := appConfigDir(); err == nil {
		paths = append(paths, dir)
	}
	if dir, err := legacyAppConfigDir(); err == nil {
		paths = append(paths, dir)
	}
	if legacyDB, err := filepath.Abs("sshclient.db"); err == nil {
		paths = append(paths, legacyDB)
	}

	for _, path := range paths {
		if err := os.RemoveAll(path); err != nil {
			return err
		}
	}

	return nil
}
