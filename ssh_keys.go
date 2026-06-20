package main

import (
	"errors"
	"os"
	"portline/client"
	"portline/database"
	"strings"
)

func (a *App) CreateSSHKey(input database.CreateSSHKeyInput) error {
	if input.Name == "" {
		return errors.New("key name is required")
	}
	if input.PrivateKeyPath == "" {
		return errors.New("private key path is required")
	}

	if _, err := os.Stat(input.PrivateKeyPath); err != nil {
		return err
	}

	if input.PublicKeyPath != "" {
		if _, err := os.Stat(input.PublicKeyPath); err != nil {
			return err
		}
	}

	fingerprint := ""
	if input.PublicKeyPath != "" {
		if value, err := client.AuthorizedKeyFingerprint(input.PublicKeyPath); err == nil {
			fingerprint = value
		}
	}
	if fingerprint == "" {
		if value, err := client.PublicKeyFingerprint(input.PrivateKeyPath, ""); err == nil {
			fingerprint = value
		}
	}

	return database.CreateSSHKey(a.db, input, fingerprint)
}

func (a *App) GenerateSSHKey(input database.GenerateSSHKeyInput) (database.GenerateSSHKeyResult, error) {
	if strings.TrimSpace(input.Name) == "" {
		return database.GenerateSSHKeyResult{}, errors.New("key name is required")
	}
	if strings.TrimSpace(input.FileName) == "" {
		return database.GenerateSSHKeyResult{}, errors.New("file name is required")
	}

	generated, err := client.GenerateED25519Key(input.FileName, input.Name, input.Passphrase)
	if err != nil {
		return database.GenerateSSHKeyResult{}, err
	}

	key, err := database.CreateSSHKeyAndReturn(a.db, database.CreateSSHKeyInput{
		Name:           input.Name,
		PrivateKeyPath: generated.PrivateKeyPath,
		PublicKeyPath:  generated.PublicKeyPath,
	}, generated.Fingerprint)
	if err != nil {
		return database.GenerateSSHKeyResult{}, err
	}

	return database.GenerateSSHKeyResult{
		Key: key,
	}, nil
}

func (a *App) ListSSHKeys() ([]database.SSHKey, error) {
	return database.ListSSHKeys(a.db)
}

func (a *App) DiscoverSSHKeys() ([]database.DiscoveredSSHKey, error) {
	keys, err := client.DiscoverSSHKeys()
	if err != nil {
		return nil, err
	}

	result := make([]database.DiscoveredSSHKey, 0, len(keys))
	for _, key := range keys {
		result = append(result, database.DiscoveredSSHKey{
			Name:           key.Name,
			PrivateKeyPath: key.PrivateKeyPath,
			PublicKeyPath:  key.PublicKeyPath,
			Fingerprint:    key.Fingerprint,
		})
	}

	return result, nil
}

func (a *App) DeleteSSHKey(id int64) error {
	return database.DeleteSSHKey(a.db, id)
}

func (a *App) AttachSSHKeyToServer(serverID int64, keyID int64) error {
	if serverID == 0 {
		return errors.New("server is required")
	}
	if keyID == 0 {
		return errors.New("key is required")
	}

	return database.AttachSSHKeyToServer(a.db, serverID, keyID)
}

func (a *App) DetachSSHKeyFromServer(serverID int64, keyID int64) error {
	return database.DetachSSHKeyFromServer(a.db, serverID, keyID)
}

func (a *App) ListServerSSHKeys(serverID int64) ([]database.SSHKey, error) {
	return database.ListServerSSHKeys(a.db, serverID)
}

func (a *App) ListAgentKeys() ([]database.AgentKey, error) {
	keys, err := client.ListAgentKeys()
	if err != nil {
		return nil, err
	}

	result := make([]database.AgentKey, 0, len(keys))
	for _, key := range keys {
		result = append(result, database.AgentKey{
			Comment:     key.Comment,
			Fingerprint: key.Fingerprint,
		})
	}

	return result, nil
}

func (a *App) AddSSHKeyToAgent(keyID int64, passphrase string) error {
	key, err := database.GetSSHKey(a.db, keyID)
	if err != nil {
		return err
	}

	return client.AddPrivateKeyToAgent(key.PrivateKeyPath, passphrase, key.Name)
}

func (a *App) InstallPublicKeyOnServer(input database.InstallPublicKeyInput) error {
	if input.ServerID == 0 {
		return errors.New("server is required")
	}
	if input.KeyID == 0 {
		return errors.New("key is required")
	}
	if input.Password == "" {
		return errors.New("password is required")
	}

	serverList, err := database.ListServers(a.db)
	if err != nil {
		return err
	}

	var server database.Server
	foundServer := false
	for _, item := range serverList {
		if item.ID == input.ServerID {
			server = item
			foundServer = true
			break
		}
	}

	if !foundServer {
		return errors.New("server not found")
	}

	key, err := database.GetSSHKey(a.db, input.KeyID)
	if err != nil {
		return err
	}

	if key.PublicKeyPath == "" {
		return errors.New("public key path is required for install")
	}

	return client.InstallPublicKey(server.Host, server.Port, server.Username, input.Password, key.PublicKeyPath)
}
