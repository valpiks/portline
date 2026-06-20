package database

import (
	"database/sql"
	"fmt"
	"io"
	"os"
	"path/filepath"

	_ "github.com/mattn/go-sqlite3"
)

func InitSqlite() (*sql.DB, error) {
	dbPath, err := sqlitePath()
	if err != nil {
		return nil, err
	}

	if err := migrateLegacySqlite(dbPath); err != nil {
		return nil, err
	}

	db, err := sql.Open("sqlite3", dbPath)
	if err != nil {
		return nil, err
	}

	_, err = db.Exec(`PRAGMA foreign_keys = ON`)
	if err != nil {
		return nil, err
	}

	createDBRow := `CREATE TABLE IF NOT EXISTS servers (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT NOT NULL,
		host TEXT NOT NULL,
		port INTEGER NOT NULL DEFAULT 22,
		username TEXT NOT NULL,
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
		);

	CREATE TABLE IF NOT EXISTS services (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	server_id INTEGER NOT NULL,
	name TEXT NOT NULL,
	type TEXT NOT NULL,
	local_port INTEGER NOT NULL,
	remote_host TEXT NOT NULL,
	remote_port INTEGER NOT NULL DEFAULT 22,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE
	);

	CREATE TABLE IF NOT EXISTS ssh_keys (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	private_key_path TEXT NOT NULL,
	public_key_path TEXT,
	fingerprint TEXT,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	);

	CREATE TABLE IF NOT EXISTS server_keys (
	server_id INTEGER NOT NULL,
	ssh_key_id INTEGER NOT NULL,
	PRIMARY KEY (server_id, ssh_key_id),
	FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
	FOREIGN KEY (ssh_key_id) REFERENCES ssh_keys(id) ON DELETE CASCADE
	);

	CREATE TABLE IF NOT EXISTS connection_history (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	server_id INTEGER NOT NULL,
	service_id INTEGER,
	kind TEXT NOT NULL,
	success INTEGER NOT NULL DEFAULT 0,
	error_message TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (server_id) REFERENCES servers(id) ON DELETE CASCADE,
	FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
	);
	`
	_, err = db.Exec(createDBRow)
	if err != nil {
		return nil, err
	}

	if err := ensureColumn(db, "services", "auto_start", "INTEGER NOT NULL DEFAULT 0"); err != nil {
		return nil, err
	}
	if err := ensureColumn(db, "servers", "is_favorite", "INTEGER NOT NULL DEFAULT 0"); err != nil {
		return nil, err
	}
	if err := ensureColumn(db, "services", "is_favorite", "INTEGER NOT NULL DEFAULT 0"); err != nil {
		return nil, err
	}

	return db, nil
}

func sqlitePath() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}

	appDir := filepath.Join(dir, "portline")
	if err := os.MkdirAll(appDir, 0755); err != nil {
		return "", err
	}

	return filepath.Join(appDir, "portline.db"), nil
}

func migrateLegacySqlite(targetPath string) error {
	if _, err := os.Stat(targetPath); err == nil {
		return nil
	} else if !os.IsNotExist(err) {
		return err
	}

	legacyPaths, err := legacySqlitePaths()
	if err != nil {
		return err
	}
	targetAbs, err := filepath.Abs(targetPath)
	if err != nil {
		return err
	}

	for _, legacyPath := range legacyPaths {
		legacyAbs, err := filepath.Abs(legacyPath)
		if err != nil {
			return err
		}
		if legacyAbs == targetAbs {
			continue
		}
		if _, err := os.Stat(legacyAbs); os.IsNotExist(err) {
			continue
		} else if err != nil {
			return err
		}

		return moveFile(legacyAbs, targetPath)
	}

	return nil
}

func legacySqlitePaths() ([]string, error) {
	workingDirDB, err := filepath.Abs("sshclient.db")
	if err != nil {
		return nil, err
	}

	dir, err := os.UserConfigDir()
	if err != nil {
		return []string{workingDirDB}, nil
	}

	return []string{
		filepath.Join(dir, "sshclient", "sshclient.db"),
		workingDirDB,
	}, nil
}

func moveFile(sourcePath string, targetPath string) error {
	if err := os.Rename(sourcePath, targetPath); err == nil {
		return nil
	}

	if err := copyFile(sourcePath, targetPath); err != nil {
		return err
	}

	return os.Remove(sourcePath)
}

func copyFile(sourcePath string, targetPath string) error {
	source, err := os.Open(sourcePath)
	if err != nil {
		return err
	}
	defer source.Close()

	target, err := os.OpenFile(targetPath, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if err != nil {
		return err
	}
	defer target.Close()

	_, err = io.Copy(target, source)
	return err
}

func ensureColumn(db *sql.DB, tableName string, columnName string, definition string) error {
	rows, err := db.Query(fmt.Sprintf("PRAGMA table_info(%s)", tableName))
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var cid int
		var name string
		var typ string
		var notNull int
		var defaultValue sql.NullString
		var pk int

		if err := rows.Scan(&cid, &name, &typ, &notNull, &defaultValue, &pk); err != nil {
			return err
		}

		if name == columnName {
			return nil
		}
	}

	if err := rows.Err(); err != nil {
		return err
	}

	_, err = db.Exec(fmt.Sprintf("ALTER TABLE %s ADD COLUMN %s %s", tableName, columnName, definition))
	return err
}
func boolToInt(value bool) int {
	if value {
		return 1
	}
	return 0
}
