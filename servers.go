package main

import (
	"errors"
	"portline/client"
	"portline/database"
)

func (a *App) CheckLocalPort(port int) LocalPortCheckResult {
	if client.IsLocalPortAvailable(port) {
		return LocalPortCheckResult{
			Port:      port,
			Available: true,
		}
	}

	suggestedPort, ok := client.FindNextAvailableLocalPort(port+1, 50)
	if !ok {
		return LocalPortCheckResult{
			Port:      port,
			Available: false,
		}
	}

	return LocalPortCheckResult{
		Port:          port,
		Available:     false,
		SuggestedPort: suggestedPort,
	}
}

func (a *App) CreateServer(input database.CreateServerInput) error {
	if input.Name == "" {
		return errors.New("server name is required")
	}
	if input.Host == "" {
		return errors.New("host is required")
	}
	if input.Username == "" {
		return errors.New("username is required")
	}
	if input.Port == 0 {
		input.Port = 22
	}
	if input.Port < 1 || input.Port > 65535 {
		return errors.New("port must be between 1 and 65535")
	}

	return database.CreateServer(a.db, input)
}

func (a *App) ListServers() ([]database.Server, error) {
	return database.ListServers(a.db)
}

func (a *App) DeleteServer(id int64) error {
	services, err := database.ListServices(a.db, id)
	if err != nil {
		return err
	}

	for _, service := range services {
		_ = a.StopServiceTunnel(service.ID)
	}

	return database.DeleteServer(a.db, id)
}

func (a *App) UpdateServer(input database.UpdateServerInput) error {
	if input.ID == 0 {
		return errors.New("server is required")
	}
	if input.Name == "" {
		return errors.New("server name is required")
	}
	if input.Host == "" {
		return errors.New("host is required")
	}
	if input.Username == "" {
		return errors.New("username is required")
	}
	if input.Port == 0 {
		input.Port = 22
	}
	if input.Port < 1 || input.Port > 65535 {
		return errors.New("port must be between 1 and 65535")
	}

	return database.UpdateServer(a.db, input)
}

func (a *App) TestServerConnection(server database.Server) error {
	var err error
	if server.ID > 0 {
		err = client.TestServerConnection(a.db, server.ID)
	} else {
		err = client.TestConnection(server.Host, server.Port, server.Username)
	}
	if server.ID > 0 {
		input := database.ConnectionHistoryInput{
			ServerID: server.ID,
			Kind:     "ssh_test",
			Success:  err == nil,
		}
		if err != nil {
			input.ErrorMessage = err.Error()
		}
		_ = database.AddConnectionHistory(a.db, input)
	}

	return err
}
