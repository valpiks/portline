import { WebLinksAddon } from '@xterm/addon-web-links';
import { FitAddon } from 'xterm-addon-fit';
import { Terminal } from 'xterm';
import 'xterm/css/xterm.css';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CloseTerminalSession,
  CreateTerminalSession,
  ResizeTerminal,
  SendTerminalData,
} from '../../wailsjs/go/main/App';
import { EventsOn } from '../../wailsjs/runtime/runtime';
import './Terminal.css';
import { writeTerminalOutput } from './terminalOutput';
import { defaultKeyboardShortcuts, matchesShortcut } from '../app/keyboardShortcuts';

interface TerminalProps {
  serverId: number;
  width?: number;
  height?: number;
  onClose?: () => void;
  onEscape?: () => void;
  onSessionReady?: (sessionId: string) => void;
  onSessionClosed?: () => void;
  className?: string;
  embedded?: boolean;
  layoutKey?: string;
  fontSize?: number;
  closeShortcut?: string;
}

export const TerminalComponent: React.FC<TerminalProps> = ({
  serverId,
  width,
  height,
  onClose,
  onEscape,
  onSessionReady,
  onSessionClosed,
  className = '',
  embedded = false,
  layoutKey = 'default',
  fontSize,
  closeShortcut = defaultKeyboardShortcuts.closeTerminal,
}) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstanceRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const sessionIdRef = useRef<string>('');
  const onEscapeRef = useRef(onEscape);
  const closeShortcutRef = useRef(closeShortcut);
  const onSessionReadyRef = useRef(onSessionReady);
  const onSessionClosedRef = useRef(onSessionClosed);

  onEscapeRef.current = onEscape;
  closeShortcutRef.current = closeShortcut;
  onSessionReadyRef.current = onSessionReady;
  onSessionClosedRef.current = onSessionClosed;

  const [sessionId, setSessionId] = useState<string>('');
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('Initializing...');
  const [showErrorBanner, setShowErrorBanner] = useState(false);

  const fitTerminal = useCallback(() => {
    const container = terminalRef.current;
    const fitAddon = fitAddonRef.current;
    const term = terminalInstanceRef.current;

    if (!container || !fitAddon || !term) {
      return;
    }

    if (container.clientWidth < 2 || container.clientHeight < 2) {
      return;
    }

    fitAddon.fit();

    if (sessionIdRef.current) {
      ResizeTerminal(sessionIdRef.current, term.cols, term.rows).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!terminalRef.current) return;

    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: 'bar',
      fontSize: fontSize ?? (embedded ? 13 : 14),
      lineHeight: 1.2,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#1e1e1e',
        foreground: '#ececec',
        cursor: '#ffffff',
        cursorAccent: '#1e1e1e',
        selectionBackground: '#264f78',
        black: '#000000',
        red: '#f14c4c',
        green: '#23d18b',
        yellow: '#f5f543',
        blue: '#3b8eea',
        magenta: '#d670d6',
        cyan: '#29b8db',
        white: '#e5e5e5',
        brightBlack: '#666666',
        brightRed: '#f14c4c',
        brightGreen: '#23d18b',
        brightYellow: '#f5f543',
        brightBlue: '#3b8eea',
        brightMagenta: '#d670d6',
        brightCyan: '#29b8db',
        brightWhite: '#ffffff',
      },
      scrollback: 5000,
      convertEol: false,
      macOptionIsMeta: true,
      macOptionClickForcesSelection: false,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);
    term.open(terminalRef.current);

    term.attachCustomKeyEventHandler((event) => {
      if (event.type !== 'keydown') {
        return true;
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        return true;
      }

      if (matchesShortcut(event, closeShortcutRef.current)) {
        event.preventDefault();
        onEscapeRef.current?.();
        return false;
      }

      return true;
    });

    if (width && height) {
      term.resize(width, height);
    } else {
      requestAnimationFrame(() => fitAddon.fit());
    }

    terminalInstanceRef.current = term;
    fitAddonRef.current = fitAddon;

    const handleClick = () => {
      term.focus();
    };
    terminalRef.current.addEventListener('click', handleClick);

    const handleResize = () => {
      requestAnimationFrame(() => fitTerminal());
    };
    const handleClear = () => {
      term.clear();
      term.focus();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('portline-terminal-clear', handleClear);

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(() => fitTerminal());
    });
    resizeObserver.observe(terminalRef.current);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('portline-terminal-clear', handleClear);
      terminalRef.current?.removeEventListener('click', handleClick);
      term.dispose();
      terminalInstanceRef.current = null;
      fitAddonRef.current = null;
    };
  }, [embedded, fitTerminal, fontSize, height, width]);

  useEffect(() => {
    fitTerminal();
  }, [fitTerminal, layoutKey]);

  useEffect(() => {
    if (!terminalInstanceRef.current) return;

    let isMounted = true;
    setStatus('Connecting...');

    const createSession = async () => {
      try {
        const result = await CreateTerminalSession(serverId);

        if (!isMounted) return;

        sessionIdRef.current = result.sessionId;
        setSessionId(result.sessionId);
        setIsConnected(true);
        setError(null);
        setShowErrorBanner(false);
        setStatus('Connected');

        requestAnimationFrame(() => {
          fitTerminal();
          terminalInstanceRef.current?.focus();
        });

        onSessionReadyRef.current?.(result.sessionId);
      } catch (err: unknown) {
        if (!isMounted) return;
        const errorMessage = err instanceof Error ? err.message : 'Failed to create session';
        setError(errorMessage);
        setShowErrorBanner(true);
        setIsConnected(false);
        setStatus('Connection failed');
      }
    };

    createSession();

    return () => {
      isMounted = false;
      if (sessionIdRef.current) {
        CloseTerminalSession(sessionIdRef.current).catch(() => undefined);
        sessionIdRef.current = '';
        setSessionId('');
        setIsConnected(false);
        onSessionClosedRef.current?.();
      }
    };
  }, [fitTerminal, serverId]);

  useEffect(() => {
    if (!sessionId || !terminalInstanceRef.current) return;

    const term = terminalInstanceRef.current;

    const unsubOutput = EventsOn(`terminal-output-${sessionId}`, (data: unknown) => {
      writeTerminalOutput(term, data);
    });

    const unsubError = EventsOn(`terminal-error-${sessionId}`, (errorData: { error?: string }) => {
      if (errorData?.error) {
        setError(errorData.error);
        setShowErrorBanner(true);
        term.writeln(`\r\n\x1b[31mError: ${errorData.error}\x1b[0m`);
      }
    });

    const unsubClose = EventsOn(`terminal-closed-${sessionId}`, () => {
      setIsConnected(false);
      setStatus('Disconnected');
      onSessionClosedRef.current?.();
      term.writeln('\r\n\x1b[33mConnection closed\x1b[0m');
    });

    const unsubCreated = EventsOn('terminal-created', (data: { sessionId?: string }) => {
      if (data.sessionId === sessionId) {
        setStatus('Connected');
        setIsConnected(true);
        requestAnimationFrame(() => fitTerminal());
      }
    });

    const handleData = (data: string) => {
      if (sessionIdRef.current) {
        SendTerminalData(sessionIdRef.current, data).catch(() => undefined);
      }
    };

    const handleResize = ({ cols, rows }: { cols: number; rows: number }) => {
      if (sessionIdRef.current) {
        ResizeTerminal(sessionIdRef.current, cols, rows).catch(() => undefined);
      }
    };

    term.onData(handleData);
    term.onResize(handleResize);
    term.focus();

    return () => {
      unsubOutput();
      unsubError();
      unsubClose();
      unsubCreated();
    };
  }, [fitTerminal, sessionId]);

  const handleDisconnect = useCallback(async () => {
    if (sessionIdRef.current) {
      try {
        await CloseTerminalSession(sessionIdRef.current);
      } catch {
        // Session may already be closed.
      }
      sessionIdRef.current = '';
      setSessionId('');
      setIsConnected(false);
      setStatus('Disconnected');
      onSessionClosedRef.current?.();
      onClose?.();
    }
  }, [onClose]);

  const handleErrorClose = useCallback(() => {
    setShowErrorBanner(false);
    setError(null);
  }, []);

  return (
    <div className={`terminal-wrapper ${embedded ? 'terminal-wrapper-embedded' : ''} ${className}`}>
      {!embedded && (
        <div className="terminal-toolbar">
          <div className="terminal-info">
            <span className={`terminal-status ${isConnected ? 'connected' : 'disconnected'}`}>
              {isConnected ? '●' : '○'}
            </span>
            <span className="terminal-status-text">{status}</span>
          </div>
          <div className="terminal-actions">
            {isConnected && (
              <button
                className="terminal-button disconnect"
                onClick={handleDisconnect}
                title="Disconnect"
                type="button"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
                Disconnect
              </button>
            )}
          </div>
        </div>
      )}

      {showErrorBanner && error && (
        <div className="terminal-error-banner">
          <span>{error}</span>
          <button className="error-close" onClick={handleErrorClose} type="button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div
        ref={terminalRef}
        className={`terminal-container ${embedded ? 'terminal-container-embedded' : ''}`}
        style={{
          width: width || '100%',
          height: height || undefined,
          minHeight: embedded ? undefined : '400px',
        }}
      />
    </div>
  );
};
