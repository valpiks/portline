package database

import (
	"database/sql"
	"encoding/json"
	"errors"
	"os"
	"strconv"
	"strings"
	"time"
)

type ConfigFile struct {
	Version    int                    `json:"version"`
	Name       string                 `json:"name"`
	ExportedAt string                 `json:"exportedAt"`
	Servers    []ExportedServerConfig `json:"servers"`
}

type ExportedServerConfig struct {
	ImportID string                  `json:"importId"`
	Name     string                  `json:"name"`
	Host     string                  `json:"host"`
	Port     int                     `json:"port"`
	Username string                  `json:"username"`
	Services []ExportedServiceConfig `json:"services"`
}

type ExportedServiceConfig struct {
	ImportID   string `json:"importId"`
	Name       string `json:"name"`
	Type       string `json:"type"`
	LocalPort  int    `json:"localPort"`
	RemoteHost string `json:"remoteHost"`
	RemotePort int    `json:"remotePort"`
}

type ImportPreview struct {
	FileName     string                `json:"fileName"`
	ServerCount  int                   `json:"serverCount"`
	ServiceCount int                   `json:"serviceCount"`
	Servers      []ImportPreviewServer `json:"servers"`
}

type ImportPreviewServer struct {
	ImportID string                 `json:"importId"`
	Name     string                 `json:"name"`
	Host     string                 `json:"host"`
	Port     int                    `json:"port"`
	Username string                 `json:"username"`
	Exists   bool                   `json:"exists"`
	Services []ImportPreviewService `json:"services"`
}

type ImportPreviewService struct {
	ImportID   string `json:"importId"`
	Name       string `json:"name"`
	Type       string `json:"type"`
	LocalPort  int    `json:"localPort"`
	RemoteHost string `json:"remoteHost"`
	RemotePort int    `json:"remotePort"`
}

type ImportConfigInput struct {
	Path               string              `json:"path"`
	Mode               string              `json:"mode"`
	SelectedServerIDs  []string            `json:"selectedServerIds"`
	SelectedServiceIDs map[string][]string `json:"selectedServiceIds"`
}

type ExportConfigInput struct {
	Path              string  `json:"path"`
	SelectedServerIDs []int64 `json:"selectedServerIds"`
}

func ExportConfig(db *sql.DB, input ExportConfigInput) error {
	if input.Path == "" {
		return errors.New("export path is required")
	}

	servers, err := ListServers(db)
	if err != nil {
		return err
	}

	selectedServers := make(map[int64]bool)
	for _, id := range input.SelectedServerIDs {
		selectedServers[id] = true
	}

	exportAll := len(selectedServers) == 0
	config := ConfigFile{
		Version:    1,
		Name:       "Portline Export",
		ExportedAt: time.Now().UTC().Format(time.RFC3339),
		Servers:    make([]ExportedServerConfig, 0, len(servers)),
	}

	for _, server := range servers {
		if !exportAll && !selectedServers[server.ID] {
			continue
		}

		services, err := ListServices(db, server.ID)
		if err != nil {
			return err
		}

		exportedServer := ExportedServerConfig{
			ImportID: buildServerImportID(server),
			Name:     server.Name,
			Host:     server.Host,
			Port:     server.Port,
			Username: server.Username,
			Services: make([]ExportedServiceConfig, 0, len(services)),
		}

		for _, service := range services {
			exportedServer.Services = append(exportedServer.Services, ExportedServiceConfig{
				ImportID:   buildServiceImportID(service),
				Name:       service.Name,
				Type:       service.Type,
				LocalPort:  service.LocalPort,
				RemoteHost: service.RemoteHost,
				RemotePort: service.RemotePort,
			})
		}

		config.Servers = append(config.Servers, exportedServer)
	}

	data, err := json.MarshalIndent(config, "", "  ")
	if err != nil {
		return err
	}

	return os.WriteFile(input.Path, data, 0644)
}

func buildServerImportID(server Server) string {
	return strings.Join([]string{
		slugValue(server.Name),
		slugValue(server.Username),
		slugValue(server.Host),
		strconv.Itoa(server.Port),
	}, "-")
}

func buildServiceImportID(service Service) string {
	return strings.Join([]string{
		slugValue(service.Name),
		slugValue(service.Type),
		strconv.Itoa(service.LocalPort),
		strconv.Itoa(service.RemotePort),
	}, "-")
}

func slugValue(value string) string {
	value = strings.TrimSpace(strings.ToLower(value))
	var builder strings.Builder
	lastWasSeparator := false

	for _, char := range value {
		isAllowed := char >= 'a' && char <= 'z' || char >= '0' && char <= '9'
		if isAllowed {
			builder.WriteRune(char)
			lastWasSeparator = false
			continue
		}

		if !lastWasSeparator {
			builder.WriteRune('-')
			lastWasSeparator = true
		}
	}

	result := strings.Trim(builder.String(), "-")
	if result == "" {
		return "item"
	}

	return result
}

