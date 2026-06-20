package main

import (
	"context"
	"fmt"
	"io"
	"os"
	"portline/client"
	"portline/database"
	"sync"
	"time"

	wailsruntime "github.com/wailsapp/wails/v2/pkg/runtime"
	"golang.org/x/crypto/ssh"
)

type TerminalSession struct {
	ID        string
	server    *database.Server
	sshClient *ssh.Client
	session   *ssh.Session
	stdin     io.WriteCloser
	stdout    io.Reader
	cancel    context.CancelFunc
	ctx       context.Context
	done      chan struct{}
	mu        sync.Mutex
}

func (a *App) CreateTerminalSession(serverID int64) (map[string]interface{}, error) {
	server, err := database.GetServer(a.db, serverID)
	if err != nil {
		return nil, err
	}

	sshClient, err := client.ConnectForServer(a.db, server.ID)
	if err != nil {
		return nil, fmt.Errorf("SSH connection failed: %w", err)
	}

	session, err := sshClient.NewSession()
	if err != nil {
		sshClient.Close()
		return nil, fmt.Errorf("failed to create session: %w", err)
	}

	term := os.Getenv("TERM")
	if term == "" {
		term = "xterm-256color"
	}

	modes := ssh.TerminalModes{
		ssh.ECHO:          1, // Включите ECHO для интерактивного терминала
		ssh.TTY_OP_ISPEED: 14400,
		ssh.TTY_OP_OSPEED: 14400,
	}

	if err := session.RequestPty(term, 80, 24, modes); err != nil {
		session.Close()
		sshClient.Close()
		return nil, fmt.Errorf("failed to request pty: %w", err)
	}

	stdin, err := session.StdinPipe()
	if err != nil {
		session.Close()
		sshClient.Close()
		return nil, fmt.Errorf("failed to get stdin: %w", err)
	}

	stdout, err := session.StdoutPipe()
	if err != nil {
		session.Close()
		sshClient.Close()
		return nil, fmt.Errorf("failed to get stdout: %w", err)
	}

	session.Stderr = session.Stdout

	if err := session.Shell(); err != nil {
		session.Close()
		sshClient.Close()
		return nil, fmt.Errorf("failed to start shell: %w", err)
	}

	sessionID := fmt.Sprintf("term-%d-%d", serverID, time.Now().UnixNano())

	ctx, cancel := context.WithCancel(a.ctx)

	ts := &TerminalSession{
		ID:        sessionID,
		server:    &server,
		sshClient: sshClient,
		session:   session,
		stdin:     stdin,
		stdout:    stdout,
		cancel:    cancel,
		ctx:       ctx,
		done:      make(chan struct{}),
	}

	// Сохраняем сессию
	a.terminalsMu.Lock()
	a.terminals[sessionID] = ts
	a.terminalsMu.Unlock()

	// Запускаем чтение вывода
	go a.readTerminalOutput(ts)

	// Отправляем событие о создании сессии
	wailsruntime.EventsEmit(a.ctx, "terminal-created", map[string]interface{}{
		"sessionId": sessionID,
		"serverId":  serverID,
		"host":      server.Host,
		"username":  server.Username,
	})

	return map[string]interface{}{
		"sessionId": sessionID,
		"serverId":  serverID,
	}, nil
}

func (a *App) readTerminalOutput(ts *TerminalSession) {
	defer close(ts.done)
	defer func() {
		// Отправляем событие о закрытии
		wailsruntime.EventsEmit(a.ctx, "terminal-closed-"+ts.ID, map[string]interface{}{
			"sessionId": ts.ID,
		})
	}()

	buf := make([]byte, 4096) // Увеличьте буфер для лучшей производительности
	for {
		select {
		case <-ts.ctx.Done():
			return
		default:
			n, err := ts.stdout.Read(buf)
			if err != nil {
				if err != io.EOF {
					wailsruntime.EventsEmit(a.ctx, "terminal-error-"+ts.ID, map[string]interface{}{
						"sessionId": ts.ID,
						"error":     err.Error(),
					})
				}
				return
			}

			if n > 0 {
				// Отправляем бинарные данные, а не строку
				// Это важно для правильной работы xterm.js
				data := make([]byte, n)
				copy(data, buf[:n])
				wailsruntime.EventsEmit(a.ctx, "terminal-output-"+ts.ID, data)
			}
		}
	}
}

