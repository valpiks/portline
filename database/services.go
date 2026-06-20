package database

import "database/sql"

func CreateService(db *sql.DB, input CreateServiceInput) error {
	_, err := db.Exec(`INSERT INTO services (server_id, name, type, local_port, remote_host, remote_port) VALUES (?, ?, ?, ?, ?, ?)`, input.ServerID, input.Name, input.Type, input.LocalPort, input.RemoteHost, input.RemotePort)

	return err
}
func ListServices(db *sql.DB, serverID int64) ([]Service, error) {
	rows, err := db.Query(`  SELECT id, server_id, name, type, local_port, remote_host, remote_port, is_favorite, auto_start, created_at
  FROM services
  WHERE server_id = ?
  ORDER BY is_favorite DESC, name COLLATE NOCASE ASC`, serverID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	services := make([]Service, 0)
	for rows.Next() {
		var s Service
		var isFavorite int
		var autoStart int
		if err := rows.Scan(&s.ID, &s.ServerID, &s.Name, &s.Type, &s.LocalPort, &s.RemoteHost, &s.RemotePort, &isFavorite, &autoStart, &s.CreatedAt); err != nil {
			return nil, err
		}
		s.IsFavorite = isFavorite == 1
		s.AutoStart = autoStart == 1
		services = append(services, s)
	}

	return services, rows.Err()
}
func GetService(db *sql.DB, id int64) (Service, error) {
	var service Service
	var isFavorite int
	var autoStart int

	err := db.QueryRow(`  SELECT id, server_id, name, type, local_port, remote_host, remote_port, is_favorite, auto_start, created_at
  FROM services
  WHERE id = ?`, id).Scan(&service.ID,
		&service.ServerID,
		&service.Name,
		&service.Type,
		&service.LocalPort,
		&service.RemoteHost,
		&service.RemotePort,
		&isFavorite,
		&autoStart,
		&service.CreatedAt)

	service.IsFavorite = isFavorite == 1
	service.AutoStart = autoStart == 1

	return service, err
}
func DeleteService(db *sql.DB, id int64) error {
	_, err := db.Exec(`DELETE FROM services WHERE id = ?`, id)

	return err
}
func UpdateService(db *sql.DB, input UpdateServiceInput) error {
	_, err := db.Exec(
		`UPDATE services SET name = ?, type = ?, local_port = ?, remote_host = ?, remote_port = ? WHERE id = ?`,
		input.Name,
		input.Type,
		input.LocalPort,
		input.RemoteHost,
		input.RemotePort,
		input.ID,
	)
	return err
}
func CreateServiceAndReturnID(db *sql.DB, input CreateServiceInput) (int64, error) {
	result, err := db.Exec(
		`INSERT INTO services (server_id, name, type, local_port, remote_host, remote_port) VALUES (?, ?, ?, ?, ?, ?)`,
		input.ServerID,
		input.Name,
		input.Type,
		input.LocalPort,
		input.RemoteHost,
		input.RemotePort,
	)
	if err != nil {
		return 0, err
	}

	return result.LastInsertId()
}
func CreateServiceAndReturnIDTx(tx *sql.Tx, input CreateServiceInput) (int64, error) {
	result, err := tx.Exec(
		`INSERT INTO services (server_id, name, type, local_port, remote_host, remote_port) VALUES (?, ?, ?, ?, ?, ?)`,
		input.ServerID,
		input.Name,
		input.Type,
		input.LocalPort,
		input.RemoteHost,
		input.RemotePort,
	)
	if err != nil {
		return 0, err
	}

	return result.LastInsertId()
}
func SetServiceFavorite(db *sql.DB, id int64, isFavorite bool) error {
	_, err := db.Exec(`UPDATE services SET is_favorite = ? WHERE id = ?`, boolToInt(isFavorite), id)
	return err
}
func SetServiceAutoStart(db *sql.DB, id int64, autoStart bool) error {
	_, err := db.Exec(`UPDATE services SET auto_start = ? WHERE id = ?`, autoStart, id)
	return err
}
func ListAutoStartServices(db *sql.DB) ([]Service, error) {
	rows, err := db.Query(`SELECT id, server_id, name, type, local_port, remote_host, remote_port, is_favorite, auto_start, created_at FROM services WHERE auto_start = 1 ORDER BY is_favorite DESC, name COLLATE NOCASE ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var services []Service

	for rows.Next() {
		var s Service
		var isFavorite int
		var autoStart int

		if err := rows.Scan(&s.ID,
			&s.ServerID,
			&s.Name,
			&s.Type,
			&s.LocalPort,
			&s.RemoteHost,
			&s.RemotePort,
			&isFavorite,
			&autoStart,
			&s.CreatedAt); err != nil {
			return nil, err
		}
		s.IsFavorite = isFavorite == 1
		s.AutoStart = autoStart == 1
		services = append(services, s)
	}

	return services, rows.Err()
}
