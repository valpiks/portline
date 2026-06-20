package client

import (
	"fmt"
	"net"
	"sort"
	"strconv"
	"strings"
)

type dockerExposedPort struct {
	Port     int
	Protocol string
}

func buildDockerServiceCandidates(containers []dockerInspectContainer) []DockerServiceCandidate {
	candidates := []DockerServiceCandidate{}
	usedLocalPorts := map[int]bool{}
	seen := map[string]bool{}

	for _, container := range containers {
		if !container.State.Running {
			continue
		}

		published := buildPublishedPortCandidates(container, usedLocalPorts, seen)
		candidates = append(candidates, published...)
		candidates = append(candidates, buildExposedPortCandidates(container, usedLocalPorts, seen, published)...)
		candidates = append(candidates, buildTraefikCandidates(container, usedLocalPorts, seen, published)...)
	}

	sort.Slice(candidates, func(i, j int) bool {
		if candidates[i].ComposeProject != candidates[j].ComposeProject {
			return candidates[i].ComposeProject < candidates[j].ComposeProject
		}
		if candidates[i].ContainerName != candidates[j].ContainerName {
			return candidates[i].ContainerName < candidates[j].ContainerName
		}
		if candidates[i].Source != candidates[j].Source {
			return candidates[i].Source < candidates[j].Source
		}
		return candidates[i].Name < candidates[j].Name
	})

	return candidates
}

func buildPublishedPortCandidates(container dockerInspectContainer, usedLocalPorts map[int]bool, seen map[string]bool) []DockerServiceCandidate {
	candidates := []DockerServiceCandidate{}
	labels := dockerLabels(container)
	containerName := trimDockerContainerName(container.Name)

	for portKey, bindings := range container.NetworkSettings.Ports {
		containerPort, protocol, ok := parseDockerPortKey(portKey)
		if !ok || len(bindings) == 0 {
			continue
		}

		for _, binding := range bindings {
			publishedPort, err := strconv.Atoi(binding.HostPort)
			if err != nil {
				continue
			}

			remoteHost := normalizeDockerHostIP(binding.HostIP)
			key := dockerCandidateKey(container.ID, "published", remoteHost, publishedPort, containerPort, protocol)
			if seen[key] {
				continue
			}
			seen[key] = true

			serviceType, confidence, reason := inferDockerServiceType(container.Config.Image, containerName, containerPort, publishedPort, labels, container.Config.Env)

			candidates = append(candidates, DockerServiceCandidate{
				ID:             buildDockerCandidateID(container.ID, "published", containerPort, protocol, publishedPort, ""),
				ContainerID:    container.ID,
				ContainerName:  containerName,
				Image:          container.Config.Image,
				ComposeProject: labels["com.docker.compose.project"],
				ComposeService: labels["com.docker.compose.service"],
				Name:           buildDockerServiceName(container, "published", serviceType, publishedPort, ""),
				Type:           serviceType,
				RemoteHost:     remoteHost,
				RemotePort:     publishedPort,
				LocalPort:      findAvailableLocalPort(suggestLocalPort(serviceType, publishedPort), usedLocalPorts),
				ContainerPort:  containerPort,
				HostIP:         binding.HostIP,
				PublishedPort:  publishedPort,
				Protocol:       protocol,
				Published:      true,
				Confidence:     confidence,
				Reason:         reason,
				Source:         "published",
				RiskLevel:      "safe",
			})
		}
	}

	return candidates
}

func buildExposedPortCandidates(container dockerInspectContainer, usedLocalPorts map[int]bool, seen map[string]bool, published []DockerServiceCandidate) []DockerServiceCandidate {
	candidates := []DockerServiceCandidate{}
	labels := dockerLabels(container)
	containerName := trimDockerContainerName(container.Name)
	networkName, containerIP := pickContainerNetwork(container)
	if containerIP == "" {
		return candidates
	}

	publishedPorts := map[string]bool{}
	for _, candidate := range published {
		publishedPorts[fmt.Sprintf("%d/%s", candidate.ContainerPort, candidate.Protocol)] = true
	}

	for _, exposed := range collectExposedPorts(container) {
		if publishedPorts[fmt.Sprintf("%d/%s", exposed.Port, exposed.Protocol)] {
			continue
		}

		key := dockerCandidateKey(container.ID, "exposed", containerIP, exposed.Port, exposed.Port, exposed.Protocol)
		if seen[key] {
			continue
		}
		seen[key] = true

		serviceType, confidence, reason := inferDockerServiceType(container.Config.Image, containerName, exposed.Port, 0, labels, container.Config.Env)

		candidates = append(candidates, DockerServiceCandidate{
			ID:             buildDockerCandidateID(container.ID, "exposed", exposed.Port, exposed.Protocol, exposed.Port, networkName),
			ContainerID:    container.ID,
			ContainerName:  containerName,
			Image:          container.Config.Image,
			ComposeProject: labels["com.docker.compose.project"],
			ComposeService: labels["com.docker.compose.service"],
			Name:           buildDockerServiceName(container, "exposed", serviceType, exposed.Port, ""),
			Type:           serviceType,
			RemoteHost:     containerIP,
			RemotePort:     exposed.Port,
			LocalPort:      findAvailableLocalPort(suggestLocalPort(serviceType, exposed.Port), usedLocalPorts),
			ContainerPort:  exposed.Port,
			Protocol:       exposed.Protocol,
			Published:      false,
			Confidence:     confidence,
			Reason:         reason,
			Source:         "exposed",
			NetworkName:    networkName,
			ContainerIP:    containerIP,
			RiskLevel:      "advanced",
		})
	}

	return candidates
}

