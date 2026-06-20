package main

import (
	"context"
	"database/sql"
	"portline/database"
	"sync"
)

// App struct
type App struct {
	ctx context.Context
	db  *sql.DB

	serviceTunnelsMu sync.Mutex
	serviceTunnels   map[int64]ActiveTunnel

	serviceHealthMu sync.Mutex
	serviceHealth   map[int64]ServiceHealthStatus

	externalEditMu       sync.Mutex
	externalEditSessions map[string]ExternalEditSession

	serviceStatusMu sync.Mutex
	serviceStatus   map[int64]ServiceTunnelRuntimeStatus

	terminalsMu sync.Mutex
	terminals   map[string]*TerminalSession
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{
		serviceTunnels:       make(map[int64]ActiveTunnel),
		serviceHealth:        make(map[int64]ServiceHealthStatus),
		externalEditSessions: make(map[string]ExternalEditSession),
		serviceStatus:        make(map[int64]ServiceTunnelRuntimeStatus),
		terminals:            make(map[string]*TerminalSession),
	}
}

// startup is called at application startup
func (a *App) startup(ctx context.Context) {
	// Perform your setup here
	a.ctx = ctx

	db, err := database.InitSqlite()
	if err != nil {
		panic(err)
	}

	a.db = db

	go a.startAutoStartTunnels()
}

// beforeClose is called when the application is about to quit,
// either by clicking the window close button or calling runtime.Quit.
// Returning true will cause the application to continue, false will continue shutdown as normal.
func (a *App) beforeClose(ctx context.Context) (prevent bool) {
	return false
}

// shutdown is called at application termination
func (a *App) shutdown(ctx context.Context) {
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
	if a.db != nil {
		_ = a.db.Close()
	}
}
