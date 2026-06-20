//go:build windows

package client

import (
	"fmt"
	"net"
	"os/exec"
	"strings"
	"syscall"
	"time"

	"github.com/Microsoft/go-winio"
)

const windowsOpenSSHAgentPipe = `\\.\pipe\openssh-ssh-agent`

func connectPlatformAgent() (net.Conn, error) {
	if conn, err := dialWindowsOpenSSHAgent(); err == nil {
		return conn, nil
	}

	if err := startWindowsOpenSSHAgentService(); err != nil {
		return nil, err
	}

	conn, err := dialWindowsOpenSSHAgent()
	if err != nil {
		return nil, fmt.Errorf("connect to Windows OpenSSH Authentication Agent: %w", err)
	}

	return conn, nil
}

func dialWindowsOpenSSHAgent() (net.Conn, error) {
	return winio.DialPipe(windowsOpenSSHAgentPipe, ptrDuration(3*time.Second))
}

func startWindowsOpenSSHAgentService() error {
	if _, err := exec.LookPath("powershell.exe"); err != nil {
		return fmt.Errorf("PowerShell is required to start Windows OpenSSH Authentication Agent")
	}

	script := strings.Join([]string{
		"$ErrorActionPreference = 'Stop'",
		"$service = Get-Service -Name ssh-agent -ErrorAction Stop",
		"if ($service.StartType -eq 'Disabled') { Set-Service -Name ssh-agent -StartupType Manual }",
		"if ($service.Status -ne 'Running') { Start-Service -Name ssh-agent }",
	}, "; ")

	cmd := exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	if output, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("start Windows OpenSSH Authentication Agent service: %w: %s", err, strings.TrimSpace(string(output)))
	}

	return nil
}

func ptrDuration(value time.Duration) *time.Duration {
	return &value
}
