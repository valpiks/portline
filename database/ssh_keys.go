package database

import "database/sql"

func CreateSSHKey(db *sql.DB, input CreateSSHKeyInput, fingerprint string) error {
	_, err := db.Exec(`INSERT INTO ssh_keys (name, private_key_path, public_key_path, fingerprint) VALUES (?, ?, ?, ?)`, input.Name, input.PrivateKeyPath, input.PublicKeyPath, fingerprint)

	return err
}
func ListSSHKeys(db *sql.DB) ([]SSHKey, error) {
	rows, err := db.Query(`SELECT id, name, private_key_path, COALESCE(public_key_path, ''), COALESCE(fingerprint, ''), created_at FROM ssh_keys ORDER BY id DESC`)

	if err != nil {
		return nil, err
	}
	defer rows.Close()

	keys := make([]SSHKey, 0)
	for rows.Next() {
		var key SSHKey
		if err := rows.Scan(&key.ID, &key.Name, &key.PrivateKeyPath, &key.PublicKeyPath, &key.Fingerprint, &key.CreatedAt); err != nil {
			return nil, err
		}
		keys = append(keys, key)
	}

	return keys, rows.Err()
}
func GetSSHKey(db *sql.DB, id int64) (SSHKey, error) {
	var key SSHKey
	err := db.QueryRow(`SELECT id, name, private_key_path, COALESCE(public_key_path, ''), COALESCE(fingerprint, ''), created_at FROM ssh_keys WHERE id = ?`, id).Scan(&key.ID, &key.Name, &key.PrivateKeyPath, &key.PublicKeyPath, &key.Fingerprint, &key.CreatedAt)

	return key, err
}
func DeleteSSHKey(db *sql.DB, id int64) error {
	_, err := db.Exec(`DELETE FROM ssh_keys WHERE id = ?`, id)
	return err
}
func AttachSSHKeyToServer(db *sql.DB, serverID int64, keyID int64) error {
	_, err := db.Exec(`INSERT OR IGNORE INTO server_keys (server_id, ssh_key_id) VALUES (?, ?)`, serverID, keyID)
	return err
}
func DetachSSHKeyFromServer(db *sql.DB, serverID int64, keyID int64) error {
	_, err := db.Exec(`DELETE FROM server_keys WHERE server_id = ? AND ssh_key_id = ?`, serverID, keyID)
	return err
}
func ListServerSSHKeys(db *sql.DB, serverID int64) ([]SSHKey, error) {
	rows, err := db.Query(`
		SELECT k.id, k.name, k.private_key_path, COALESCE(k.public_key_path, ''), COALESCE(k.fingerprint, ''), k.created_at
		FROM ssh_keys k
		INNER JOIN server_keys sk ON sk.ssh_key_id = k.id
		WHERE sk.server_id = ?
		ORDER BY k.id DESC`, serverID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	keys := make([]SSHKey, 0)
	for rows.Next() {
		var key SSHKey
		if err := rows.Scan(&key.ID, &key.Name, &key.PrivateKeyPath, &key.PublicKeyPath, &key.Fingerprint, &key.CreatedAt); err != nil {
			return nil, err
		}
		keys = append(keys, key)
	}

	return keys, rows.Err()
}
func CreateSSHKeyAndReturn(db *sql.DB, input CreateSSHKeyInput, fingerprint string) (SSHKey, error) {
	result, err := db.Exec(`INSERT INTO ssh_keys (name, private_key_path, public_key_path, fingerprint) VALUES (?, ?, ?, ?)`, input.Name, input.PrivateKeyPath, input.PublicKeyPath, fingerprint)
	if err != nil {
		return SSHKey{}, err
	}

	id, err := result.LastInsertId()
	if err != nil {
		return SSHKey{}, err
	}

	return GetSSHKey(db, id)
}
