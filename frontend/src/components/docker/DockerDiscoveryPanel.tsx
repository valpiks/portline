import { HardDrive, Plus, RefreshCw } from 'lucide-react'
import { client, database } from '../../../wailsjs/go/models'
import { Language, Translator } from '../../i18n/translations'
import { DockerCandidateCard } from './DockerCandidateCard'

export type DockerSourceFilter = 'all' | 'published' | 'exposed' | 'traefik' | 'not-added'

type DockerDiscoveryPanelProps = {
	server: database.Server
	candidates: client.DockerServiceCandidate[]
	selectedCandidateIds: string[]
	isDiscovering: boolean
	error?: string
	useSudo: boolean
	sourceFilter: DockerSourceFilter
	showAdvanced: boolean
	language: Language
	onCreateSelected: (server: database.Server) => void
	onDiscover: (server: database.Server) => void
	onFieldChange: (
		serverId: number,
		candidateId: string,
		field: 'name' | 'type' | 'localPort' | 'remoteHost' | 'remotePort',
		value: string,
	) => void
	onShowAdvancedChange: (serverId: number, value: boolean) => void
	onSourceFilterChange: (serverId: number, value: DockerSourceFilter) => void
	onToggleCandidate: (serverId: number, candidateId: string) => void
	onUseSudoChange: (serverId: number, value: boolean) => void
	t: Translator
}

const copy = {
	en: {
		title: 'Docker discovery',
		subtitle: 'Find Docker services on this server and create SSH tunnels from them.',
		scan: 'Discover Docker services',
		scanning: 'Scanning...',
		empty: 'No Docker service candidates found.',
		hidden: 'No candidates match current filters.',
		found: 'Discovered services',
		addSelected: 'Add selected',
		useSudo: 'Use sudo',
		showAdvanced: 'Show advanced',
		filter: 'Filter',
		all: 'All',
		published: 'Published',
		exposed: 'Exposed',
		traefik: 'Traefik',
		notAdded: 'Not added',
	},
	ru: {
		title: 'Docker discovery',
		subtitle: 'Найти Docker-сервисы на сервере и создать из них SSH-туннели.',
		scan: 'Найти Docker-сервисы',
		scanning: 'Поиск...',
		empty: 'Кандидаты Docker-сервисов не найдены.',
		hidden: 'Под текущие фильтры ничего не подходит.',
		found: 'Найденные сервисы',
		addSelected: 'Добавить выбранные',
		useSudo: 'Использовать sudo',
		showAdvanced: 'Показывать расширенные',
		filter: 'Фильтр',
		all: 'Все',
		published: 'Опубликованные',
		exposed: 'Внутренние',
		traefik: 'Traefik',
		notAdded: 'Не добавленые',
	},
}

const filterOptions: Array<{ value: DockerSourceFilter; labelKey: keyof typeof copy.en }> = [
	{ value: 'all', labelKey: 'all' },
	{ value: 'published', labelKey: 'published' },
	{ value: 'exposed', labelKey: 'exposed' },
	{ value: 'traefik', labelKey: 'traefik' },
	{ value: 'not-added', labelKey: 'notAdded' },
]

