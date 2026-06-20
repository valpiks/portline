package main

import (
	"portline/client"
	"portline/database"
)

func (a *App) DiscoverDockerServices(serverID int64, options client.DockerDiscoveryOptions) ([]client.DockerServiceCandidate, error) {
	sshClient, err := client.ConnectForServer(a.db, serverID)
	if err != nil {
		return nil, err
	}
	defer sshClient.Close()

	candidates, err := client.DiscoverDockerServicesWithClient(sshClient, options)
	if err != nil {
		return nil, err
	}

	services, err := database.ListServices(a.db, serverID)
	if err != nil {
		return nil, err
	}

	markExistingDockerCandidates(candidates, services)

	return candidates, nil
}

func markExistingDockerCandidates(candidates []client.DockerServiceCandidate, services []database.Service) {
	for index := range candidates {
		for _, service := range services {
			if service.Type == candidates[index].Type &&
				service.RemoteHost == candidates[index].RemoteHost &&
				service.RemotePort == candidates[index].RemotePort {
				candidates[index].AlreadyExists = true
				break
			}
		}
	}
}