func buildTraefikCandidates(container dockerInspectContainer, usedLocalPorts map[int]bool, seen map[string]bool, published []DockerServiceCandidate) []DockerServiceCandidate {
	candidates := []DockerServiceCandidate{}
	labels := dockerLabels(container)
	containerName := trimDockerContainerName(container.Name)
	networkName, containerIP := pickContainerNetwork(container)
	if containerIP == "" {
		return candidates
	}

	publishedPorts := map[int]bool{}
	for _, candidate := range published {
		publishedPorts[candidate.ContainerPort] = true
	}

	routes := collectTraefikRoutes(labels)
	for key, value := range labels {
		normalizedKey := strings.ToLower(key)
		if !strings.HasPrefix(normalizedKey, "traefik.http.services.") || !strings.HasSuffix(normalizedKey, ".loadbalancer.server.port") {
			continue
		}

		containerPort, err := strconv.Atoi(strings.TrimSpace(value))
		if err != nil || containerPort < 1 || containerPort > 65535 {
			continue
		}
		if publishedPorts[containerPort] {
			continue
		}

		serviceName := traefikServiceNameFromPortLabel(normalizedKey)
		route := routes[serviceName]
		dedupeKey := dockerCandidateKey(container.ID, "traefik", containerIP, containerPort, containerPort, "tcp")
		if seen[dedupeKey] {
			continue
		}
		seen[dedupeKey] = true

		candidates = append(candidates, DockerServiceCandidate{
			ID:             buildDockerCandidateID(container.ID, "traefik", containerPort, "tcp", containerPort, serviceName),
			ContainerID:    container.ID,
			ContainerName:  containerName,
			Image:          container.Config.Image,
			ComposeProject: labels["com.docker.compose.project"],
			ComposeService: labels["com.docker.compose.service"],
			Name:           buildDockerServiceName(container, "traefik", "http", containerPort, route),
			Type:           "http",
			RemoteHost:     containerIP,
			RemotePort:     containerPort,
			LocalPort:      findAvailableLocalPort(suggestLocalPort("http", containerPort), usedLocalPorts),
			ContainerPort:  containerPort,
			Protocol:       "tcp",
			Published:      false,
			Confidence:     "high",
			Reason:         "traefik service port label",
			Route:          route,
			Source:         "traefik",
			NetworkName:    networkName,
			ContainerIP:    containerIP,
			RiskLevel:      "advanced",
		})
	}

	return candidates
}

func collectExposedPorts(container dockerInspectContainer) []dockerExposedPort {
	seen := map[string]bool{}
	ports := []dockerExposedPort{}

	add := func(portKey string) {
		port, protocol, ok := parseDockerPortKey(portKey)
		if !ok {
			return
		}
		key := fmt.Sprintf("%d/%s", port, protocol)
		if seen[key] {
			return
		}
		seen[key] = true
		ports = append(ports, dockerExposedPort{Port: port, Protocol: protocol})
	}

	for portKey := range container.Config.ExposedPorts {
		add(portKey)
	}
	for portKey, bindings := range container.NetworkSettings.Ports {
		if len(bindings) == 0 {
			add(portKey)
		}
	}

	sort.Slice(ports, func(i, j int) bool {
		if ports[i].Port != ports[j].Port {
			return ports[i].Port < ports[j].Port
		}
		return ports[i].Protocol < ports[j].Protocol
	})

	return ports
}

func pickContainerNetwork(container dockerInspectContainer) (networkName string, ip string) {
	names := make([]string, 0, len(container.NetworkSettings.Networks))
	for name := range container.NetworkSettings.Networks {
		names = append(names, name)
	}
	sort.Strings(names)

	for _, name := range names {
		network := container.NetworkSettings.Networks[name]
		if strings.TrimSpace(network.IPAddress) != "" {
			return name, network.IPAddress
		}
	}

	return "", ""
}

func collectTraefikRoutes(labels map[string]string) map[string]string {
	routes := map[string]string{}

	for key, value := range labels {
		normalizedKey := strings.ToLower(key)
		if !strings.HasPrefix(normalizedKey, "traefik.http.routers.") || !strings.HasSuffix(normalizedKey, ".rule") {
			continue
		}

		routerName := strings.TrimSuffix(strings.TrimPrefix(normalizedKey, "traefik.http.routers."), ".rule")
		route := strings.TrimSpace(value)
		if routerName != "" && route != "" {
			routes[routerName] = route
		}
	}

	return routes
}

func traefikServiceNameFromPortLabel(key string) string {
	value := strings.TrimSuffix(strings.TrimPrefix(key, "traefik.http.services."), ".loadbalancer.server.port")
	return strings.TrimSpace(value)
}