export function DockerDiscoveryPanel({
	server,
	candidates,
	selectedCandidateIds,
	isDiscovering,
	error = '',
	useSudo,
	sourceFilter,
	showAdvanced,
	language,
	onCreateSelected,
	onDiscover,
	onFieldChange,
	onShowAdvancedChange,
	onSourceFilterChange,
	onToggleCandidate,
	onUseSudoChange,
	t,
}: DockerDiscoveryPanelProps) {
	const text = copy[language]
	const visibleCandidates = candidates.filter((candidate) => {
		const source = candidate.source || (candidate.published ? 'published' : 'exposed')
		const riskLevel = candidate.riskLevel || (candidate.published ? 'safe' : 'advanced')

		if (!showAdvanced && riskLevel === 'advanced') {
			return false
		}
		if (sourceFilter === 'not-added') {
			return !candidate.alreadyExists
		}
		if (sourceFilter !== 'all') {
			return source === sourceFilter
		}
		return true
	})

	return (
		<div className="grid gap-3 rounded-md border border-stone-200 bg-white p-4">
			<div className="grid min-w-0 gap-3 2xl:grid-cols-[minmax(0,1fr)_auto] 2xl:items-start">
				<div className="min-w-0">
					<div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
						<HardDrive size={16} />
						{text.title}
					</div>
					<p className="mt-1 max-w-2xl break-words text-sm leading-5 text-stone-500">{text.subtitle}</p>
				</div>

				<div className="flex min-w-0 flex-wrap items-center gap-2">
					<label className="inline-flex h-9 items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700">
						<input
							checked={useSudo}
							className="h-4 w-4 accent-[var(--theme-primary)]"
							type="checkbox"
							onChange={(event) => onUseSudoChange(server.id, event.target.checked)}
						/>
						{text.useSudo}
					</label>
					<button
						className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:text-stone-400"
						type="button"
						disabled={isDiscovering}
						onClick={() => onDiscover(server)}
					>
						<RefreshCw className={isDiscovering ? 'animate-spin' : ''} size={15} />
						{isDiscovering ? text.scanning : text.scan}
					</button>
				</div>
			</div>

			{error && (
				<div className="min-w-0 overflow-hidden break-words rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
					{error}
				</div>
			)}

			{candidates.length > 0 ? (
				<div className="grid gap-3">
					<div className="grid min-w-0 gap-3 2xl:grid-cols-[minmax(0,1fr)_auto] 2xl:items-center">
						<div className="min-w-0 text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
							{text.found}
						</div>
						<div className="flex min-w-0 flex-wrap items-center gap-2">
							<label className="inline-flex h-9 items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700">
								<input
									checked={showAdvanced}
									className="h-4 w-4 accent-[var(--theme-primary)]"
									type="checkbox"
									onChange={(event) => onShowAdvancedChange(server.id, event.target.checked)}
								/>
								{text.showAdvanced}
							</label>
							<label className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-stone-700">
								{text.filter}
								<select
									className="theme-focus-ring h-9 rounded-md border border-stone-300 bg-white px-2 text-sm text-slate-950 outline-none transition"
									value={sourceFilter}
									onChange={(event) => onSourceFilterChange(server.id, event.target.value as DockerSourceFilter)}
								>
									{filterOptions.map((option) => (
										<option key={option.value} value={option.value}>
											{text[option.labelKey]}
										</option>
									))}
								</select>
							</label>
						</div>
					</div>

					{visibleCandidates.length > 0 ? (
						<div className="grid gap-2">
							{visibleCandidates.map((candidate) => (
								<DockerCandidateCard
									key={candidate.id}
									candidate={candidate}
									selected={selectedCandidateIds.includes(candidate.id)}
									onToggle={() => onToggleCandidate(server.id, candidate.id)}
									onFieldChange={(field, value) => onFieldChange(server.id, candidate.id, field, value)}
									language={language}
									t={t}
								/>
							))}
						</div>
					) : (
						<div className="rounded-md border border-dashed border-stone-300 bg-[#fbfaf7] px-3 py-3 text-sm text-stone-500">
							{text.hidden}
						</div>
					)}

					<button
						className="theme-primary-button inline-flex h-10 w-full items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:bg-stone-300 sm:w-auto"
						type="button"
						disabled={selectedCandidateIds.length === 0}
						onClick={() => onCreateSelected(server)}
					>
						<Plus size={16} strokeWidth={2.4} />
						{text.addSelected}
					</button>
				</div>
			) : (
				!isDiscovering && (
					<div className="rounded-md border border-dashed border-stone-300 bg-[#fbfaf7] px-3 py-3 text-sm text-stone-500">
						{text.empty}
					</div>
				)
			)}
		</div>
	)
}
