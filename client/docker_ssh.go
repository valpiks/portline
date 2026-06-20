package client

import (
	"errors"
	"fmt"
	"strings"
	"time"

	"golang.org/x/crypto/ssh"
)

type DockerDiscoveryOptions struct {
	UseSudo bool `json:"useSudo"`
}

func ensureDockerAvailable(client *ssh.Client, options DockerDiscoveryOptions) error {
	command := `command -v docker >/dev/null 2>&1 && docker version >/dev/null 2>&1`
	if options.UseSudo {
		command = `command -v docker >/dev/null 2>&1 && sudo -n docker version >/dev/null 2>&1`
	}

	_, err := runSSHCommandWithTimeout(client, command, 8*time.Second)
	if err != nil {
		return errors.New("Docker is not available or current SSH user has no access to Docker daemon")
	}

	return nil
}

func fetchDockerInspect(client *ssh.Client, options DockerDiscoveryOptions) (string, error) {
	command := `ids=$(docker ps -q); if [ -z "$ids" ]; then echo "[]"; else docker inspect $ids; fi`
	if options.UseSudo {
		command = `ids=$(sudo -n docker ps -q); if [ -z "$ids" ]; then echo "[]"; else sudo -n docker inspect $ids; fi`
	}

	return runSSHCommandWithTimeout(client, command, 15*time.Second)
}

func runSSHCommandWithTimeout(client *ssh.Client, command string, timeout time.Duration) (string, error) {
	session, err := client.NewSession()
	if err != nil {
		return "", err
	}
	defer session.Close()

	done := make(chan struct {
		output []byte
		err    error
	}, 1)

	go func() {
		output, err := session.CombinedOutput(command)
		done <- struct {
			output []byte
			err    error
		}{output: output, err: err}
	}()

	select {
	case result := <-done:
		if result.err != nil {
			return "", fmt.Errorf("%w: %s", result.err, strings.TrimSpace(string(result.output)))
		}
		return string(result.output), nil
	case <-time.After(timeout):
		_ = session.Close()
		return "", fmt.Errorf("command timed out after %s", timeout)
	}
}

func dockerCommand(options DockerDiscoveryOptions) string {
	if options.UseSudo {
		return "sudo docker"
	}
	return "docker"
}
