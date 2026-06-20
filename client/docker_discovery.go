package client

import "golang.org/x/crypto/ssh"

func DiscoverDockerServices(host string, port int, username string, options DockerDiscoveryOptions) ([]DockerServiceCandidate, error) {
	sshClient, err := ConnectWithAgent(host, port, username)
	if err != nil {
		return nil, err
	}
	defer sshClient.Close()

	return DiscoverDockerServicesWithClient(sshClient, options)
}

func DiscoverDockerServicesWithClient(sshClient *ssh.Client, options DockerDiscoveryOptions) ([]DockerServiceCandidate, error) {
	if err := ensureDockerAvailable(sshClient, options); err != nil {
		return nil, err
	}

	raw, err := fetchDockerInspect(sshClient, options)
	if err != nil {
		return nil, err
	}

	containers, err := parseDockerInspect(raw)
	if err != nil {
		return nil, err
	}

	return buildDockerServiceCandidates(containers), nil
}
