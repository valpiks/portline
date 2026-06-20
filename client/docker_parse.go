package client

import (
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
)

func parseDockerInspect(raw string) ([]dockerInspectContainer, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return []dockerInspectContainer{}, nil
	}

	var containers []dockerInspectContainer
	if err := json.Unmarshal([]byte(raw), &containers); err != nil {
		return nil, fmt.Errorf("failed to parse docker inspect output: %w", err)
	}

	return containers, nil
}

func parseDockerPortKey(value string) (port int, protocol string, ok bool) {
	parts := strings.Split(value, "/")
	if len(parts) != 2 {
		return 0, "", false
	}

	port, err := strconv.Atoi(parts[0])
	if err != nil {
		return 0, "", false
	}

	return port, parts[1], true
}

func normalizeDockerHostIP(hostIP string) string {
	switch hostIP {
	case "", "0.0.0.0", "::":
		return "127.0.0.1"
	default:
		return hostIP
	}
}

func shortContainerID(containerID string) string {
	if len(containerID) <= 12 {
		return containerID
	}
	return containerID[:12]
}

func trimDockerContainerName(name string) string {
	return strings.TrimPrefix(name, "/")
}
