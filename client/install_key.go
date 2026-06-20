package client

import (
	"fmt"
	"io"
	"os"
	"strings"
	"time"

	"golang.org/x/crypto/ssh"
)

func InstallPublicKey(host string, port int, username string, password string, publicKeyPath string) error {
	publicKeyBytes, err := os.ReadFile(publicKeyPath)
	if err != nil {
		return err
	}

	config := &ssh.ClientConfig{
		User: username,
		Auth: []ssh.AuthMethod{
			ssh.Password(password),
		},
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
		Timeout:         8 * time.Second,
	}

	address := fmt.Sprintf("%s:%d", host, port)

	sshClient, err := ssh.Dial("tcp", address, config)
	if err != nil {
		return err
	}
	defer sshClient.Close()

	session, err := sshClient.NewSession()
	if err != nil {
		return err
	}
	defer session.Close()

	stdin, err := session.StdinPipe()
	if err != nil {
		return err
	}

	command := `
  mkdir -p ~/.ssh &&
  chmod 700 ~/.ssh &&
  touch ~/.ssh/authorized_keys &&
  chmod 600 ~/.ssh/authorized_keys &&
  read key &&
  grep -qxF "$key" ~/.ssh/authorized_keys || echo "$key" >> ~/.ssh/authorized_keys
  `

	go func() {
		defer stdin.Close()
		_, _ = io.WriteString(stdin, strings.TrimSpace(string(publicKeyBytes))+"\n")
	}()

	return session.Run(command)
}
