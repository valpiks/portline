package main

import (
	"errors"
	"portline/database"

	wailsruntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

func (a *App) SelectImportConfigPath() (string, error) {
	return wailsruntime.OpenFileDialog(a.ctx, wailsruntime.OpenDialogOptions{
		Title: "Import Portline config",
		Filters: []wailsruntime.FileFilter{
			{
				DisplayName: "Portline config (*.json)",
				Pattern:     "*.json",
			},
		},
	})
}

func (a *App) SelectExportConfigPath() (string, error) {
	return wailsruntime.SaveFileDialog(a.ctx, wailsruntime.SaveDialogOptions{
		Title:                "Export Portline config",
		DefaultFilename:      "portline-config.json",
		CanCreateDirectories: true,
		Filters: []wailsruntime.FileFilter{
			{
				DisplayName: "Portline config (*.json)",
				Pattern:     "*.json",
			},
		},
	})
}

func (a *App) ExportConfig(input database.ExportConfigInput) error {
	if input.Path == "" {
		return errors.New("export path is required")
	}

	return database.ExportConfig(a.db, input)
}

func (a *App) PreviewImportConfig(path string) (database.ImportPreview, error) {
	if path == "" {
		return database.ImportPreview{}, errors.New("config path is required")
	}

	return database.PreviewImportConfig(a.db, path)
}

func (a *App) ImportSelectedConfig(input database.ImportConfigInput) error {
	if input.Path == "" {
		return errors.New("config path is required")
	}

	if input.Mode == "" {
		input.Mode = "duplicate"
	}

	if input.Mode != "duplicate" && input.Mode != "merge" {
		return errors.New("invalid import mode")
	}

	if len(input.SelectedServerIDs) == 0 {
		return errors.New("select at least one server")
	}

	return database.ImportSelectedConfig(a.db, input)
}
