package main

import (
	"errors"
	"fmt"
	"net"
	"portline/client"
	"portline/database"
	"time"

	"golang.org/x/crypto/ssh"
)

type LocalPortBusyError struct {
	Port          int `json:"port"`
	SuggestedPort int `json:"suggestedPort,omitempty"`
}

type ServiceTunnelState string

type ActiveTunnel struct {
	ID        string
	Listener  net.Listener
	SSHClient *ssh.Client
}

type ActiveServiceTunnel struct {
	ServiceID int64 `json:"serviceId"`
}

type LocalPortCheckResult struct {
	Port          int  `json:"port"`
	Available     bool `json:"available"`
	SuggestedPort int  `json:"suggestedPort,omitempty"`
}

type ServiceHealthStatus struct {
	ServiceID int64  `json:"serviceId"`
	CheckedAt string `json:"checkedAt"`
	Reachable bool   `json:"reachable"`
	Error     string `json:"error"`
}

type ServiceTunnelRuntimeStatus struct {
	ServiceID         int64              `json:"serviceId"`
	State             ServiceTunnelState `json:"state"`
	LastError         string             `json:"lastError"`
	StartedAt         string             `json:"startedAt"`
	UpdatedAt         string             `json:"updatedAt"`
	ReconnectAttempts int                `json:"reconnectAttempts"`
	ExplicitlyStopped bool               `json:"-"`
}

const (
	ServiceTunnelStarting     ServiceTunnelState = "starting"
	ServiceTunnelRunning      ServiceTunnelState = "running"
	ServiceTunnelStopping     ServiceTunnelState = "stopping"
	ServiceTunnelStopped      ServiceTunnelState = "stopped"
	ServiceTunnelFailed       ServiceTunnelState = "failed"
	ServiceTunnelReconnecting ServiceTunnelState = "reconnecting"
)

func (e LocalPortBusyError) Error() string {
	if e.SuggestedPort > 0 {
		return fmt.Sprintf("local port %d is busy; suggested port: %d", e.Port, e.SuggestedPort)
	}

	return fmt.Sprintf("local port %d is busy", e.Port)
}

func (a *App) StartServiceTunnel(serviceID int64) error {
	if serviceID == 0 {
		return errors.New("service is required")
	}

	a.markServiceTunnelExplicitlyStopped(serviceID, false)
	a.setServiceTunnelStatus(serviceID, ServiceTunnelStarting, "", 0)

	service, err := database.GetService(a.db, serviceID)
	if err != nil {
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}

	if service.LocalPort < 1 || service.LocalPort > 65535 {
		err := errors.New("local port must be between 1 and 65535")
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}
	if service.RemotePort < 1 || service.RemotePort > 65535 {
		err := errors.New("remote port must be between 1 and 65535")
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}
	if service.RemoteHost == "" {
		err := errors.New("remote host is required")
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}

	a.stopServiceTunnel(serviceID, false)
	a.setServiceTunnelStatus(serviceID, ServiceTunnelStarting, "", 0)

	if !client.IsLocalPortAvailable(service.LocalPort) {
		suggestedPort, ok := client.FindNextAvailableLocalPort(service.LocalPort+1, 50)
		if !ok {
			err := LocalPortBusyError{
				Port: service.LocalPort,
			}
			a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
			return err
		}

		err := LocalPortBusyError{
			Port:          service.LocalPort,
			SuggestedPort: suggestedPort,
		}
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}

	server, err := database.GetServer(a.db, service.ServerID)
	if err != nil {
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}

	sshClient, err := client.ConnectForServer(a.db, server.ID)
	if err != nil {
		_ = database.AddConnectionHistory(a.db, database.ConnectionHistoryInput{
			ServerID:     server.ID,
			ServiceID:    service.ID,
			Kind:         "tunnel",
			Success:      false,
			ErrorMessage: err.Error(),
		})
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}

	listener, events, err := client.StartTunnel(
		sshClient,
		service.LocalPort,
		service.RemoteHost,
		service.RemotePort,
	)
	if err != nil {
		_ = sshClient.Close()
		_ = database.AddConnectionHistory(a.db, database.ConnectionHistoryInput{
			ServerID:     server.ID,
			ServiceID:    service.ID,
			Kind:         "tunnel",
			Success:      false,
			ErrorMessage: err.Error(),
		})
		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, err.Error(), 0)
		return err
	}

	tunnelID := fmt.Sprintf("%d", time.Now().UnixNano())

	a.serviceTunnelsMu.Lock()
	a.serviceTunnels[serviceID] = ActiveTunnel{
		ID:        tunnelID,
		Listener:  listener,
		SSHClient: sshClient,
	}
	a.serviceTunnelsMu.Unlock()

	a.setServiceTunnelStatus(serviceID, ServiceTunnelRunning, "", 0)

	_ = database.AddConnectionHistory(a.db, database.ConnectionHistoryInput{
		ServerID:  server.ID,
		ServiceID: service.ID,
		Kind:      "tunnel",
		Success:   true,
	})

	go func() {
		_, _ = a.CheckServiceHealth(serviceID)
	}()

	go a.watchServiceTunnel(serviceID)
	go a.watchTunnelEvents(serviceID, tunnelID, events)

	return nil
}

func (a *App) StopServiceTunnel(serviceID int64) error {
	a.stopServiceTunnel(serviceID, true)
	return nil
}

func (a *App) ListActiveServiceTunnels() []ActiveServiceTunnel {
	a.serviceTunnelsMu.Lock()
	defer a.serviceTunnelsMu.Unlock()

	result := make([]ActiveServiceTunnel, 0, len(a.serviceTunnels))

	for serviceID := range a.serviceTunnels {
		result = append(result, ActiveServiceTunnel{
			ServiceID: serviceID,
		})
	}

	return result
}

func (a *App) stopServiceTunnel(serviceID int64, explicit bool) {
	if explicit {
		a.markServiceTunnelExplicitlyStopped(serviceID, true)
	}
	a.setServiceTunnelStatus(serviceID, ServiceTunnelStopping, "", 0)

	a.serviceTunnelsMu.Lock()
	tunnel, ok := a.serviceTunnels[serviceID]
	if ok {
		delete(a.serviceTunnels, serviceID)
	}
	a.serviceTunnelsMu.Unlock()

	if tunnel.Listener != nil {
		_ = tunnel.Listener.Close()
	}

	if tunnel.SSHClient != nil {
		_ = tunnel.SSHClient.Close()
	}

	a.serviceHealthMu.Lock()
	delete(a.serviceHealth, serviceID)
	a.serviceHealthMu.Unlock()

	if explicit || ok {
		a.setServiceTunnelStatus(serviceID, ServiceTunnelStopped, "", 0)
	}
}
