package main

import (
	"context"
	"embed"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	linuxoptions "github.com/wailsapp/wails/v2/pkg/options/linux"
	"github.com/wailsapp/wails/v2/pkg/options/mac"
)

//go:embed all:frontend/dist
var assets embed.FS

//go:embed build/appicon.png
var appIcon []byte

func main() {
	app := NewApp()

	err := wails.Run(&options.App{
		Title:            "Portline",
		Width:            1320,
		Height:           900,
		DisableResize:    false,
		MinWidth:         900,
		MinHeight:        600,
		Assets:           assets,
		BackgroundColour: &options.RGBA{R: 241, G: 245, B: 244, A: 1},
		Mac: &mac.Options{
			DisableZoom: false,
			Preferences: &mac.Preferences{
				FullscreenEnabled: mac.Enabled,
			},
		},
		Linux: &linuxoptions.Options{
			Icon:        appIcon,
			ProgramName: "portline",
		},
		OnStartup: func(ctx context.Context) {
			app.startup(ctx)
			setupMacApplicationMenu(ctx)
		},
		OnBeforeClose: app.beforeClose,
		OnShutdown:    app.shutdown,
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
