//go:build !windows

package client

import (
	"bufio"
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

var agentOutputSocketPattern = regexp.MustCompile(`SSH_AUTH_SOCK=([^;]+)`)

func connectPlatformAgent() (net.Conn, error) {
	if conn, err := connectUnixAgentFromEnv(); err == nil {
		return conn, nil
	}

	if socket, err := findExistingUnixAgentSocket(); err == nil {
		if conn, dialErr := dialUnixAgent(socket); dialErr == nil {
			_ = os.Setenv("SSH_AUTH_SOCK", socket)
			return conn, nil
		}
	}

	if err := startUnixAgent(); err != nil {
		return nil, err
	}

	return connectUnixAgentFromEnv()
}

func connectUnixAgentFromEnv() (net.Conn, error) {
	agentSocket := strings.TrimSpace(os.Getenv("SSH_AUTH_SOCK"))
	if agentSocket == "" {
		return nil, fmt.Errorf("ssh-agent is not available: SSH_AUTH_SOCK is not set")
	}

	return dialUnixAgent(agentSocket)
}

func dialUnixAgent(socket string) (net.Conn, error) {
	conn, err := net.DialTimeout("unix", socket, 2*time.Second)
	if err != nil {
		return nil, fmt.Errorf("connect to ssh-agent: %w", err)
	}

	return conn, nil
}

func findExistingUnixAgentSocket() (string, error) {
	candidates := []string{}
	if runtimeDir := strings.TrimSpace(os.Getenv("XDG_RUNTIME_DIR")); runtimeDir != "" {
		candidates = append(candidates,
			filepath.Join(runtimeDir, "ssh-agent.socket"),
			filepath.Join(runtimeDir, "keyring", "ssh"),
			filepath.Join(runtimeDir, "gnupg", "S.gpg-agent.ssh"),
		)
	}

	tmpCandidates, _ := filepath.Glob("/tmp/ssh-*/agent.*")
	candidates = append(candidates, tmpCandidates...)

	for _, candidate := range candidates {
		if candidate == "" {
			continue
		}
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			return candidate, nil
		}
	}

	return "", fmt.Errorf("ssh-agent socket not found")
}

func startUnixAgent() error {
	if _, err := exec.LookPath("ssh-agent"); err != nil {
		return fmt.Errorf("ssh-agent is not installed")
	}

	output, err := exec.Command("ssh-agent", "-s").Output()
	if err != nil {
		return fmt.Errorf("start ssh-agent: %w", err)
	}

	socket := parseUnixAgentSocket(string(output))
	if socket == "" {
		return fmt.Errorf("start ssh-agent: SSH_AUTH_SOCK was not returned")
	}

	return os.Setenv("SSH_AUTH_SOCK", socket)
}

func parseUnixAgentSocket(output string) string {
	scanner := bufio.NewScanner(strings.NewReader(output))
	for scanner.Scan() {
		matches := agentOutputSocketPattern.FindStringSubmatch(scanner.Text())
		if len(matches) == 2 {
			return matches[1]
		}
	}

	return ""
}
