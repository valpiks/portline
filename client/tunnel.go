package client

import (
	"fmt"
	"io"
	"net"

	"golang.org/x/crypto/ssh"
)

type TunnelEvent struct {
	Error error
}

func sendTunnelEvent(events chan<- TunnelEvent, event TunnelEvent) {
	select {
	case events <- event:
	default:
	}
}

func StartTunnel(sshClient *ssh.Client, localPort int, remoteHost string, remotePort int) (net.Listener, <-chan TunnelEvent, error) {
	events := make(chan TunnelEvent, 8)

	listener, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", localPort))
	if err != nil {
		close(events)
		return nil, events, err
	}

	go func() {
		defer close(events)

		for {
			localConn, err := listener.Accept()
			if err != nil {
				sendTunnelEvent(events, TunnelEvent{Error: err})
				return
			}

			go func() {
				defer localConn.Close()

				remoteConn, err := sshClient.Dial("tcp", fmt.Sprintf("%s:%d", remoteHost, remotePort))
				if err != nil {
					sendTunnelEvent(events, TunnelEvent{Error: err})
					return
				}
				defer remoteConn.Close()

				go io.Copy(remoteConn, localConn)
				io.Copy(localConn, remoteConn)
			}()
		}
	}()

	return listener, events, nil
}

func IsLocalPortAvailable(port int) bool {
	listener, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port))
	if err != nil {
		return false
	}

	_ = listener.Close()
	return true
}

func FindNextAvailableLocalPort(startPort int, maxAttempts int) (int, bool) {
	for port := startPort; port < startPort+maxAttempts; port++ {
		if IsLocalPortAvailable(port) {
			return port, true
		}
	}

	return 0, false
}
