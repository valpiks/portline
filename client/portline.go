package client

import (
	"database/sql"
	"fmt"
	"net"
	"os"
	"portline/database"
	"time"

	"golang.org/x/crypto/ssh"
	"golang.org/x/crypto/ssh/agent"
)

func TestConnection(host string, port int, username string) error {
	client, err := ConnectWithAgent(host, port, username)
	if err != nil {
		return err
	}

	return client.Close()
}

func TestServerConnection(db *sql.DB, serverID int64) error {
	client, err := ConnectForServer(db, serverID)
	if err != nil {
		return err
	}

	return client.Close()
}

func ConnectForServer(db *sql.DB, serverID int64) (*ssh.Client, error) {
	server, err := database.GetServer(db, serverID)
	if err != nil {
		return nil, err
	}

	authMethods, cleanupAuth, authErr := authMethodsForServer(db, serverID)
	if authErr != nil {
		return nil, authErr
	}
	defer cleanupAuth()

	config := &ssh.ClientConfig{
		User:            server.Username,
		Auth:            authMethods,
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
		Timeout:         8 * time.Second,
	}

	address := fmt.Sprintf("%s:%d", server.Host, server.Port)
	sshClient, err := ssh.Dial("tcp", address, config)
	if err != nil {
		return nil, fmt.Errorf("ssh dial %s: %w", address, err)
	}

	return sshClient, nil
}

func ConnectWithAgent(host string, port int, username string) (*ssh.Client, error) {
	signers, agentConn, err := agentSigners()
	if err != nil {
		return nil, err
	}
	defer agentConn.Close()

	if len(signers) == 0 {
		return nil, fmt.Errorf("ssh-agent has no keys")
	}

	config := &ssh.ClientConfig{
		User: username,
		Auth: []ssh.AuthMethod{
			ssh.PublicKeys(signers...),
		},
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
		Timeout:         8 * time.Second,
	}

	address := fmt.Sprintf("%s:%d", host, port)

	sshClient, err := ssh.Dial("tcp", address, config)
	if err != nil {
		return nil, fmt.Errorf("ssh dial %s: %w", address, err)
	}

	return sshClient, nil
}

func authMethodsForServer(db *sql.DB, serverID int64) ([]ssh.AuthMethod, func(), error) {
	authMethods := make([]ssh.AuthMethod, 0, 2)
	var agentConn net.Conn

	agentSignerList, conn, agentErr := agentSigners()
	if agentErr == nil && len(agentSignerList) > 0 {
		agentConn = conn
		authMethods = append(authMethods, ssh.PublicKeys(agentSignerList...))
	} else if conn != nil {
		conn.Close()
	}

	fileSignerList, fileErr := serverKeySigners(db, serverID)
	if fileErr == nil && len(fileSignerList) > 0 {
		authMethods = append(authMethods, ssh.PublicKeys(fileSignerList...))
	}

	cleanup := func() {
		if agentConn != nil {
			agentConn.Close()
		}
	}

	if len(authMethods) > 0 {
		return authMethods, cleanup, nil
	}
	if fileErr != nil {
		cleanup()
		return nil, func() {}, fileErr
	}
	if agentErr != nil {
		cleanup()
		return nil, func() {}, agentErr
	}

	return nil, func() {}, fmt.Errorf("no SSH auth methods available")
}

func agentSigners() ([]ssh.Signer, net.Conn, error) {
	conn, err := connectAgent()
	if err != nil {
		return nil, nil, err
	}

	agentClient := agent.NewClient(conn)
	signers, err := agentClient.Signers()
	if err != nil {
		conn.Close()
		return nil, nil, fmt.Errorf("read ssh-agent keys: %w", err)
	}

	return signers, conn, nil
}

func serverKeySigners(db *sql.DB, serverID int64) ([]ssh.Signer, error) {
	keys, err := database.ListServerSSHKeys(db, serverID)
	if err != nil {
		return nil, err
	}

	signers := make([]ssh.Signer, 0, len(keys))
	var lastErr error
	for _, key := range keys {
		keyBytes, err := os.ReadFile(key.PrivateKeyPath)
		if err != nil {
			lastErr = err
			continue
		}

		signer, err := ssh.ParsePrivateKey(keyBytes)
		if err != nil {
			lastErr = err
			continue
		}

		signers = append(signers, signer)
	}

	if len(signers) == 0 && lastErr != nil {
		return nil, fmt.Errorf("read attached SSH keys: %w", lastErr)
	}

	return signers, nil
}
