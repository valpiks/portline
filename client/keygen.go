package client

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
)

type GeneratedSSHKey struct {
	PrivateKeyPath string
	PublicKeyPath  string
	Fingerprint    string
}

var sshKeyFileNamePattern = regexp.MustCompile(`^[a-zA-Z0-9._-]+$`)

func GenerateED25519Key(fileName string, comment string, passphrase string) (GeneratedSSHKey, error) {
	fileName = strings.TrimSpace(fileName)
	comment = strings.TrimSpace(comment)

	if fileName == "" {
		return GeneratedSSHKey{}, fmt.Errorf("file name is required")
	}

	if !sshKeyFileNamePattern.MatchString(fileName) {
		return GeneratedSSHKey{}, fmt.Errorf("file name may contain only letters, numbers, dot, underscore and dash")
	}

	homeDir, err := os.UserHomeDir()
	if err != nil {
		return GeneratedSSHKey{}, err
	}

	sshDir := filepath.Join(homeDir, ".ssh")
	if err := os.MkdirAll(sshDir, 0700); err != nil {
		return GeneratedSSHKey{}, err
	}

	privateKeyPath := filepath.Join(sshDir, fileName)
	publicKeyPath := privateKeyPath + ".pub"

	if _, err := os.Stat(privateKeyPath); err == nil {
		return GeneratedSSHKey{}, fmt.Errorf("private key already exists: %s", privateKeyPath)
	}

	if _, err := os.Stat(publicKeyPath); err == nil {
		return GeneratedSSHKey{}, fmt.Errorf("public key already exists: %s", publicKeyPath)
	}

	if _, err := exec.LookPath("ssh-keygen"); err != nil {
		return GeneratedSSHKey{}, fmt.Errorf("ssh-keygen not found: %w", err)
	}

	args := []string{
		"-t", "ed25519",
		"-f", privateKeyPath,
		"-N", passphrase,
	}

	if comment != "" {
		args = append(args, "-C", comment)
	}

	cmd := exec.Command("ssh-keygen", args...)
	output, err := cmd.CombinedOutput()
	if err != nil {
		_ = os.Remove(privateKeyPath)
		_ = os.Remove(publicKeyPath)
		return GeneratedSSHKey{}, fmt.Errorf("generate ssh key: %w: %s", err, strings.TrimSpace(string(output)))
	}

	if err := os.Chmod(sshDir, 0700); err != nil {
		return GeneratedSSHKey{}, err
	}

	if err := os.Chmod(privateKeyPath, 0600); err != nil {
		return GeneratedSSHKey{}, err
	}

	if err := os.Chmod(publicKeyPath, 0644); err != nil {
		return GeneratedSSHKey{}, err
	}

	fingerprint, err := AuthorizedKeyFingerprint(publicKeyPath)
	if err != nil {
		return GeneratedSSHKey{}, err
	}

	return GeneratedSSHKey{
		PrivateKeyPath: privateKeyPath,
		PublicKeyPath:  publicKeyPath,
		Fingerprint:    fingerprint,
	}, nil
}