// Отправка данных в терминал
func (a *App) SendTerminalData(sessionID string, data string) error {
	a.terminalsMu.Lock()
	ts, ok := a.terminals[sessionID]
	a.terminalsMu.Unlock()

	if !ok {
		return fmt.Errorf("terminal session not found: %s", sessionID)
	}

	ts.mu.Lock()
	defer ts.mu.Unlock()

	if ts.stdin == nil {
		return fmt.Errorf("terminal stdin is not available")
	}

	_, err := io.WriteString(ts.stdin, data)
	if err != nil {
		wailsruntime.EventsEmit(a.ctx, "terminal-error-"+sessionID, map[string]interface{}{
			"sessionId": sessionID,
			"error":     err.Error(),
		})
	}
	return err
}

// Изменение размера терминала
func (a *App) ResizeTerminal(sessionID string, cols int, rows int) error {
	a.terminalsMu.Lock()
	ts, ok := a.terminals[sessionID]
	a.terminalsMu.Unlock()

	if !ok {
		return fmt.Errorf("terminal session not found: %s", sessionID)
	}

	ts.mu.Lock()
	defer ts.mu.Unlock()

	if ts.session == nil {
		return fmt.Errorf("terminal session is not active")
	}

	err := ts.session.WindowChange(rows, cols)
	if err != nil {
		wailsruntime.EventsEmit(a.ctx, "terminal-error-"+sessionID, map[string]interface{}{
			"sessionId": sessionID,
			"error":     err.Error(),
		})
	}
	return err
}

// Закрытие терминальной сессии
func (a *App) CloseTerminalSession(sessionID string) error {
	a.terminalsMu.Lock()
	ts, ok := a.terminals[sessionID]
	if ok {
		delete(a.terminals, sessionID)
	}
	a.terminalsMu.Unlock()

	if !ok {
		return fmt.Errorf("terminal session not found: %s", sessionID)
	}

	// Отменяем контекст для остановки горутины чтения
	if ts.cancel != nil {
		ts.cancel()
	}

	ts.mu.Lock()
	defer ts.mu.Unlock()

	// Закрываем SSH сессию
	if ts.session != nil {
		ts.session.Close()
	}

	// Закрываем SSH клиент
	if ts.sshClient != nil {
		ts.sshClient.Close()
	}

	// Ждем завершения горутины чтения
	<-ts.done

	wailsruntime.EventsEmit(a.ctx, "terminal-closed-"+sessionID, map[string]interface{}{
		"sessionId": sessionID,
		"reason":    "user_requested",
	})

	return nil
}

func (a *App) closeAllTerminalSessions() {
	a.terminalsMu.Lock()
	sessionIDs := make([]string, 0, len(a.terminals))
	for sessionID := range a.terminals {
		sessionIDs = append(sessionIDs, sessionID)
	}
	a.terminalsMu.Unlock()

	for _, sessionID := range sessionIDs {
		_ = a.CloseTerminalSession(sessionID)
	}
}

// Получение списка активных терминалов
func (a *App) ListActiveTerminals() []map[string]interface{} {
	a.terminalsMu.Lock()
	defer a.terminalsMu.Unlock()

	result := make([]map[string]interface{}, 0, len(a.terminals))
	for _, ts := range a.terminals {
		result = append(result, map[string]interface{}{
			"sessionId": ts.ID,
			"host":      ts.server.Host,
			"username":  ts.server.Username,
		})
	}
	return result
}
