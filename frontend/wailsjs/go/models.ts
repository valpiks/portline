export namespace client {
	
	export class DockerDiscoveryOptions {
	    useSudo: boolean;
	
	    static createFrom(source: any = {}) {
	        return new DockerDiscoveryOptions(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.useSudo = source["useSudo"];
	    }
	}
	export class DockerServiceCandidate {
	    id: string;
	    containerId: string;
	    containerName: string;
	    image: string;
	    composeProject: string;
	    composeService: string;
	    name: string;
	    type: string;
	    remoteHost: string;
	    remotePort: number;
	    localPort: number;
	    containerPort: number;
	    hostIp: string;
	    publishedPort: number;
	    protocol: string;
	    published: boolean;
	    confidence: string;
	    reason: string;
	    route: string;
	    source: string;
	    networkName: string;
	    containerIp: string;
	    alreadyExists: boolean;
	    riskLevel: string;
	
	    static createFrom(source: any = {}) {
	        return new DockerServiceCandidate(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.containerId = source["containerId"];
	        this.containerName = source["containerName"];
	        this.image = source["image"];
	        this.composeProject = source["composeProject"];
	        this.composeService = source["composeService"];
	        this.name = source["name"];
	        this.type = source["type"];
	        this.remoteHost = source["remoteHost"];
	        this.remotePort = source["remotePort"];
	        this.localPort = source["localPort"];
	        this.containerPort = source["containerPort"];
	        this.hostIp = source["hostIp"];
	        this.publishedPort = source["publishedPort"];
	        this.protocol = source["protocol"];
	        this.published = source["published"];
	        this.confidence = source["confidence"];
	        this.reason = source["reason"];
	        this.route = source["route"];
	        this.source = source["source"];
	        this.networkName = source["networkName"];
	        this.containerIp = source["containerIp"];
	        this.alreadyExists = source["alreadyExists"];
	        this.riskLevel = source["riskLevel"];
	    }
	}

}

export namespace database {
	
	export class AgentKey {
	    comment: string;
	    fingerprint: string;
	
	    static createFrom(source: any = {}) {
	        return new AgentKey(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.comment = source["comment"];
	        this.fingerprint = source["fingerprint"];
	    }
	}
	export class ConnectionHistoryEntry {
	    id: number;
	    serverId: number;
	    serverName: string;
	    host: string;
	    port: number;
	    username: string;
	    serviceId: number;
	    serviceName: string;
	    kind: string;
	    success: boolean;
	    errorMessage: string;
	    createdAt: string;
	
	    static createFrom(source: any = {}) {
	        return new ConnectionHistoryEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.serverId = source["serverId"];
	        this.serverName = source["serverName"];
	        this.host = source["host"];
	        this.port = source["port"];
	        this.username = source["username"];
	        this.serviceId = source["serviceId"];
	        this.serviceName = source["serviceName"];
	        this.kind = source["kind"];
	        this.success = source["success"];
	        this.errorMessage = source["errorMessage"];
	        this.createdAt = source["createdAt"];
	    }
	}
	export class CreateSSHKeyInput {
	    name: string;
	    privateKeyPath: string;
	    publicKeyPath: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateSSHKeyInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.privateKeyPath = source["privateKeyPath"];
	        this.publicKeyPath = source["publicKeyPath"];
	    }
	}
	export class CreateServerInput {
	    name: string;
	    host: string;
	    port: number;
	    username: string;
	
	    static createFrom(source: any = {}) {
	        return new CreateServerInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.host = source["host"];
	        this.port = source["port"];
	        this.username = source["username"];
	    }
	}
	export class CreateServiceInput {
	    serverId: number;
	    name: string;
	    type: string;
	    localPort: number;
	    remoteHost: string;
	    remotePort: number;
	
	    static createFrom(source: any = {}) {
	        return new CreateServiceInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serverId = source["serverId"];
	        this.name = source["name"];
	        this.type = source["type"];
	        this.localPort = source["localPort"];
	        this.remoteHost = source["remoteHost"];
	        this.remotePort = source["remotePort"];
	    }
	}
	export class DiscoveredSSHKey {
	    name: string;
	    privateKeyPath: string;
	    publicKeyPath: string;
	    fingerprint: string;
	
	    static createFrom(source: any = {}) {
	        return new DiscoveredSSHKey(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.privateKeyPath = source["privateKeyPath"];
	        this.publicKeyPath = source["publicKeyPath"];
	        this.fingerprint = source["fingerprint"];
	    }
	}
	export class ExportConfigInput {
	    path: string;
	    selectedServerIds: number[];
	
	    static createFrom(source: any = {}) {
	        return new ExportConfigInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.selectedServerIds = source["selectedServerIds"];
	    }
	}
	export class GenerateSSHKeyInput {
	    name: string;
	    fileName: string;
	    passphrase: string;
	
	    static createFrom(source: any = {}) {
	        return new GenerateSSHKeyInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.fileName = source["fileName"];
	        this.passphrase = source["passphrase"];
	    }
	}
	export class SSHKey {
	    id: number;
	    name: string;
	    privateKeyPath: string;
	    publicKeyPath: string;
	    fingerprint: string;
	    createdAt: string;
	
	    static createFrom(source: any = {}) {
	        return new SSHKey(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.privateKeyPath = source["privateKeyPath"];
	        this.publicKeyPath = source["publicKeyPath"];
	        this.fingerprint = source["fingerprint"];
	        this.createdAt = source["createdAt"];
	    }
	}
	export class GenerateSSHKeyResult {
	    key: SSHKey;
	
	    static createFrom(source: any = {}) {
	        return new GenerateSSHKeyResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.key = this.convertValues(source["key"], SSHKey);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ImportConfigInput {
	    path: string;
	    mode: string;
	    selectedServerIds: string[];
	    selectedServiceIds: Record<string, Array<string>>;
	
	    static createFrom(source: any = {}) {
	        return new ImportConfigInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.mode = source["mode"];
	        this.selectedServerIds = source["selectedServerIds"];
	        this.selectedServiceIds = source["selectedServiceIds"];
	    }
	}
	export class ImportPreviewService {
	    importId: string;
	    name: string;
	    type: string;
	    localPort: number;
	    remoteHost: string;
	    remotePort: number;
	
	    static createFrom(source: any = {}) {
	        return new ImportPreviewService(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.importId = source["importId"];
	        this.name = source["name"];
	        this.type = source["type"];
	        this.localPort = source["localPort"];
	        this.remoteHost = source["remoteHost"];
	        this.remotePort = source["remotePort"];
	    }
	}
	export class ImportPreviewServer {
	    importId: string;
	    name: string;
	    host: string;
	    port: number;
	    username: string;
	    exists: boolean;
	    services: ImportPreviewService[];
	
	    static createFrom(source: any = {}) {
	        return new ImportPreviewServer(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.importId = source["importId"];
	        this.name = source["name"];
	        this.host = source["host"];
	        this.port = source["port"];
	        this.username = source["username"];
	        this.exists = source["exists"];
	        this.services = this.convertValues(source["services"], ImportPreviewService);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ImportPreview {
	    fileName: string;
	    serverCount: number;
	    serviceCount: number;
	    servers: ImportPreviewServer[];
	
	    static createFrom(source: any = {}) {
	        return new ImportPreview(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.fileName = source["fileName"];
	        this.serverCount = source["serverCount"];
	        this.serviceCount = source["serviceCount"];
	        this.servers = this.convertValues(source["servers"], ImportPreviewServer);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	
	export class InstallPublicKeyInput {
	    serverId: number;
	    keyId: number;
	    password: string;
	
	    static createFrom(source: any = {}) {
	        return new InstallPublicKeyInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serverId = source["serverId"];
	        this.keyId = source["keyId"];
	        this.password = source["password"];
	    }
	}
	
	export class Server {
	    id: number;
	    name: string;
	    host: string;
	    port: number;
	    username: string;
	    isFavorite: boolean;
	    createdAt: string;
	
	    static createFrom(source: any = {}) {
	        return new Server(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.host = source["host"];
	        this.port = source["port"];
	        this.username = source["username"];
	        this.isFavorite = source["isFavorite"];
	        this.createdAt = source["createdAt"];
	    }
	}
	export class ServerConnectionSummary {
	    serverId: number;
	    lastSuccessAt: string;
	    lastFailureAt: string;
	    lastError: string;
	    lastKind: string;
	
	    static createFrom(source: any = {}) {
	        return new ServerConnectionSummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serverId = source["serverId"];
	        this.lastSuccessAt = source["lastSuccessAt"];
	        this.lastFailureAt = source["lastFailureAt"];
	        this.lastError = source["lastError"];
	        this.lastKind = source["lastKind"];
	    }
	}
	export class Service {
	    id: number;
	    serverId: number;
	    name: string;
	    type: string;
	    localPort: number;
	    remoteHost: string;
	    remotePort: number;
	    isFavorite: boolean;
	    autoStart: boolean;
	    createdAt: string;
	
	    static createFrom(source: any = {}) {
	        return new Service(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.serverId = source["serverId"];
	        this.name = source["name"];
	        this.type = source["type"];
	        this.localPort = source["localPort"];
	        this.remoteHost = source["remoteHost"];
	        this.remotePort = source["remotePort"];
	        this.isFavorite = source["isFavorite"];
	        this.autoStart = source["autoStart"];
	        this.createdAt = source["createdAt"];
	    }
	}
	export class UpdateServerInput {
	    id: number;
	    name: string;
	    host: string;
	    port: number;
	    username: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateServerInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.host = source["host"];
	        this.port = source["port"];
	        this.username = source["username"];
	    }
	}
	export class UpdateServiceInput {
	    id: number;
	    name: string;
	    type: string;
	    localPort: number;
	    remoteHost: string;
	    remotePort: number;
	
	    static createFrom(source: any = {}) {
	        return new UpdateServiceInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.name = source["name"];
	        this.type = source["type"];
	        this.localPort = source["localPort"];
	        this.remoteHost = source["remoteHost"];
	        this.remotePort = source["remotePort"];
	    }
	}

}

export namespace main {
	
	export class ActiveServiceTunnel {
	    serviceId: number;
	
	    static createFrom(source: any = {}) {
	        return new ActiveServiceTunnel(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serviceId = source["serviceId"];
	    }
	}
	export class Shortcuts {
	    commandPalette: string;
	    saveFile: string;
	    closeTerminal: string;
	    exitFullscreen: string;
	
	    static createFrom(source: any = {}) {
	        return new Shortcuts(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.commandPalette = source["commandPalette"];
	        this.saveFile = source["saveFile"];
	        this.closeTerminal = source["closeTerminal"];
	        this.exitFullscreen = source["exitFullscreen"];
	    }
	}
	export class ThemeColors {
	    appBg: string;
	    shellBg: string;
	    shellText: string;
	    primary: string;
	    primaryHover: string;
	    primarySoft: string;
	    primaryText: string;
	    panel: string;
	    panelMuted: string;
	    focus: string;
	    scrollbarThumb: string;
	    scrollbarThumbHover: string;
	    scrollbarTrack: string;
	
	    static createFrom(source: any = {}) {
	        return new ThemeColors(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.appBg = source["appBg"];
	        this.shellBg = source["shellBg"];
	        this.shellText = source["shellText"];
	        this.primary = source["primary"];
	        this.primaryHover = source["primaryHover"];
	        this.primarySoft = source["primarySoft"];
	        this.primaryText = source["primaryText"];
	        this.panel = source["panel"];
	        this.panelMuted = source["panelMuted"];
	        this.focus = source["focus"];
	        this.scrollbarThumb = source["scrollbarThumb"];
	        this.scrollbarThumbHover = source["scrollbarThumbHover"];
	        this.scrollbarTrack = source["scrollbarTrack"];
	    }
	}
	export class AppSettings {
	    language: string;
	    theme: string;
	    customTheme: ThemeColors;
	    defaultExternalEditor: string;
	    externalEditAutoUpload: boolean;
	    terminalAutoCwd: boolean;
	    terminalFontSize: number;
	    updateChannel: string;
	    autoCheckUpdates: boolean;
	    keyboardShortcuts: Shortcuts;
	
	    static createFrom(source: any = {}) {
	        return new AppSettings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.language = source["language"];
	        this.theme = source["theme"];
	        this.customTheme = this.convertValues(source["customTheme"], ThemeColors);
	        this.defaultExternalEditor = source["defaultExternalEditor"];
	        this.externalEditAutoUpload = source["externalEditAutoUpload"];
	        this.terminalAutoCwd = source["terminalAutoCwd"];
	        this.terminalFontSize = source["terminalFontSize"];
	        this.updateChannel = source["updateChannel"];
	        this.autoCheckUpdates = source["autoCheckUpdates"];
	        this.keyboardShortcuts = this.convertValues(source["keyboardShortcuts"], Shortcuts);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class ExternalEditSession {
	    id: string;
	    serverId: number;
	    remotePath: string;
	    localPath: string;
	    originalHash: string;
	    currentHash: string;
	    dirty: boolean;
	    state: string;
	    stateMessage: string;
	    openedAt: string;
	    uploadedAt: string;
	    editorPath: string;
	    autoUpload: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ExternalEditSession(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.serverId = source["serverId"];
	        this.remotePath = source["remotePath"];
	        this.localPath = source["localPath"];
	        this.originalHash = source["originalHash"];
	        this.currentHash = source["currentHash"];
	        this.dirty = source["dirty"];
	        this.state = source["state"];
	        this.stateMessage = source["stateMessage"];
	        this.openedAt = source["openedAt"];
	        this.uploadedAt = source["uploadedAt"];
	        this.editorPath = source["editorPath"];
	        this.autoUpload = source["autoUpload"];
	    }
	}
	export class LocalPortCheckResult {
	    port: number;
	    available: boolean;
	    suggestedPort?: number;
	
	    static createFrom(source: any = {}) {
	        return new LocalPortCheckResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.port = source["port"];
	        this.available = source["available"];
	        this.suggestedPort = source["suggestedPort"];
	    }
	}
	export class SFTPEntry {
	    name: string;
	    path: string;
	    isDir: boolean;
	    size: number;
	    mode: string;
	    modTime: string;
	
	    static createFrom(source: any = {}) {
	        return new SFTPEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.path = source["path"];
	        this.isDir = source["isDir"];
	        this.size = source["size"];
	        this.mode = source["mode"];
	        this.modTime = source["modTime"];
	    }
	}
	export class SFTPReadFileResult {
	    path: string;
	    content: string;
	    encoding: string;
	    size: number;
	
	    static createFrom(source: any = {}) {
	        return new SFTPReadFileResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.path = source["path"];
	        this.content = source["content"];
	        this.encoding = source["encoding"];
	        this.size = source["size"];
	    }
	}
	export class SFTPUploadFileInput {
	    serverId: number;
	    remoteDir: string;
	    name: string;
	    data: string;
	    overwrite: boolean;
	    backup: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SFTPUploadFileInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serverId = source["serverId"];
	        this.remoteDir = source["remoteDir"];
	        this.name = source["name"];
	        this.data = source["data"];
	        this.overwrite = source["overwrite"];
	        this.backup = source["backup"];
	    }
	}
	export class SFTPWriteFileInput {
	    serverId: number;
	    path: string;
	    content: string;
	    backup: boolean;
	
	    static createFrom(source: any = {}) {
	        return new SFTPWriteFileInput(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serverId = source["serverId"];
	        this.path = source["path"];
	        this.content = source["content"];
	        this.backup = source["backup"];
	    }
	}
	export class ServiceHealthStatus {
	    serviceId: number;
	    checkedAt: string;
	    reachable: boolean;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new ServiceHealthStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serviceId = source["serviceId"];
	        this.checkedAt = source["checkedAt"];
	        this.reachable = source["reachable"];
	        this.error = source["error"];
	    }
	}
	export class ServiceTunnelRuntimeStatus {
	    serviceId: number;
	    state: string;
	    lastError: string;
	    startedAt: string;
	    updatedAt: string;
	    reconnectAttempts: number;
	
	    static createFrom(source: any = {}) {
	        return new ServiceTunnelRuntimeStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.serviceId = source["serviceId"];
	        this.state = source["state"];
	        this.lastError = source["lastError"];
	        this.startedAt = source["startedAt"];
	        this.updatedAt = source["updatedAt"];
	        this.reconnectAttempts = source["reconnectAttempts"];
	    }
	}
	
	
	export class UpdateInfo {
	    currentVersion: string;
	    latestVersion: string;
	    hasUpdate: boolean;
	    notes: string;
	    publishedAt: string;
	    downloadUrl: string;
	    sha256: string;
	    platform: string;
	
	    static createFrom(source: any = {}) {
	        return new UpdateInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.currentVersion = source["currentVersion"];
	        this.latestVersion = source["latestVersion"];
	        this.hasUpdate = source["hasUpdate"];
	        this.notes = source["notes"];
	        this.publishedAt = source["publishedAt"];
	        this.downloadUrl = source["downloadUrl"];
	        this.sha256 = source["sha256"];
	        this.platform = source["platform"];
	    }
	}

}