func dockerCandidateKey(containerID string, source string, remoteHost string, remotePort int, containerPort int, protocol string) string {
	return fmt.Sprintf("%s:%s:%s:%d:%d:%s", shortContainerID(containerID), source, normalizeDockerHostIP(remoteHost), remotePort, containerPort, protocol)
}

func buildDockerCandidateID(containerID string, source string, containerPort int, protocol string, remotePort int, suffix string) string {
	parts := []string{shortContainerID(containerID), source, fmt.Sprintf("%d", containerPort), protocol, fmt.Sprintf("%d", remotePort)}
	if strings.TrimSpace(suffix) != "" {
		parts = append(parts, strings.TrimSpace(suffix))
	}
	return strings.Join(parts, ":")
}

func inferDockerServiceType(image string, containerName string, containerPort int, publishedPort int, labels map[string]string, env []string) (serviceType string, confidence string, reason string) {
	source := strings.ToLower(image + " " + containerName)
	envValues := envMap(env)

	if strings.Contains(source, "postgres") || envValues["POSTGRES_DB"] != "" {
		return "postgres", "high", "image/name/env contains postgres"
	}
	if strings.Contains(source, "mysql") || strings.Contains(source, "mariadb") || envValues["MYSQL_DATABASE"] != "" {
		return "mysql", "high", "image/name/env contains mysql/mariadb"
	}
	if strings.Contains(source, "mongo") || envValues["MONGO_INITDB_DATABASE"] != "" {
		return "mongodb", "high", "image/name/env contains mongo"
	}
	if strings.Contains(source, "redis") || envValues["REDIS_PASSWORD"] != "" {
		return "redis", "high", "image/name/env contains redis"
	}
	if strings.Contains(source, "minio") || envValues["MINIO_ROOT_USER"] != "" {
		return "s3", "high", "image/name/env contains minio"
	}

	switch containerPort {
	case 5432:
		return "postgres", "high", "container port 5432"
	case 3306:
		return "mysql", "high", "container port 3306"
	case 27017:
		return "mongodb", "high", "container port 27017"
	case 6379:
		return "redis", "high", "container port 6379"
	case 80, 443, 3000, 5000, 5173, 8000, 8080, 9000:
		return "http", "medium", "common web port"
	}

	if publishedPort == 80 || publishedPort == 443 {
		return "http", "medium", "published web port"
	}

	for key := range labels {
		if strings.HasPrefix(strings.ToLower(key), "traefik.http.") {
			return "http", "medium", "traefik http label"
		}
	}

	return "tcp", "low", "unknown service type"
}

func envMap(env []string) map[string]string {
	result := map[string]string{}

	for _, item := range env {
		key, value, ok := strings.Cut(item, "=")
		if !ok {
			continue
		}
		result[strings.ToUpper(strings.TrimSpace(key))] = strings.TrimSpace(value)
	}

	return result
}

func buildDockerServiceName(container dockerInspectContainer, source string, serviceType string, port int, route string) string {
	labels := dockerLabels(container)
	composeProject := strings.TrimSpace(labels["com.docker.compose.project"])
	composeService := strings.TrimSpace(labels["com.docker.compose.service"])

	if source == "traefik" && strings.TrimSpace(route) != "" {
		if composeService != "" {
			return fmt.Sprintf("%s %s", composeService, route)
		}
		containerName := trimDockerContainerName(container.Name)
		if containerName != "" {
			return fmt.Sprintf("%s %s", containerName, route)
		}
	}

	if composeProject != "" && composeService != "" {
		return fmt.Sprintf("%s / %s:%d", composeProject, composeService, port)
	}

	containerName := trimDockerContainerName(container.Name)
	if containerName != "" {
		return fmt.Sprintf("%s:%d", containerName, port)
	}

	image := strings.TrimSpace(container.Config.Image)
	if image != "" {
		return fmt.Sprintf("%s:%d", image, port)
	}

	return fmt.Sprintf("%s:%d", serviceType, port)
}

func dockerLabels(container dockerInspectContainer) map[string]string {
	if container.Config.Labels == nil {
		return map[string]string{}
	}
	return container.Config.Labels
}

func suggestLocalPort(serviceType string, publishedPort int) int {
	switch serviceType {
	case "postgres":
		return 15432
	case "mysql":
		return 13306
	case "mongodb":
		return 17017
	case "redis":
		return 16379
	case "s3":
		return 19000
	case "http":
		if publishedPort > 0 && publishedPort < 55000 {
			return publishedPort + 10000
		}
		return 18080
	default:
		if publishedPort > 0 && publishedPort < 55000 {
			return publishedPort + 10000
		}
		return 19090
	}
}

func findAvailableLocalPort(preferred int, used map[int]bool) int {
	port := preferred

	if port < 1 {
		port = 19090
	}

	for port <= 65535 {
		if used[port] {
			port++
			continue
		}

		listener, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port))
		if err == nil {
			_ = listener.Close()
			used[port] = true
			return port
		}

		port++
	}

	return preferred
}
