package main

import (
	"errors"
	"fmt"
	"portline/database"

	"github.com/pkg/browser"
)

func (a *App) CreateService(input database.CreateServiceInput) error {
	if input.ServerID == 0 {
		return errors.New("server is required")
	}
	if input.Name == "" {
		return errors.New("name is required")
	}
	if input.Type == "" {
		return errors.New("type is required")
	}
	if input.LocalPort < 1 || input.LocalPort > 65535 {
		return errors.New("local port must be between 1 and 65535")
	}
	if input.RemoteHost == "" {
		return errors.New("remote host is required")
	}
	if input.RemotePort < 1 || input.RemotePort > 65535 {
		return errors.New("remote port must be between 1 and 65535")
	}

	return database.CreateService(a.db, input)
}

func (a *App) ListServices(serverID int64) ([]database.Service, error) {
	return database.ListServices(a.db, serverID)
}

func (a *App) DeleteService(id int64) error {
	_ = a.StopServiceTunnel(id)
	return database.DeleteService(a.db, id)
}

func (a *App) UpdateService(input database.UpdateServiceInput) error {
	if input.ID == 0 {
		return errors.New("service is required")
	}
	if input.Name == "" {
		return errors.New("name is required")
	}
	if input.Type == "" {
		return errors.New("type is required")
	}
	if input.LocalPort < 1 || input.LocalPort > 65535 {
		return errors.New("local port must be between 1 and 65535")
	}
	if input.RemoteHost == "" {
		return errors.New("remote host is required")
	}
	if input.RemotePort < 1 || input.RemotePort > 65535 {
		return errors.New("remote port must be between 1 and 65535")
	}

	_ = a.StopServiceTunnel(input.ID)
	return database.UpdateService(a.db, input)
}

func (a *App) OpenService(serviceID int64) error {
	if serviceID == 0 {
		return errors.New("service is required")
	}

	service, err := database.GetService(a.db, serviceID)
	if err != nil {
		return err
	}

	switch service.Type {
	case "http", "s3":
		return browser.OpenURL(fmt.Sprintf("http://127.0.0.1:%d", service.LocalPort))
	default:
		return errors.New("service type does not support browser open")
	}
}
