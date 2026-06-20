package database

import "database/sql"

func AddConnectionHistory(db *sql.DB, input ConnectionHistoryInput) error {
	var serviceID any
	if input.ServiceID > 0 {
		serviceID = input.ServiceID
	}

	_, err := db.Exec(
		`INSERT INTO connection_history (server_id, service_id, kind, success, error_message)
		 VALUES (?, ?, ?, ?, ?)`,
		input.ServerID,
		serviceID,
		input.Kind,
		boolToInt(input.Success),
		input.ErrorMessage,
	)
	return err
}
func ListConnectionHistory(db *sql.DB, limit int) ([]ConnectionHistoryEntry, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}

	rows, err := db.Query(`
		SELECT h.id, h.server_id, s.name, s.host, s.port, s.username,
			COALESCE(h.service_id, 0), COALESCE(svc.name, ''),
			h.kind, h.success, h.error_message, h.created_at
		FROM connection_history h
		INNER JOIN servers s ON s.id = h.server_id
		LEFT JOIN services svc ON svc.id = h.service_id
		ORDER BY h.id DESC
		LIMIT ?`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	return scanConnectionHistoryRows(rows)
}
func ListServerConnectionHistory(db *sql.DB, serverID int64, limit int) ([]ConnectionHistoryEntry, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}

	rows, err := db.Query(`
		SELECT h.id, h.server_id, s.name, s.host, s.port, s.username,
			COALESCE(h.service_id, 0), COALESCE(svc.name, ''),
			h.kind, h.success, h.error_message, h.created_at
		FROM connection_history h
		INNER JOIN servers s ON s.id = h.server_id
		LEFT JOIN services svc ON svc.id = h.service_id
		WHERE h.server_id = ?
		ORDER BY h.id DESC
		LIMIT ?`, serverID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	return scanConnectionHistoryRows(rows)
}
func ListServerConnectionSummaries(db *sql.DB) ([]ServerConnectionSummary, error) {
	rows, err := db.Query(`
		SELECT s.id,
			COALESCE((SELECT MAX(created_at) FROM connection_history WHERE server_id = s.id AND success = 1), ''),
			COALESCE((SELECT MAX(created_at) FROM connection_history WHERE server_id = s.id AND success = 0 AND id > COALESCE((SELECT MAX(id) FROM connection_history WHERE server_id = s.id AND success = 1), 0)), ''),
			COALESCE((SELECT error_message FROM connection_history WHERE server_id = s.id AND success = 0 AND id > COALESCE((SELECT MAX(id) FROM connection_history WHERE server_id = s.id AND success = 1), 0) ORDER BY id DESC LIMIT 1), ''),
			COALESCE((SELECT kind FROM connection_history WHERE server_id = s.id ORDER BY id DESC LIMIT 1), '')
		FROM servers s
		ORDER BY s.name COLLATE NOCASE ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	summaries := make([]ServerConnectionSummary, 0)
	for rows.Next() {
		var summary ServerConnectionSummary
		if err := rows.Scan(
			&summary.ServerID,
			&summary.LastSuccessAt,
			&summary.LastFailureAt,
			&summary.LastError,
			&summary.LastKind,
		); err != nil {
			return nil, err
		}
		summaries = append(summaries, summary)
	}

	return summaries, rows.Err()
}
func scanConnectionHistoryRows(rows *sql.Rows) ([]ConnectionHistoryEntry, error) {
	entries := make([]ConnectionHistoryEntry, 0)
	for rows.Next() {
		var entry ConnectionHistoryEntry
		var success int
		if err := rows.Scan(
			&entry.ID,
			&entry.ServerID,
			&entry.ServerName,
			&entry.Host,
			&entry.Port,
			&entry.Username,
			&entry.ServiceID,
			&entry.ServiceName,
			&entry.Kind,
			&success,
			&entry.ErrorMessage,
			&entry.CreatedAt,
		); err != nil {
			return nil, err
		}
		entry.Success = success == 1
		entries = append(entries, entry)
	}

	return entries, rows.Err()
}
