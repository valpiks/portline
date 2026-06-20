package main

import (
	"errors"
	"fmt"
	"net"
	"net/http"
	"portline/database"
	"time"
)

func (a *App) SetServerFavorite(id int64, isFavorite bool) error {
	return database.SetServerFavorite(a.db, id, isFavorite)
}

func (a *App) SetServiceFavorite(id int64, isFavorite bool) error {
	return database.SetServiceFavorite(a.db, id, isFavorite)
}

func (a *App) ListConnectionHistory(limit int) ([]database.ConnectionHistoryEntry, error) {
	return database.ListConnectionHistory(a.db, limit)
}

func (a *App) ListServerConnectionHistory(serverID int64, limit int) ([]database.ConnectionHistoryEntry, error) {
	if serverID == 0 {
		return nil, errors.New("server is required")
	}

	return database.ListServerConnectionHistory(a.db, serverID, limit)
}

func (a *App) ListServerConnectionSummaries() ([]database.ServerConnectionSummary, error) {
	return database.ListServerConnectionSummaries(a.db)
}

func (a *App) SetServiceAutoStart(id int64, autoStart bool) error {
	if id == 0 {
		return errors.New("service is required")
	}

	return database.SetServiceAutoStart(a.db, id, autoStart)
}

func (a *App) startAutoStartTunnels() {
	services, err := database.ListAutoStartServices(a.db)
	if err != nil {
		return
	}

	for _, service := range services {
		_ = a.StartServiceTunnel(service.ID)
	}
}

func (a *App) CheckServiceHealth(serviceID int64) (ServiceHealthStatus, error) {
	if serviceID == 0 {
		return ServiceHealthStatus{}, errors.New("service is required")
	}

	service, err := database.GetService(a.db, serviceID)
	if err != nil {
		return ServiceHealthStatus{}, err
	}

	status := ServiceHealthStatus{
		ServiceID: serviceID,
		CheckedAt: time.Now().Format(time.RFC3339),
		Reachable: false,
	}

	if service.Type == "http" || service.Type == "s3" {
		err = checkHTTPHealth(service.LocalPort)
	} else {
		err = checkTCPHealth(service.LocalPort)
	}

	if err != nil {
		status.Error = err.Error()
	} else {
		status.Reachable = true
	}

	a.serviceHealthMu.Lock()
	a.serviceHealth[service.ID] = status
	a.serviceHealthMu.Unlock()

	return status, nil
}

func (a *App) ListServiceHealthStatuses() []ServiceHealthStatus {
	a.serviceHealthMu.Lock()
	defer a.serviceHealthMu.Unlock()

	result := make([]ServiceHealthStatus, 0, len(a.serviceHealth))
	for _, status := range a.serviceHealth {
		result = append(result, status)
	}

	return result
}

func checkHTTPHealth(localport int) error {
	client := &http.Client{
		Timeout: 2 * time.Second,
	}

	resp, err := client.Get(fmt.Sprintf("http://127.0.0.1:%d", localport))
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 500 {
		return fmt.Errorf("http status %d", resp.StatusCode)
	}

	return nil
}

func checkTCPHealth(localport int) error {
	conn, err := net.DialTimeout("tcp", fmt.Sprintf("127.0.0.1:%d", localport), 2*time.Second)
	if err != nil {
		return err
	}
	defer conn.Close()

	return nil
}
