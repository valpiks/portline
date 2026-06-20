package main

import (
	"portline/client"
	"time"
)

func (a *App) setServiceTunnelStatus(serviceID int64, state ServiceTunnelState, lastError string, attempts int) {
	now := time.Now().Format(time.RFC3339)

	a.serviceStatusMu.Lock()
	defer a.serviceStatusMu.Unlock()

	status := a.serviceStatus[serviceID]
	if state == ServiceTunnelStarting {
		status.StartedAt = now
	}
	if status.StartedAt == "" && state == ServiceTunnelRunning {
		status.StartedAt = now
	}
	status.ServiceID = serviceID
	status.State = state
	status.LastError = lastError
	status.UpdatedAt = now
	status.ReconnectAttempts = attempts

	a.serviceStatus[serviceID] = status
}

func (a *App) markServiceTunnelExplicitlyStopped(serviceID int64, stopped bool) {
	a.serviceStatusMu.Lock()
	defer a.serviceStatusMu.Unlock()

	status := a.serviceStatus[serviceID]
	status.ServiceID = serviceID
	status.ExplicitlyStopped = stopped
	status.UpdatedAt = time.Now().Format(time.RFC3339)
	a.serviceStatus[serviceID] = status
}

func (a *App) getServiceTunnelStatus(serviceID int64) ServiceTunnelRuntimeStatus {
	a.serviceStatusMu.Lock()
	defer a.serviceStatusMu.Unlock()

	return a.serviceStatus[serviceID]
}

func (a *App) isCurrentServiceTunnel(serviceID int64, tunnelID string) bool {
	a.serviceTunnelsMu.Lock()
	defer a.serviceTunnelsMu.Unlock()

	tunnel, ok := a.serviceTunnels[serviceID]
	return ok && tunnel.ID == tunnelID
}

func (a *App) watchServiceTunnel(serviceID int64) {
	ticker := time.NewTicker(3 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		status := a.getServiceTunnelStatus(serviceID)

		if status.ExplicitlyStopped || status.State == ServiceTunnelStopping || status.State == ServiceTunnelStopped || status.State == ServiceTunnelReconnecting {
			return
		}

		a.serviceTunnelsMu.Lock()
		tunnel, ok := a.serviceTunnels[serviceID]
		a.serviceTunnelsMu.Unlock()

		if !ok || tunnel.SSHClient == nil {
			a.reconnectServiceTunnel(serviceID)
			return
		}

		_, _, err := tunnel.SSHClient.SendRequest("keepalive@portline", true, nil)
		if err != nil {
			a.reconnectServiceTunnel(serviceID)
			return
		}
	}
}

func (a *App) watchTunnelEvents(serviceID int64, tunnelID string, events <-chan client.TunnelEvent) {
	for event := range events {
		if event.Error == nil {
			continue
		}

		status := a.getServiceTunnelStatus(serviceID)

		if status.ExplicitlyStopped || status.State == ServiceTunnelStopping || status.State == ServiceTunnelStopped || status.State == ServiceTunnelReconnecting {
			return
		}
		if !a.isCurrentServiceTunnel(serviceID, tunnelID) {
			return
		}

		a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, event.Error.Error(), status.ReconnectAttempts)
		go a.reconnectServiceTunnel(serviceID)
		return
	}
}

func (a *App) reconnectServiceTunnel(serviceID int64) {
	delays := []time.Duration{
		1 * time.Second,
		2 * time.Second,
		5 * time.Second,
		10 * time.Second,
	}

	for attempt, delay := range delays {
		status := a.getServiceTunnelStatus(serviceID)

		if status.ExplicitlyStopped {
			return
		}

		a.setServiceTunnelStatus(serviceID, ServiceTunnelReconnecting, status.LastError, attempt+1)
		time.Sleep(delay)

		a.serviceTunnelsMu.Lock()
		oldTunnel, ok := a.serviceTunnels[serviceID]
		if ok {
			delete(a.serviceTunnels, serviceID)
		}
		a.serviceTunnelsMu.Unlock()

		if ok {
			if oldTunnel.Listener != nil {
				_ = oldTunnel.Listener.Close()
			}
			if oldTunnel.SSHClient != nil {
				_ = oldTunnel.SSHClient.Close()
			}
		}

		if err := a.StartServiceTunnel(serviceID); err == nil {
			a.setServiceTunnelStatus(serviceID, ServiceTunnelRunning, "", attempt+1)
			return
		} else {
			a.setServiceTunnelStatus(serviceID, ServiceTunnelReconnecting, err.Error(), attempt+1)
		}
	}
	a.setServiceTunnelStatus(serviceID, ServiceTunnelFailed, "reconnect attempts exhausted", len(delays))
}

func (a *App) ListServiceTunnelStatuses() []ServiceTunnelRuntimeStatus {
	a.serviceStatusMu.Lock()
	defer a.serviceStatusMu.Unlock()

	result := make([]ServiceTunnelRuntimeStatus, 0, len(a.serviceStatus))
	for _, status := range a.serviceStatus {
		result = append(result, status)
	}

	return result
}
