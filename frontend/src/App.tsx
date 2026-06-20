import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
	CheckForUpdates,
	ClearLocalAppData,
	GetAppVersion,
	ListConnectionHistory,
	ListServerConnectionHistory,
	ListServerConnectionSummaries,
	OpenUpdateDownloadPage,
	SaveSettings,
	SelectExternalEditorApp,
} from '../wailsjs/go/main/App'
import { database, main } from '../wailsjs/go/models'
import { Quit } from '../wailsjs/runtime/runtime'
import { CommandPalette } from './components/command/CommandPalette'
import { ErrorBanner } from './components/common/ErrorBanner'
import { UpdateBanner } from './components/common/UpdateBanner'
import { AppPage, AppShell, pagePaths, setupPath } from './components/layout/AppShell'
import { OnboardingDialog } from './components/onboarding/OnboardingDialog'
import { FilesPage } from './components/pages/FilesPage'
import { DiagnosticsPage } from './components/pages/DiagnosticsPage'
import { DashboardPage } from './components/pages/DashboardPage'
import { HelpPage } from './components/pages/HelpPage'
import { ImportPage } from './components/pages/ImportPage'
import { KeysPage } from './components/pages/KeysPage'
import { ServersPage } from './components/pages/ServersPage'
import { SettingsPage } from './components/pages/SettingsPage'
import { TunnelsPage } from './components/pages/TunnelsPage'
import { Language } from './i18n/translations'
import { createTranslator, getStoredLanguage, setStoredLanguage } from './i18n/useI18n'
import {
	applyThemeColors,
	getThemeColors,
	getStoredThemeId,
	isThemePresetId,
	normalizeThemeColors,
	setStoredCustomTheme,
	setStoredThemeId,
	ThemeColors,
	ThemePresetId,
	themePresets,
} from './theme/theme'
import { getFriendlyError } from './errors/errorMessages'
import { useFilesServerRoute } from './app/useFilesServerRoute'
import { useAppBootstrap } from './app/useAppBootstrap'
import { useSetupRoute } from './app/useSetupRoute'
import { useSSHKeys } from './app/useSSHKeys'
import { useServices } from './app/useServices'
import { useDockerDiscovery } from './app/useDockerDiscovery'
import { useServers } from './app/useServers'
import {
	KeyboardShortcuts,
	defaultKeyboardShortcuts,
	matchesShortcut,
} from './app/keyboardShortcuts'
import {
	getStoredExternalEditor,
	setStoredExternalEditor,
} from './sftp/externalEditSettings'

