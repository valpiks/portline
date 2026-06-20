package database

import "database/sql"

func CreateServer(db *sql.DB, input CreateServerInput) error {
	_, err := db.Exec(`INSERT INTO servers (name, host, port, username) VALUES (?, ?, ?, ?)`, input.Name, input.Host, input.Port, input.Username)

	return err
}
func ListServers(db *sql.DB) ([]Server, error) {
	rows, err := db.Query(`SELECT id, name, host, port, username, is_favorite, created_at FROM servers ORDER BY is_favorite DESC, name COLLATE NOCASE ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	servers := make([]Server, 0)

	for rows.Next() {
		var s Server
		var isFavorite int
		err := rows.Scan(
			&s.ID,
			&s.Name,
			&s.Host,
			&s.Port,
			&s.Username,
			&isFavorite,
			&s.CreatedAt,
		)
		s.IsFavorite = isFavorite == 1
		if err != nil {
			return nil, err
		}
		servers = append(servers, s)
	}

	return servers, rows.Err()
}
func GetServer(db *sql.DB, id int64) (Server, error) {
	var server Server
	var isFavorite int

	err := db.QueryRow(`SELECT id, name, host, port, username, is_favorite, created_at
		FROM servers
		WHERE id = ?`, id).Scan(&server.ID, &server.Name, &server.Host, &server.Port, &server.Username, &isFavorite, &server.CreatedAt)
	server.IsFavorite = isFavorite == 1

	return server, err
}
func DeleteServer(db *sql.DB, id int64) error {
	_, err := db.Exec(`DELETE FROM servers WHERE id = ?`, id)
	return err
}
func UpdateServer(db *sql.DB, input UpdateServerInput) error {
	_, err := db.Exec(
		`UPDATE servers SET name = ?, host = ?, port = ?, username = ? WHERE id = ?`,
		input.Name,
		input.Host,
		input.Port,
		input.Username,
		input.ID,
	)
	return err
}
func CreateServerAndReturnID(db *sql.DB, input CreateServerInput) (int64, error) {
	result, err := db.Exec(
		`INSERT INTO servers (name, host, port, username) VALUES (?, ?, ?, ?)`,
		input.Name,
		input.Host,
		input.Port,
		input.Username,
	)
	if err != nil {
		return 0, err
	}

	return result.LastInsertId()
}
func ServerExists(db *sql.DB, host string, port int, username string) (bool, error) {
	var count int

	err := db.QueryRow(
		`SELECT COUNT(*) FROM servers WHERE host = ? AND port = ? AND username = ?`,
		host,
		port,
		username,
	).Scan(&count)

	return count > 0, err
}
func FindServerByAddress(db *sql.DB, host string, port int, username string) (Server, error) {
	var server Server
	var isFavorite int

	err := db.QueryRow(
		`SELECT id, name, host, port, username, is_favorite, created_at
		 FROM servers
		 WHERE host = ? AND port = ? AND username = ?
		 LIMIT 1`,
		host,
		port,
		username,
	).Scan(
		&server.ID,
		&server.Name,
		&server.Host,
		&server.Port,
		&server.Username,
		&isFavorite,
		&server.CreatedAt,
	)
	server.IsFavorite = isFavorite == 1

	return server, err
}
func CreateServerAndReturnIDTx(tx *sql.Tx, input CreateServerInput) (int64, error) {
	result, err := tx.Exec(
		`INSERT INTO servers (name, host, port, username) VALUES (?, ?, ?, ?)`,
		input.Name,
		input.Host,
		input.Port,
		input.Username,
	)
	if err != nil {
		return 0, err
	}

	return result.LastInsertId()
}
func FindServerByAddressTx(tx *sql.Tx, host string, port int, username string) (Server, error) {
	var server Server
	var isFavorite int

	err := tx.QueryRow(
		`SELECT id, name, host, port, username, is_favorite, created_at
		 FROM servers
		 WHERE host = ? AND port = ? AND username = ?
		 LIMIT 1`,
		host,
		port,
		username,
	).Scan(
		&server.ID,
		&server.Name,
		&server.Host,
		&server.Port,
		&server.Username,
		&isFavorite,
		&server.CreatedAt,
	)
	server.IsFavorite = isFavorite == 1

	return server, err
}
func SetServerFavorite(db *sql.DB, id int64, isFavorite bool) error {
	_, err := db.Exec(`UPDATE servers SET is_favorite = ? WHERE id = ?`, boolToInt(isFavorite), id)
	return err
}
