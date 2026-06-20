package database

type Server struct {
	ID         int64  `json:"id"`
	Name       string `json:"name"`
	Host       string `json:"host"`
	Port       int    `json:"port"`
	Username   string `json:"username"`
	IsFavorite bool   `json:"isFavorite"`
	CreatedAt  string `json:"createdAt"`
}

type CreateServerInput struct {
	Name     string `json:"name"`
	Host     string `json:"host"`
	Port     int    `json:"port"`
	Username string `json:"username"`
}

type UpdateServerInput struct {
	ID       int64  `json:"id"`
	Name     string `json:"name"`
	Host     string `json:"host"`
	Port     int    `json:"port"`
	Username string `json:"username"`
}

type SSHKey struct {
	ID             int64  `json:"id"`
	Name           string `json:"name"`
	PrivateKeyPath string `json:"privateKeyPath"`
	PublicKeyPath  string `json:"publicKeyPath"`
	Fingerprint    string `json:"fingerprint"`
	CreatedAt      string `json:"createdAt"`
}

type CreateSSHKeyInput struct {
	Name           string `json:"name"`
	PrivateKeyPath string `json:"privateKeyPath"`
	PublicKeyPath  string `json:"publicKeyPath"`
}

type GenerateSSHKeyInput struct {
	Name       string `json:"name"`
	FileName   string `json:"fileName"`
	Passphrase string `json:"passphrase"`
}

type GenerateSSHKeyResult struct {
	Key SSHKey `json:"key"`
}

type DiscoveredSSHKey struct {
	Name           string `json:"name"`
	PrivateKeyPath string `json:"privateKeyPath"`
	PublicKeyPath  string `json:"publicKeyPath"`
	Fingerprint    string `json:"fingerprint"`
}

type AgentKey struct {
	Comment     string `json:"comment"`
	Fingerprint string `json:"fingerprint"`
}

type InstallPublicKeyInput struct {
	ServerID int64  `json:"serverId"`
	KeyID    int64  `json:"keyId"`
	Password string `json:"password"`
}

type Service struct {
	ID         int64  `json:"id"`
	ServerID   int64  `json:"serverId"`
	Name       string `json:"name"`
	Type       string `json:"type"`
	LocalPort  int    `json:"localPort"`
	RemoteHost string `json:"remoteHost"`
	RemotePort int    `json:"remotePort"`
	IsFavorite bool   `json:"isFavorite"`
	AutoStart  bool   `json:"autoStart"`
	CreatedAt  string `json:"createdAt"`
}

type ConnectionHistoryEntry struct {
	ID           int64  `json:"id"`
	ServerID     int64  `json:"serverId"`
	ServerName   string `json:"serverName"`
	Host         string `json:"host"`
	Port         int    `json:"port"`
	Username     string `json:"username"`
	ServiceID    int64  `json:"serviceId"`
	ServiceName  string `json:"serviceName"`
	Kind         string `json:"kind"`
	Success      bool   `json:"success"`
	ErrorMessage string `json:"errorMessage"`
	CreatedAt    string `json:"createdAt"`
}

type ConnectionHistoryInput struct {
	ServerID     int64
	ServiceID    int64
	Kind         string
	Success      bool
	ErrorMessage string
}

type ServerConnectionSummary struct {
	ServerID      int64  `json:"serverId"`
	LastSuccessAt string `json:"lastSuccessAt"`
	LastFailureAt string `json:"lastFailureAt"`
	LastError     string `json:"lastError"`
	LastKind      string `json:"lastKind"`
}

type CreateServiceInput struct {
	ServerID   int64  `json:"serverId"`
	Name       string `json:"name"`
	Type       string `json:"type"`
	LocalPort  int    `json:"localPort"`
	RemoteHost string `json:"remoteHost"`
	RemotePort int    `json:"remotePort"`
}

type UpdateServiceInput struct {
	ID         int64  `json:"id"`
	Name       string `json:"name"`
	Type       string `json:"type"`
	LocalPort  int    `json:"localPort"`
	RemoteHost string `json:"remoteHost"`
	RemotePort int    `json:"remotePort"`
}
