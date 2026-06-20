package client

import "net"

func connectAgent() (net.Conn, error) {
	return connectPlatformAgent()
}