func PreviewImportConfig(db *sql.DB, path string) (ImportPreview, error) {
	config, err := ReadConfigFile(path)
	if err != nil {
		return ImportPreview{}, err
	}

	if err := ValidateConfigFile(config); err != nil {
		return ImportPreview{}, err
	}

	preview := ImportPreview{
		FileName:    path,
		ServerCount: len(config.Servers),
		Servers:     make([]ImportPreviewServer, 0, len(config.Servers)),
	}

	for _, server := range config.Servers {
		exists, err := ServerExists(db, server.Host, server.Port, server.Username)
		if err != nil {
			return ImportPreview{}, err
		}

		previewServer := ImportPreviewServer{
			ImportID: server.ImportID,
			Name:     server.Name,
			Host:     server.Host,
			Port:     server.Port,
			Username: server.Username,
			Exists:   exists,
			Services: make([]ImportPreviewService, 0, len(server.Services)),
		}

		for _, service := range server.Services {
			preview.ServiceCount++

			previewServer.Services = append(previewServer.Services, ImportPreviewService{
				ImportID:   service.ImportID,
				Name:       service.Name,
				Type:       service.Type,
				LocalPort:  service.LocalPort,
				RemoteHost: service.RemoteHost,
				RemotePort: service.RemotePort,
			})
		}

		preview.Servers = append(preview.Servers, previewServer)
	}

	return preview, nil
}

func ReadConfigFile(path string) (ConfigFile, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return ConfigFile{}, err
	}

	var config ConfigFile
	if err := json.Unmarshal(data, &config); err != nil {
		return ConfigFile{}, err
	}

	return config, nil
}

func ValidateConfigFile(config ConfigFile) error {
	if config.Version != 1 {
		return errors.New("unsupported config version")
	}

	for _, server := range config.Servers {
		if server.ImportID == "" {
			return errors.New("server importId is required")
		}
		if server.Name == "" {
			return errors.New("server name is required")
		}
		if server.Host == "" {
			return errors.New("server host is required")
		}
		if server.Port < 1 || server.Port > 65535 {
			return errors.New("server port is invalid")
		}
		if server.Username == "" {
			return errors.New("server username is required")
		}

		for _, service := range server.Services {
			if service.ImportID == "" {
				return errors.New("service importId is required")
			}
			if service.Name == "" {
				return errors.New("service name is required")
			}
			if service.Type == "" {
				return errors.New("service type is required")
			}
			if service.LocalPort < 1 || service.LocalPort > 65535 {
				return errors.New("service local port is invalid")
			}
			if service.RemoteHost == "" {
				return errors.New("service remote host is required")
			}
			if service.RemotePort < 1 || service.RemotePort > 65535 {
				return errors.New("service remote port is invalid")
			}
		}
	}

	return nil
}

func ImportSelectedConfig(db *sql.DB, input ImportConfigInput) error {
	config, err := ReadConfigFile(input.Path)
	if err != nil {
		return err
	}

	if err := ValidateConfigFile(config); err != nil {
		return err
	}

	selectedServers := make(map[string]bool)
	for _, id := range input.SelectedServerIDs {
		selectedServers[id] = true
	}

	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	for _, server := range config.Servers {
		if !selectedServers[server.ImportID] {
			continue
		}

		var serverID int64

		if input.Mode == "merge" {
			existing, err := FindServerByAddressTx(tx, server.Host, server.Port, server.Username)
			if err == nil {
				serverID = existing.ID
			}
		}

		if serverID == 0 {
			serverID, err = CreateServerAndReturnIDTx(tx, CreateServerInput{
				Name:     server.Name,
				Host:     server.Host,
				Port:     server.Port,
				Username: server.Username,
			})
			if err != nil {
				return err
			}
		}

		selectedServices := make(map[string]bool)
		for _, serviceID := range input.SelectedServiceIDs[server.ImportID] {
			selectedServices[serviceID] = true
		}

		for _, service := range server.Services {
			if !selectedServices[service.ImportID] {
				continue
			}

			_, err := CreateServiceAndReturnIDTx(tx, CreateServiceInput{
				ServerID:   serverID,
				Name:       service.Name,
				Type:       service.Type,
				LocalPort:  service.LocalPort,
				RemoteHost: service.RemoteHost,
				RemotePort: service.RemotePort,
			})
			if err != nil {
				return err
			}
		}
	}

	return tx.Commit()
}
