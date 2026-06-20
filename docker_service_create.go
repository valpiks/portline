package main

import (
	"database/sql"
	"errors"
	"portline/client"
	"portline/database"
	"strings"
)

func (a *App) CreateServiceFromDockerCandidate(serverID int64, candidate client.DockerServiceCandidate) error {
	candidate.Name = strings.TrimSpace(candidate.Name)
	candidate.Type = strings.TrimSpace(candidate.Type)
	candidate.RemoteHost = strings.TrimSpace(candidate.RemoteHost)

	if candidate.Type == "" {
		candidate.Type = "tcp"
	}
	if candidate.RemoteHost == "" {
		candidate.RemoteHost = "127.0.0.1"
	}

	if err := ensureDockerServiceCanBeCreated(a.db, serverID, candidate); err != nil {
		return err
	}

	return a.CreateService(database.CreateServiceInput{
		ServerID:   serverID,
		Name:       candidate.Name,
		Type:       candidate.Type,
		LocalPort:  candidate.LocalPort,
		RemoteHost: candidate.RemoteHost,
		RemotePort: candidate.RemotePort,
	})
}

func ensureDockerServiceCanBeCreated(db *sql.DB, serverID int64, candidate client.DockerServiceCandidate) error {
	services, err := database.ListServices(db, serverID)
	if err != nil {
		return err
	}

	if serviceEndpointExists(services, candidate.Type, candidate.RemoteHost, candidate.RemotePort) {
		return errors.New("service for this remote endpoint already exists")
	}

	if localPortExists(services, candidate.LocalPort) {
		return errors.New("local port is already used by another service")
	}

	return nil
}

func serviceEndpointExists(services []database.Service, serviceType string, remoteHost string, remotePort int) bool {
	for _, service := range services {
		if service.Type == serviceType && service.RemoteHost == remoteHost && service.RemotePort == remotePort {
			return true
		}
	}
	return false
}

func localPortExists(services []database.Service, localPort int) bool {
	for _, service := range services {
		if service.LocalPort == localPort {
			return true
		}
	}
	return false
}
