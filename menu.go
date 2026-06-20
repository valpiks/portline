package main

import (
	"context"
	"runtime"

	"github.com/wailsapp/wails/v2/pkg/menu"
	wailsruntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

func setupMacApplicationMenu(ctx context.Context) {
	if runtime.GOOS != "darwin" {
		return
	}

	settings, _ := LoadSettingsFromDisk()

	languageMenu := menu.NewMenu()
	var englishItem *menu.MenuItem
	var russianItem *menu.MenuItem
	saveAndEmitLanguage := func(language string) {
		current, _ := LoadSettingsFromDisk()
		current.Language = language
		_ = SaveSettingsToDisk(current)
		wailsruntime.EventsEmit(ctx, "settings:language-changed", language)
	}

	englishItem = languageMenu.AddRadio("English", settings.Language == "en", nil, func(_ *menu.CallbackData) {
		saveAndEmitLanguage("en")
		englishItem.SetChecked(true)
		russianItem.SetChecked(false)
		wailsruntime.MenuUpdateApplicationMenu(ctx)
	})
	russianItem = languageMenu.AddRadio("Русский", settings.Language == "ru", nil, func(_ *menu.CallbackData) {
		saveAndEmitLanguage("ru")
		englishItem.SetChecked(false)
		russianItem.SetChecked(true)
		wailsruntime.MenuUpdateApplicationMenu(ctx)
	})

	appMenu := menu.NewMenuFromItems(
		menu.AppMenu(),
		menu.SubMenu("Settings", menu.NewMenuFromItems(
			menu.Text("Theme Settings...", nil, func(_ *menu.CallbackData) {
				wailsruntime.EventsEmit(ctx, "settings:open-settings")
			}),
			menu.SubMenu("Language", languageMenu),
		)),
		menu.EditMenu(),
		menu.WindowMenu(),
	)

	wailsruntime.MenuSetApplicationMenu(ctx, appMenu)
}
