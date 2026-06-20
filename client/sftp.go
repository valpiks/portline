package client

import (
	"database/sql"

	"github.com/pkg/sftp"
	"golang.org/x/crypto/ssh"
)

func NewSFTPClientForServer(db *sql.DB, serverID int64) (*ssh.Client, *sftp.Client, error) {
	sshClient, err := ConnectForServer(db, serverID)
	if err != nil {
		return nil, nil, err
	}

	sftpClient, err := sftp.NewClient(sshClient)
	if err != nil {
		_ = sshClient.Close()
		return nil, nil, err
	}

	return sshClient, sftpClient, nil
}
