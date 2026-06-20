package client

import (
	"net"
	"os"
	"path/filepath"
	"strings"

	"golang.org/x/crypto/ssh"
	"golang.org/x/crypto/ssh/agent"
)

type AgentKey struct {
	Comment     string
	Fingerprint string
}

type DiscoveredSSHKey struct {
	Name           string
	PrivateKeyPath string
	PublicKeyPath  string
	Fingerprint    string
}

func agentClient() (agent.Agent, net.Conn, error) {
	conn, err := connectAgent()
	if err != nil {
		return nil, nil, err
	}

	return agent.NewClient(conn), conn, nil
}

func ListAgentKeys() ([]AgentKey, error) {
	agentClient, conn, err := agentClient()
	if err != nil {
		return nil, err
	}
	defer conn.Close()

	signers, err := agentClient.Signers()
	if err != nil {
		return nil, err
	}

	keys := make([]AgentKey, 0, len(signers))
	for _, signer := range signers {
		keys = append(keys, AgentKey{
			Comment:     signer.PublicKey().Type(),
			Fingerprint: ssh.FingerprintSHA256(signer.PublicKey()),
		})
	}

	return keys, nil
}

func AddPrivateKeyToAgent(privateKeyPath string, passphrase string, comment string) error {
	keyBytes, err := os.ReadFile(privateKeyPath)
	if err != nil {
		return err
	}

	privateKey, err := ssh.ParseRawPrivateKeyWithPassphrase(keyBytes, []byte(passphrase))
	if err != nil {
		if passphrase != "" {
			return err
		}

		privateKey, err = ssh.ParseRawPrivateKey(keyBytes)
		if err != nil {
			return err
		}
	}

	agentClient, conn, err := agentClient()
	if err != nil {
		return err
	}
	defer conn.Close()

	return agentClient.Add(agent.AddedKey{
		PrivateKey: privateKey,
		Comment:    comment,
	})
}

func PublicKeyFingerprint(privateKeyPath string, passphrase string) (string, error) {
	keyBytes, err := os.ReadFile(privateKeyPath)
	if err != nil {
		return "", err
	}

	privateKey, err := ssh.ParseRawPrivateKeyWithPassphrase(keyBytes, []byte(passphrase))
	if err != nil {
		if passphrase != "" {
			return "", err
		}

		privateKey, err = ssh.ParseRawPrivateKey(keyBytes)
		if err != nil {
			return "", err
		}
	}

	signer, err := ssh.NewSignerFromKey(privateKey)
	if err != nil {
		return "", err
	}

	return ssh.FingerprintSHA256(signer.PublicKey()), nil
}

func AuthorizedKeyFingerprint(publicKeyPath string) (string, error) {
	keyBytes, err := os.ReadFile(publicKeyPath)
	if err != nil {
		return "", err
	}

	publicKey, _, _, _, err := ssh.ParseAuthorizedKey(keyBytes)
	if err != nil {
		return "", err
	}

	return ssh.FingerprintSHA256(publicKey), nil
}

func DiscoverSSHKeys() ([]DiscoveredSSHKey, error) {
	homeDir, err := os.UserHomeDir()
	if err != nil {
		return nil, err
	}

	sshDir := filepath.Join(homeDir, ".ssh")
	entries, err := os.ReadDir(sshDir)
	if err != nil {
		if os.IsNotExist(err) {
			return []DiscoveredSSHKey{}, nil
		}
		return nil, err
	}

	keys := make([]DiscoveredSSHKey, 0)
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		name := entry.Name()
		if strings.HasSuffix(name, ".pub") || strings.HasSuffix(name, "_known_hosts") || name == "known_hosts" || name == "config" || strings.HasPrefix(name, ".") {
			continue
		}

		privatePath := filepath.Join(sshDir, name)
		keyBytes, err := os.ReadFile(privatePath)
		if err != nil {
			continue
		}

		publicPath := privatePath + ".pub"
		if _, err := os.Stat(publicPath); err != nil {
			publicPath = ""
		}

		fingerprint := ""
		privateKey, err := ssh.ParseRawPrivateKey(keyBytes)
		if err == nil {
			signer, err := ssh.NewSignerFromKey(privateKey)
			if err == nil {
				fingerprint = ssh.FingerprintSHA256(signer.PublicKey())
			}
		}

		if fingerprint == "" && publicPath != "" {
			publicKeyBytes, err := os.ReadFile(publicPath)
			if err == nil {
				publicKey, _, _, _, err := ssh.ParseAuthorizedKey(publicKeyBytes)
				if err == nil {
					fingerprint = ssh.FingerprintSHA256(publicKey)
				}
			}
		}

		if fingerprint == "" && publicPath == "" {
			continue
		}

		keys = append(keys, DiscoveredSSHKey{
			Name:           name,
			PrivateKeyPath: privatePath,
			PublicKeyPath:  publicPath,
			Fingerprint:    fingerprint,
		})
	}

	return keys, nil
}