function App() {
	const navigate = useNavigate()
	const location = useLocation()
	const { activeSFTPServerId, clearTerminalQuery, initialTerminalOpen, setActiveSFTPServerId } = useFilesServerRoute()
	const { completeSetup, navigateFromSetup, openSetup, setupOpen } = useSetupRoute()
	const [error, setError] = useState('')
	const [language, setLanguage] = useState<Language>(() => getStoredLanguage())
	const [themeId, setThemeId] = useState<ThemePresetId>(() => getStoredThemeId())
	const [customTheme, setCustomTheme] = useState<ThemeColors>(() => normalizeThemeColors(themePresets[0].colors))
	const [externalEditor, setExternalEditor] = useState(() => getStoredExternalEditor())
	const [externalEditAutoUpload, setExternalEditAutoUpload] = useState(true)
	const [autoCheckUpdates, setAutoCheckUpdates] = useState(true)
	const [settingsLoaded, setSettingsLoaded] = useState(false)
	const [updateInfo, setUpdateInfo] = useState<main.UpdateInfo | null>(null)
	const [currentAppVersion, setCurrentAppVersion] = useState('')
	const [updateError, setUpdateError] = useState('')
	const [updateChecking, setUpdateChecking] = useState(false)
	const [updateChecked, setUpdateChecked] = useState(false)
	const [updateBannerDismissedVersion, setUpdateBannerDismissedVersion] = useState('')
	const [terminalAutoCwd, setTerminalAutoCwd] = useState(true)
	const [terminalFontSize, setTerminalFontSize] = useState(13)
	const [keyboardShortcuts, setKeyboardShortcuts] = useState<KeyboardShortcuts>(() => defaultKeyboardShortcuts)
	const [connectionSummaries, setConnectionSummaries] = useState<Record<number, database.ServerConnectionSummary>>({})
	const [selectedServerHistory, setSelectedServerHistory] = useState<database.ConnectionHistoryEntry[]>([])
	const [diagnosticsHistory, setDiagnosticsHistory] = useState<database.ConnectionHistoryEntry[]>([])
	const [diagnosticsLoading, setDiagnosticsLoading] = useState(false)
	const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
	const t = createTranslator(language)
	const navigateToPage = (page: AppPage) => navigate(pagePaths[page])
	const loadConnectionSummaries = async () => {
		const summaries = (await ListServerConnectionSummaries()) ?? []
		setConnectionSummaries(Object.fromEntries(summaries.map((summary) => [summary.serverId, summary])))
	}
	const loadSelectedServerHistory = async (serverId: number | null) => {
		if (!serverId) {
			setSelectedServerHistory([])
			return
		}

		setSelectedServerHistory((await ListServerConnectionHistory(serverId, 8)) ?? [])
	}
	const loadDiagnosticsHistory = async () => {
		setDiagnosticsLoading(true)
		try {
			setDiagnosticsHistory((await ListConnectionHistory(100)) ?? [])
		} finally {
			setDiagnosticsLoading(false)
		}
	}

	const {
		activeServiceTunnels,
		clearServerActiveTunnels,
		clearServerServices,
		editingServices,
		getServiceEditForm,
		getServiceForm,
		handleCancelEditService,
		handleCheckServiceHealth,
		handleCreateService,
		handleDeleteService,
		handleEditService,
		handleOpenService,
		handleSaveService,
		handleStartService,
		handleStopService,
		handleToggleServiceAutoStart,
		handleToggleServiceFavorite,
		handleUseSuggestedLocalPort,
		loadActiveServiceTunnels,
		loadServiceHealthStatuses,
		loadServices,
		loadServicesForServers,
		localPortSuggestions,
		serviceStatus,
		servicesByServer,
		serviceHealthStatus,
		serviceTunnelStatus,
		setServiceEditField,
		setServiceField,
	} = useServices({ setError })

	const {
		editingServers,
		getServerEditForm,
		handleAttachSSHKeyToServer,
		handleCancelEditServer,
		handleDelete,
		handleDetachSSHKeyFromServer,
		handleEditServer,
		handleInstallPublicKey,
		handleSaveServer,
		handleSubmit,
		handleTestConnection,
		handleToggleServerFavorite,
		installPasswordsByServer,
		loadServers,
		selectedServerId,
		serverForm,
		serverKeysByServer,
		serverSearch,
		servers,
		setInstallPasswordsByServer,
		setSelectedServerId,
		setServerEditField,
		setServerField,
		setServerSearch,
		status,
	} = useServers({
		clearServerActiveTunnels,
		clearServerServices,
		loadServicesForServers,
		setError,
	})

	const {
		dockerCandidatesByServer,
		dockerDiscoveryError,
		dockerDiscoveryLoading,
		dockerShowAdvancedByServer,
		dockerSourceFilterByServer,
		dockerUseSudoByServer,
		handleCreateDockerServices,
		handleDiscoverDockerServices,
		handleDockerCandidateFieldChange,
		handleToggleDockerCandidate,
		selectedDockerCandidateIdsByServer,
		setDockerShowAdvancedByServer,
		setDockerSourceFilterByServer,
		setDockerUseSudoByServer,
	} = useDockerDiscovery({ loadServices, setError })

	const {
		agentKeys,
		discoveredKeys,
		generateSSHKeyForm,
		keyPassphrases,
		loadAgentKeys,
		loadDiscoveredKeys,
		loadSSHKeys,
		setKeyPassphrases,
		setGenerateSSHKeyField,
		setSSHKeyField,
		sshKeyForm,
		sshKeys,
		handleAddSSHKeyToAgent,
		handleCreateSSHKey,
		handleDeleteSSHKey,
		handleGenerateSSHKey,
		handleUseDiscoveredKey,
	} = useSSHKeys({ loadServers, setError })

	useAppBootstrap({
		customTheme,
		loadActiveServiceTunnels,
		loadServiceHealthStatuses,
		loadAgentKeys,
		loadDiscoveredKeys,
		loadServers,
		loadSSHKeys,
		navigateToPage,
		setCustomTheme,
		setError,
		setExternalEditAutoUpload,
		setExternalEditor,
		setLanguage,
		setAutoCheckUpdates,
		setSettingsLoaded,
		setTerminalAutoCwd,
		setTerminalFontSize,
		setKeyboardShortcuts,
		setThemeId,
		themeId,
	})

	useEffect(() => {
		loadConnectionSummaries().catch((err) => setError(String(err)))
		loadDiagnosticsHistory().catch((err) => setError(String(err)))
		GetAppVersion().then(setCurrentAppVersion).catch(() => undefined)
	}, [])

	useEffect(() => {
		if (location.pathname !== pagePaths.settings) {
			setUpdateError('')
		}
	}, [location.pathname])

	const handleCheckForUpdates = async (manual = true) => {
		setUpdateChecking(true)
		setUpdateError('')
		try {
			const info = await CheckForUpdates()
			setUpdateInfo(info)
			setUpdateChecked(true)
			if (info.hasUpdate && info.latestVersion !== updateBannerDismissedVersion) {
				setUpdateBannerDismissedVersion('')
			}
		} catch (err) {
			setUpdateError(String(err))
			setUpdateChecked(true)
			if (manual) {
				setError(String(err))
			}
		} finally {
			setUpdateChecking(false)
		}
	}

	useEffect(() => {
		if (!settingsLoaded || !autoCheckUpdates) {
			return
		}

		handleCheckForUpdates(false)
	}, [settingsLoaded, autoCheckUpdates])

	useEffect(() => {
		loadSelectedServerHistory(selectedServerId).catch((err) => setError(String(err)))
	}, [selectedServerId])

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (matchesShortcut(event, keyboardShortcuts.commandPalette)) {
				event.preventDefault()
				setCommandPaletteOpen((current) => !current)
			}
		}

		window.addEventListener('keydown', handleKeyDown)
		return () => window.removeEventListener('keydown', handleKeyDown)
	}, [keyboardShortcuts.commandPalette])

	const buildSettings = (overrides: Partial<main.AppSettings> = {}) => new main.AppSettings({
		language,
		theme: themeId,
		customTheme,
		defaultExternalEditor: externalEditor,
		externalEditAutoUpload,
		autoCheckUpdates,
		terminalAutoCwd,
		terminalFontSize,
		keyboardShortcuts: new main.Shortcuts(keyboardShortcuts),
		...overrides,
	})

	const refreshConnectionHistory = async (serverId?: number) => {
		await loadConnectionSummaries()
		await loadSelectedServerHistory(serverId ?? selectedServerId)
		await loadDiagnosticsHistory()
	}

	const handleTestConnectionWithHistory = async (server: database.Server) => {
		await handleTestConnection(server)
		await refreshConnectionHistory(server.id)
	}

	const handleStartServiceWithHistory = async (service: database.Service) => {
		await handleStartService(service)
		await refreshConnectionHistory(service.serverId)
	}

	const handleLanguageChange = async (nextLanguage: Language) => {
		setError('')
		setLanguage(nextLanguage)
		setStoredLanguage(nextLanguage)

		try {
			await SaveSettings(buildSettings({ language: nextLanguage }))
		} catch (err) {
			setError(String(err))
		}
	}

	const handleThemeChange = async (nextThemeId: ThemePresetId) => {
		const colors = getThemeColors(nextThemeId, normalizeThemeColors(customTheme))
		setThemeId(nextThemeId)
		setStoredThemeId(nextThemeId)
		applyThemeColors(colors)

		try {
			await SaveSettings(buildSettings({ theme: nextThemeId }))
		} catch (err) {
			setError(String(err))
		}
	}

	const handleCustomThemeChange = async (colors: ThemeColors) => {
		const normalizedColors = normalizeThemeColors(colors)
		setCustomTheme(normalizedColors)
		setStoredCustomTheme(normalizedColors)

		if (themeId === 'custom') {
			applyThemeColors(normalizedColors)
		}

		try {
			await SaveSettings(buildSettings({ customTheme: normalizedColors }))
		} catch (err) {
			setError(String(err))
		}
	}

	const saveExternalEditSettings = async (editor: string, autoUpload: boolean) => {
		await SaveSettings(buildSettings({ defaultExternalEditor: editor, externalEditAutoUpload: autoUpload }))
	}

	const saveTerminalSettings = async (autoCwd: boolean, fontSize = terminalFontSize) => {
		await SaveSettings(buildSettings({ terminalAutoCwd: autoCwd, terminalFontSize: fontSize }))
	}

	const saveUpdateSettings = async (autoCheck: boolean) => {
		await SaveSettings(buildSettings({ autoCheckUpdates: autoCheck }))
	}

	const handleExternalEditorChange = async (editor: string) => {
		setExternalEditor(editor)
		setStoredExternalEditor(editor)

		try {
			await saveExternalEditSettings(editor, externalEditAutoUpload)
		} catch (err) {
			setError(String(err))
		}
	}

	const handleChooseExternalEditor = async () => {
		try {
			const editor = await SelectExternalEditorApp()
			if (editor) {
				await handleExternalEditorChange(editor)
			}
		} catch (err) {
			setError(String(err))
		}
	}

	const handleTerminalFontSizeChange = async (fontSize: number) => {
		const nextFontSize = Math.max(11, Math.min(18, fontSize))
		setTerminalFontSize(nextFontSize)

		try {
			await saveTerminalSettings(terminalAutoCwd, nextFontSize)
		} catch (err) {
			setError(String(err))
		}
	}

	const handleExternalEditAutoUploadChange = async (enabled: boolean) => {
		setExternalEditAutoUpload(enabled)

		try {
			await saveExternalEditSettings(externalEditor, enabled)
		} catch (err) {
			setError(String(err))
		}
	}

	const handleKeyboardShortcutsChange = async (shortcuts: KeyboardShortcuts) => {
		setKeyboardShortcuts(shortcuts)

		try {
			await SaveSettings(buildSettings({ keyboardShortcuts: new main.Shortcuts(shortcuts) }))
		} catch (err) {
			setError(String(err))
		}
	}

	const handleTerminalAutoCwdChange = async (enabled: boolean) => {
		setTerminalAutoCwd(enabled)

		try {
			await saveTerminalSettings(enabled)
		} catch (err) {
			setError(String(err))
		}
	}

	const handleAutoCheckUpdatesChange = async (enabled: boolean) => {
		setAutoCheckUpdates(enabled)

		try {
			await saveUpdateSettings(enabled)
		} catch (err) {
			setError(String(err))
		}
	}

	const handleClearLocalAppData = async () => {
		const confirmed = window.confirm(
			language === 'ru'
				? 'Удалить все локальные данные Portline на этом компьютере? Будут удалены серверы, туннели, история, настройки и локальное состояние интерфейса. Приватные SSH-ключи из ~/.ssh не удаляются. После очистки приложение нужно открыть заново.'
				: 'Delete all local Portline data on this computer? This removes servers, tunnels, history, settings, and local UI state. Private SSH keys in ~/.ssh are not removed. After cleanup, open the app again.',
		)
		if (!confirmed) {
			return
		}

		setError('')
		try {
			await ClearLocalAppData()
			window.localStorage.clear()
			window.sessionStorage.clear()
			window.alert(
				language === 'ru'
					? 'Локальные данные очищены. Приложение сейчас закроется.'
					: 'Local data has been cleared. The app will now close.',
			)
			Quit()
		} catch (err) {
			setError(String(err))
		}
	}

	const renderServersPage = () => (
		<ServersPage
			activeServiceTunnels={activeServiceTunnels}
			dockerCandidatesByServer={dockerCandidatesByServer}
			dockerDiscoveryError={dockerDiscoveryError}
			dockerDiscoveryLoading={dockerDiscoveryLoading}
			dockerShowAdvancedByServer={dockerShowAdvancedByServer}
			dockerSourceFilterByServer={dockerSourceFilterByServer}
			dockerUseSudoByServer={dockerUseSudoByServer}
			editingServers={editingServers}
			editingServices={editingServices}
			getServerEditForm={getServerEditForm}
			getServiceEditForm={getServiceEditForm}
			getServiceForm={getServiceForm}
			installPasswordsByServer={installPasswordsByServer}
			language={language}
			selectedDockerCandidateIdsByServer={selectedDockerCandidateIdsByServer}
			selectedServerId={selectedServerId}
			serverForm={serverForm}
			serverKeysByServer={serverKeysByServer}
			serverSearch={serverSearch}
			servers={servers}
			servicesByServer={servicesByServer}
			serviceStatus={serviceStatus}
			serviceHealthStatus={serviceHealthStatus}
			localPortSuggestions={localPortSuggestions}
			sshKeys={sshKeys}
			status={status}
			onAttachSSHKeyToServer={handleAttachSSHKeyToServer}
			onCancelEditServer={handleCancelEditServer}
			onCancelEditService={handleCancelEditService}
			onCreateDockerServices={handleCreateDockerServices}
			onCreateService={handleCreateService}
			onCheckServiceHealth={handleCheckServiceHealth}
			onDelete={handleDelete}
			onDeleteService={handleDeleteService}
			onDiscoverDockerServices={handleDiscoverDockerServices}
			onDetachSSHKeyFromServer={handleDetachSSHKeyFromServer}
			onDockerCandidateFieldChange={handleDockerCandidateFieldChange}
			onDockerShowAdvancedChange={(serverId, value) =>
				setDockerShowAdvancedByServer((prev) => ({
					...prev,
					[serverId]: value,
				}))
			}
			onDockerSourceFilterChange={(serverId, value) =>
				setDockerSourceFilterByServer((prev) => ({
					...prev,
					[serverId]: value,
				}))
			}
			onDockerUseSudoChange={(serverId, value) =>
				setDockerUseSudoByServer((prev) => ({
					...prev,
					[serverId]: value,
				}))
			}
			onEditServer={handleEditServer}
			onEditService={handleEditService}
			onInstallPasswordChange={(serverId, value) =>
				setInstallPasswordsByServer((prev) => ({
					...prev,
					[serverId]: value,
				}))
			}
			onInstallPublicKey={handleInstallPublicKey}
			onNavigateImport={() => navigateToPage('import')}
			onNavigateKeys={() => navigateToPage('keys')}
			onOpenFiles={(server) => navigate(`${pagePaths.files}?serverId=${server.id}`)}
			onOpenTerminal={(server) => navigate(`${pagePaths.files}?serverId=${server.id}&terminal=1`)}
			onOpenService={handleOpenService}
			onSaveServer={handleSaveServer}
			onSaveService={handleSaveService}
			onUseSuggestedLocalPort={handleUseSuggestedLocalPort}
			onSearchChange={setServerSearch}
			onSelectServer={setSelectedServerId}
			onServerEditFieldChange={setServerEditField}
			onServerFieldChange={setServerField}
			onServiceEditFieldChange={setServiceEditField}
			onServiceFieldChange={setServiceField}
			onStartService={handleStartServiceWithHistory}
			onToggleServiceAutoStart={handleToggleServiceAutoStart}
			onStopService={handleStopService}
			onSubmitServer={handleSubmit}
			onTestConnection={handleTestConnectionWithHistory}
			onToggleDockerCandidate={handleToggleDockerCandidate}
			onToggleServerFavorite={handleToggleServerFavorite}
			onToggleServiceFavorite={handleToggleServiceFavorite}
			t={t}
		/>
	)

	return (
		<Routes>
			<Route
				path="*"
				element={
					<AppShell
						language={language}
						serverCount={servers.length}
					>
						<CommandPalette
							activeServiceTunnels={activeServiceTunnels}
							language={language}
							open={commandPaletteOpen}
							servers={servers}
							servicesByServer={servicesByServer}
							onClose={() => setCommandPaletteOpen(false)}
							onNavigate={navigateToPage}
							onOpenFiles={(server) => navigate(`${pagePaths.files}?serverId=${server.id}`)}
							onOpenService={handleOpenService}
							onSelectServer={setSelectedServerId}
							onStartService={handleStartServiceWithHistory}
							onStopService={handleStopService}
							onTestServer={handleTestConnectionWithHistory}
						/>
						{error && (
							<ErrorBanner
								{...getFriendlyError(error, language)}
								raw={error}
								language={language}
								floating
								onDismiss={() => setError('')}
							/>
						)}
						{updateInfo?.hasUpdate && updateInfo.latestVersion !== updateBannerDismissedVersion && (
							<UpdateBanner
								info={updateInfo}
								language={language}
								offsetForError={Boolean(error)}
								onDismiss={() => setUpdateBannerDismissedVersion(updateInfo.latestVersion)}
								onDownload={() => OpenUpdateDownloadPage().catch((err) => setError(String(err)))}
							/>
						)}
						<Routes>
							<Route path="/" element={<Navigate to={pagePaths.dashboard} replace />} />
							<Route path={setupPath} element={<Navigate to={pagePaths.dashboard} replace />} />
							<Route
								path={pagePaths.dashboard}
								element={
									<DashboardPage
										activeServiceTunnels={activeServiceTunnels}
										diagnosticsHistory={diagnosticsHistory}
										language={language}
										servers={servers}
										servicesByServer={servicesByServer}
										serviceHealthStatus={serviceHealthStatus}
										onNavigate={navigateToPage}
										onOpenFiles={(server) => navigate(`${pagePaths.files}?serverId=${server.id}`)}
										onOpenService={handleOpenService}
										onStartService={handleStartServiceWithHistory}
									/>
								}
							/>
							<Route path={pagePaths.servers} element={renderServersPage()} />
							<Route
								path={pagePaths.files}
								element={
									<FilesPage
										activeServerId={activeSFTPServerId}
										externalEditAutoUpload={externalEditAutoUpload}
										externalEditor={externalEditor}
										keyboardShortcuts={keyboardShortcuts}
										initialTerminalOpen={initialTerminalOpen}
										language={language}
										servers={servers}
										terminalAutoCwd={terminalAutoCwd}
										terminalFontSize={terminalFontSize}
										onOpenKeys={() => navigateToPage('keys')}
										onOpenServers={() => navigateToPage('servers')}
										onActiveServerChange={setActiveSFTPServerId}
										onTerminalOpened={clearTerminalQuery}
									/>
								}
							/>
							<Route
								path={pagePaths.tunnels}
								element={
									<TunnelsPage
										activeServiceTunnels={activeServiceTunnels}
										language={language}
										servers={servers}
										servicesByServer={servicesByServer}
										serviceStatus={serviceStatus}
										serviceHealthStatus={serviceHealthStatus}
										serviceTunnelStatus={serviceTunnelStatus}
										localPortSuggestions={localPortSuggestions}
										onOpenServers={() => navigateToPage('servers')}
										onCheckServiceHealth={handleCheckServiceHealth}
										onOpenService={handleOpenService}
										onStartService={handleStartServiceWithHistory}
										onStopService={handleStopService}
										onToggleServiceAutoStart={handleToggleServiceAutoStart}
										onToggleServiceFavorite={handleToggleServiceFavorite}
										onUseSuggestedLocalPort={handleUseSuggestedLocalPort}
									/>
								}
							/>
							<Route
								path={pagePaths.diagnostics}
								element={
									<DiagnosticsPage
										history={diagnosticsHistory}
										language={language}
										loading={diagnosticsLoading}
										onRefresh={() => loadDiagnosticsHistory().catch((err) => setError(String(err)))}
									/>
								}
							/>
							<Route
								path={pagePaths.keys}
								element={
									<KeysPage
										keys={sshKeys}
										agentKeys={agentKeys}
										discoveredKeys={discoveredKeys}
										form={sshKeyForm}
										generateForm={generateSSHKeyForm}
										language={language}
										passphrasesByKey={keyPassphrases}
										onAddToAgent={handleAddSSHKeyToAgent}
										onCreateKey={handleCreateSSHKey}
										onDeleteKey={handleDeleteSSHKey}
										onDiscoverKeys={() => loadDiscoveredKeys().catch((err) => setError(String(err)))}
										onFieldChange={setSSHKeyField}
										onGenerateFieldChange={setGenerateSSHKeyField}
										onGenerateKey={handleGenerateSSHKey}
										onPassphraseChange={(keyId, value) =>
											setKeyPassphrases((prev) => ({
												...prev,
												[keyId]: value,
											}))
										}
										onUseDiscoveredKey={handleUseDiscoveredKey}
										t={t}
									/>
								}
							/>
							<Route
								path={pagePaths.import}
								element={
									<ImportPage
										language={language}
										servers={servers}
										onImported={async () => {
											await loadServers()
											await loadActiveServiceTunnels()
										}}
										onError={setError}
										t={t}
									/>
								}
							/>
							<Route path={pagePaths.help} element={<HelpPage language={language} onNavigate={navigateToPage} />} />
							<Route
								path={pagePaths.settings}
								element={
									<SettingsPage
										autoCheckUpdates={autoCheckUpdates}
										customTheme={customTheme}
										externalEditAutoUpload={externalEditAutoUpload}
										externalEditor={externalEditor}
										keyboardShortcuts={keyboardShortcuts}
										language={language}
										terminalAutoCwd={terminalAutoCwd}
										terminalFontSize={terminalFontSize}
										themeId={themeId}
										updateChecked={updateChecked}
										updateChecking={updateChecking}
										updateError={updateError}
										updateInfo={updateInfo}
										currentAppVersion={currentAppVersion}
										onAutoCheckUpdatesChange={handleAutoCheckUpdatesChange}
										onCheckForUpdates={() => handleCheckForUpdates(true)}
										onCustomThemeChange={handleCustomThemeChange}
										onExternalEditAutoUploadChange={handleExternalEditAutoUploadChange}
										onExternalEditorChange={handleExternalEditorChange}
										onChooseExternalEditor={handleChooseExternalEditor}
										onLanguageChange={handleLanguageChange}
										onKeyboardShortcutsChange={handleKeyboardShortcutsChange}
										onClearLocalAppData={handleClearLocalAppData}
										onOpenUpdateDownloadPage={() => OpenUpdateDownloadPage().catch((err) => setError(String(err)))}
										onRestartSetup={openSetup}
										onTerminalAutoCwdChange={handleTerminalAutoCwdChange}
										onTerminalFontSizeChange={handleTerminalFontSizeChange}
										onThemeChange={handleThemeChange}
										t={t}
									/>
								}
							/>
							<Route path="*" element={<Navigate to={pagePaths.servers} replace />} />
						</Routes>
						<OnboardingDialog
							open={setupOpen}
							language={language}
							themeId={themeId}
							serversCount={servers.length}
							keysCount={sshKeys.length}
							agentKeysCount={agentKeys.length}
							onClose={completeSetup}
							onLanguageChange={handleLanguageChange}
							onNavigate={navigateFromSetup}
							onThemeChange={handleThemeChange}
						/>
					</AppShell>
				}
			/>
		</Routes>
	)
}

export default App
