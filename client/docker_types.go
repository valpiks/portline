package client

type DockerServiceCandidate struct {
	ID            string `json:"id"`
	ContainerID   string `json:"containerId"`
	ContainerName string `json:"containerName"`
	Image         string `json:"image"`

	ComposeProject string `json:"composeProject"`
	ComposeService string `json:"composeService"`

	Name string `json:"name"`
	Type string `json:"type"`

	RemoteHost string `json:"remoteHost"`
	RemotePort int    `json:"remotePort"`
	LocalPort  int    `json:"localPort"`

	ContainerPort int    `json:"containerPort"`
	HostIP        string `json:"hostIp"`
	PublishedPort int    `json:"publishedPort"`
	Protocol      string `json:"protocol"`

	Published  bool   `json:"published"`
	Confidence string `json:"confidence"`
	Reason     string `json:"reason"`
	Route      string `json:"route"`

	Source        string `json:"source"`
	NetworkName   string `json:"networkName"`
	ContainerIP   string `json:"containerIp"`
	AlreadyExists bool   `json:"alreadyExists"`
	RiskLevel     string `json:"riskLevel"`
}

type dockerInspectContainer struct {
	ID              string                       `json:"Id"`
	Name            string                       `json:"Name"`
	Config          dockerInspectConfig          `json:"Config"`
	State           dockerInspectState           `json:"State"`
	NetworkSettings dockerInspectNetworkSettings `json:"NetworkSettings"`
}

type dockerInspectConfig struct {
	Image        string            `json:"Image"`
	Env          []string          `json:"Env"`
	Labels       map[string]string `json:"Labels"`
	ExposedPorts map[string]any    `json:"ExposedPorts"`
}

type dockerInspectState struct {
	Status  string `json:"Status"`
	Running bool   `json:"Running"`
}

type dockerInspectNetworkSettings struct {
	Ports    map[string][]dockerPortBinding  `json:"Ports"`
	Networks map[string]dockerInspectNetwork `json:"Networks"`
}

type dockerPortBinding struct {
	HostIP   string `json:"HostIp"`
	HostPort string `json:"HostPort"`
}

type dockerInspectNetwork struct {
	IPAddress string `json:"IPAddress"`
}
