//go:build !windows

package client

import "testing"

func TestParseUnixAgentSocket(t *testing.T) {
	output := "SSH_AUTH_SOCK=/tmp/ssh-abc123/agent.42; export SSH_AUTH_SOCK;\nSSH_AGENT_PID=42; export SSH_AGENT_PID;\n"

	got := parseUnixAgentSocket(output)
	if got != "/tmp/ssh-abc123/agent.42" {
		t.Fatalf("parseUnixAgentSocket() = %q", got)
	}
}

func TestParseUnixAgentSocketMissing(t *testing.T) {
	if got := parseUnixAgentSocket("echo Agent pid 42\n"); got != "" {
		t.Fatalf("parseUnixAgentSocket() = %q, want empty", got)
	}
}
