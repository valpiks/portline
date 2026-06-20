import {
	ArrowLeft,
	ArrowRight,
	CheckCircle2,
	Circle,
	Database,
	FileText,
	FolderOpen,
	Import,
	KeyRound,
	Languages,
	Network,
	Palette,
	Play,
	Server,
	ShieldCheck,
	Sparkles,
	X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Language } from "../../i18n/translations";
import { ThemePresetId, themePresets } from "../../theme/theme";
import { AppPage } from "../layout/AppShell";

type OnboardingDialogProps = {
	open: boolean;
	language: Language;
	themeId: ThemePresetId;
	serversCount: number;
	keysCount: number;
	agentKeysCount: number;
	onClose: () => void;
	onLanguageChange: (language: Language) => void;
	onNavigate: (page: AppPage) => void;
	onThemeChange: (themeId: ThemePresetId) => void;
};

type StepId = "welcome" | "keys" | "server" | "test" | "services";

type StepAction = {
	label: string;
	page: AppPage;
};

type StepCard = {
	title: string;
	description: string;
	icon: JSX.Element;
	done?: boolean;
};

type OnboardingStep = {
	id: StepId;
	title: string;
	subtitle: string;
	eyebrow: string;
	icon: JSX.Element;
	cards?: StepCard[];
	checklist?: StepCard[];
	primaryAction?: StepAction;
	secondaryAction?: StepAction;
};

type StatusChipProps = {
	done?: boolean;
	readyLabel: string;
	todoLabel: string;
};

function StatusChip({ done, readyLabel, todoLabel }: StatusChipProps) {
	return (
		<span
			className={`inline-flex min-h-6 max-w-full items-center justify-center rounded-md px-2 py-1 text-center text-xs font-semibold leading-4 ${
				done ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"
			}`}
		>
			{done ? readyLabel : todoLabel}
		</span>
	);
}

export function OnboardingDialog({
	open,
	language,
	themeId,
	serversCount,
	keysCount,
	agentKeysCount,
	onClose,
	onLanguageChange,
	onNavigate,
	onThemeChange,
}: OnboardingDialogProps) {
	const [stepIndex, setStepIndex] = useState(0);
	const [minimized, setMinimized] = useState(false);
	const isRussian = language === "ru";
	const hasKeys = keysCount > 0;
	const hasAgentKeys = agentKeysCount > 0;
	const hasServers = serversCount > 0;
	const completedCount = Number(hasKeys) + Number(hasAgentKeys) + Number(hasServers);
	const setupPercent = Math.round((completedCount / 3) * 100);
	const resetState = () => {
		setStepIndex(0);
		setMinimized(false);
	};
	const closeAndReset = () => {
		resetState();
		onClose();
	};

	useEffect(() => {
		if (open) {
			resetState();
		}
	}, [open]);

	const ui = isRussian
		? {
				back: "Назад",
				next: "Дальше",
				finish: "Готово",
				skip: "Пропустить",
				ready: "Готово",
				todo: "Нужно сделать",
				step: "Шаг",
				progress: "Текущий прогресс",
				summary: `${serversCount} серверов, ${keysCount} SSH-ключей, ${agentKeysCount} в agent`,
				keys: "Ключи",
				servers: "Сервера",
				tunnelPath: ["Ваш компьютер", "SSH-сервер", "Удаленный сервис"],
				languageTitle: "Язык интерфейса",
				themeTitle: "Цветовая схема",
				enterApp: "Открыть приложение",
				backToSetup: "Вернуться к onboarding",
				viewingPage: "Шаг открыт в приложении",
			}
		: {
				back: "Back",
				next: "Next",
				finish: "Done",
				skip: "Skip",
				ready: "Ready",
				todo: "To do",
				step: "Step",
				progress: "Current progress",
				summary: `${serversCount} servers, ${keysCount} SSH keys, ${agentKeysCount} in agent`,
				keys: "Keys",
				servers: "Servers",
				tunnelPath: ["Your computer", "SSH server", "Remote service"],
				languageTitle: "Interface language",
				themeTitle: "Color scheme",
				enterApp: "Open app",
				backToSetup: "Back to onboarding",
				viewingPage: "Step is open in the app",
			};

	const steps = useMemo<OnboardingStep[]>(() => {
		if (isRussian) {
			return [
				{
					id: "welcome",
					eyebrow: "Быстрый старт",
					title: "Настройте рабочее SSH-пространство",
					subtitle:
						"За несколько шагов подготовьте ключи, добавьте сервер и поймите, где запускать туннели и открывать файлы.",
					icon: <Sparkles size={24} />,
					cards: [
						{
							title: "Сервера",
							description: "Сохраненные SSH-хосты, проверка доступа и быстрые действия.",
							icon: <Server size={18} />,
							done: hasServers,
						},
						{
							title: "SSH-ключи",
							description: "Создание, импорт, привязка к серверам и загрузка в ssh-agent.",
							icon: <KeyRound size={18} />,
							done: hasKeys,
						},
						{
							title: "Туннели",
							description: "Запуск HTTP, database и TCP-сервисов через SSH одной кнопкой.",
							icon: <Network size={18} />,
						},
						{
							title: "Файлы",
							description: "SFTP, просмотр директорий и редактирование удаленных файлов.",
							icon: <FolderOpen size={18} />,
						},
					],
				},
				{
					id: "keys",
					eyebrow: "Авторизация",
					title: hasKeys ? "SSH-ключи уже добавлены" : "Добавьте или найдите SSH-ключ",
					subtitle: hasKeys
						? `В приложении уже сохранено ключей: ${keysCount}. Можно переходить к серверу.`
						: "Ключ нужен для Test SSH, SFTP и запуска туннелей. Можно создать новый, добавить существующий или просканировать локальные ключи.",
					icon: <KeyRound size={24} />,
					checklist: [
						{
							title: "Сохраненный ключ",
							description: hasKeys
								? `${keysCount} ключей в приложении`
								: "Откройте SSH-ключи и добавьте ключ",
							icon: hasKeys ? <CheckCircle2 size={18} /> : <Circle size={18} />,
							done: hasKeys,
						},
						{
							title: "ssh-agent",
							description: hasAgentKeys
								? `${agentKeysCount} ключей сейчас доступны agent`
								: "После добавления ключ можно загрузить в agent прямо из приложения.",
							icon: hasAgentKeys ? <CheckCircle2 size={18} /> : <ShieldCheck size={18} />,
							done: hasAgentKeys,
						},
					],
					primaryAction: {
						label: "Открыть SSH-ключи",
						page: "keys",
					},
				},
				{
					id: "server",
					eyebrow: "Первый хост",
					title: hasServers ? "Сервер уже добавлен" : "Добавьте первый сервер",
					subtitle: hasServers
						? `В приложении уже сохранено серверов: ${serversCount}. Можно проверить подключение.`
						: "Добавьте сервер вручную или импортируйте существующий SSH config. Потом сервер появится в списке слева.",
					icon: <Server size={24} />,
					cards: [
						{
							title: "Добавить вручную",
							description: "Подходит, если у вас есть host, port и username.",
							icon: <Server size={18} />,
						},
						{
							title: "Импорт config",
							description: "Удобно, если сервера уже описаны в ~/.ssh/config.",
							icon: <Import size={18} />,
						},
					],
					primaryAction: {
						label: "К серверам",
						page: "servers",
					},
					secondaryAction: {
						label: "Импорт config",
						page: "import",
					},
				},
				{
					id: "test",
					eyebrow: "Проверка",
					title: "Запустите Test SSH",
					subtitle:
						"Проверка покажет, доступен ли сервер и проходит ли авторизация. Если будет ошибка, приложение покажет понятную подсказку.",
					icon: <ShieldCheck size={24} />,
					checklist: [
						{
							title: "Сервер сохранен",
							description: hasServers
								? `${serversCount} серверов в приложении`
								: "Сначала добавьте сервер",
							icon: hasServers ? <CheckCircle2 size={18} /> : <Circle size={18} />,
							done: hasServers,
						},
						{
							title: "Ключ подготовлен",
							description:
								hasKeys && hasAgentKeys
									? "Ключ сохранен и доступен ssh-agent"
									: "Добавьте ключ и загрузите его в agent",
							icon: hasKeys && hasAgentKeys ? <CheckCircle2 size={18} /> : <Circle size={18} />,
							done: hasKeys && hasAgentKeys,
						},
						{
							title: "Test SSH",
							description: "Кнопка находится в карточке выбранного сервера.",
							icon: <Play size={18} />,
						},
					],
					primaryAction: {
						label: "К серверам",
						page: "servers",
					},
				},
				{
					id: "services",
					eyebrow: "Рабочий сценарий",
					title: "Добавьте сервисы и запускайте туннели",
					subtitle:
						"После успешного SSH можно сохранять сервисы: HTTP, PostgreSQL, MySQL, Redis, TCP. Для Docker-серверов можно найти сервисы автоматически.",
					icon: <Network size={24} />,
					cards: [
						{
							title: "Сохраненный сервис",
							description: "Описывает local port, remote host и remote port.",
							icon: <Database size={18} />,
						},
						{
							title: "Запуск туннеля",
							description: "Start открывает локальный порт, Open открывает HTTP-сервис.",
							icon: <Play size={18} />,
						},
						{
							title: "Файлы рядом",
							description: "Из карточки сервера можно перейти в SFTP.",
							icon: <FileText size={18} />,
						},
						{
							title: "Если что-то не работает",
							description: "Откройте Помощь или Диагностику: там видны последние ошибки подключения.",
							icon: <ShieldCheck size={18} />,
						},
					],
					primaryAction: {
						label: "К серверам",
						page: "servers",
					},
				},
			];
		}

		return [
			{
				id: "welcome",
				eyebrow: "Quick start",
				title: "Set up your SSH workspace",
				subtitle: "Prepare keys, add a server, and learn where to open files and start tunnels.",
				icon: <Sparkles size={24} />,
				cards: [
					{
						title: "Servers",
						description: "Saved SSH hosts, access checks, and quick actions.",
						icon: <Server size={18} />,
						done: hasServers,
					},
					{
						title: "SSH keys",
						description: "Create, import, attach to servers, and load into ssh-agent.",
						icon: <KeyRound size={18} />,
						done: hasKeys,
					},
					{
						title: "Tunnels",
						description: "Start HTTP, database, and TCP services through SSH.",
						icon: <Network size={18} />,
					},
					{
						title: "Files",
						description: "Browse directories and edit remote files with SFTP.",
						icon: <FolderOpen size={18} />,
					},
				],
			},
			{
				id: "keys",
				eyebrow: "Authentication",
				title: hasKeys ? "SSH keys are ready" : "Add or discover an SSH key",
				subtitle: hasKeys
					? `${keysCount} keys are already saved. You can move to server setup.`
					: "A key is used for Test SSH, SFTP, and tunnels. Create a new one, add an existing one, or scan local keys.",
				icon: <KeyRound size={24} />,
				checklist: [
					{
						title: "Saved key",
						description: hasKeys ? `${keysCount} keys in the app` : "Open SSH Keys and add a key",
						icon: hasKeys ? <CheckCircle2 size={18} /> : <Circle size={18} />,
						done: hasKeys,
					},
					{
						title: "ssh-agent",
						description: hasAgentKeys
							? `${agentKeysCount} keys are currently available to agent`
							: "After saving a key, load it into agent from the app.",
						icon: hasAgentKeys ? <CheckCircle2 size={18} /> : <ShieldCheck size={18} />,
						done: hasAgentKeys,
					},
				],
				primaryAction: {
					label: "Open SSH Keys",
					page: "keys",
				},
			},
			{
				id: "server",
				eyebrow: "First host",
				title: hasServers ? "A server is already saved" : "Add your first server",
				subtitle: hasServers
					? `${serversCount} servers are already saved. You can test the connection.`
					: "Add a server manually or import an existing SSH config. It will appear in the left server list.",
				icon: <Server size={24} />,
				cards: [
					{
						title: "Add manually",
						description: "Use this if you know host, port, and username.",
						icon: <Server size={18} />,
					},
					{
						title: "Import config",
						description: "Use this if your hosts already exist in ~/.ssh/config.",
						icon: <Import size={18} />,
					},
				],
				primaryAction: {
					label: "Open Servers",
					page: "servers",
				},
				secondaryAction: {
					label: "Import config",
					page: "import",
				},
			},
			{
				id: "test",
				eyebrow: "Check",
				title: "Run Test SSH",
				subtitle:
					"The check confirms that the server is reachable and authentication works. If it fails, the app shows a clearer error.",
				icon: <ShieldCheck size={24} />,
				checklist: [
					{
						title: "Server saved",
						description: hasServers ? `${serversCount} servers in the app` : "Add a server first",
						icon: hasServers ? <CheckCircle2 size={18} /> : <Circle size={18} />,
						done: hasServers,
					},
					{
						title: "Key prepared",
						description:
							hasKeys && hasAgentKeys
								? "A key is saved and available to ssh-agent"
								: "Add a key and load it into agent",
						icon: hasKeys && hasAgentKeys ? <CheckCircle2 size={18} /> : <Circle size={18} />,
						done: hasKeys && hasAgentKeys,
					},
					{
						title: "Test SSH",
						description: "The button is in the selected server card.",
						icon: <Play size={18} />,
					},
				],
				primaryAction: {
					label: "Open Servers",
					page: "servers",
				},
			},
			{
				id: "services",
				eyebrow: "Workflow",
				title: "Add services and start tunnels",
				subtitle:
					"After SSH works, save services like HTTP, PostgreSQL, MySQL, Redis, or TCP. Docker services can be discovered automatically.",
				icon: <Network size={24} />,
				cards: [
					{
						title: "Saved service",
						description: "Stores local port, remote host, and remote port.",
						icon: <Database size={18} />,
					},
					{
						title: "Start tunnel",
						description: "Start opens the local port. Open launches HTTP services.",
						icon: <Play size={18} />,
					},
					{
						title: "Files nearby",
						description: "Open SFTP from the server card.",
						icon: <FileText size={18} />,
					},
					{
						title: "When something fails",
						description: "Open Help or Diagnostics to inspect the latest connection errors.",
						icon: <ShieldCheck size={18} />,
					},
				],
				primaryAction: {
					label: "Open Servers",
					page: "servers",
				},
			},
		];
	}, [agentKeysCount, hasAgentKeys, hasKeys, hasServers, isRussian, keysCount, serversCount]);

	if (!open) {
		return null;
	}

	const step = steps[stepIndex] ?? steps[0];
	const isFirst = stepIndex === 0;
	const isLast = stepIndex === steps.length - 1;
	const goToPage = (page: AppPage) => {
		onNavigate(page);
		setMinimized(true);
	};
	const runStepAction = (action?: StepAction) => {
		if (action) {
			goToPage(action.page);
		}
	};
	const next = () => {
		if (isLast) {
			closeAndReset();
			return;
		}
		setMinimized(false);
		setStepIndex((current) => Math.min(steps.length - 1, current + 1));
	};
	const previous = () => {
		setMinimized(false);
		setStepIndex((current) => Math.max(0, current - 1));
	};
	const renderCards = (cards: StepCard[]) => (
		<div className="grid gap-3 sm:grid-cols-2">
			{cards.map((card) => (
				<div
					key={card.title}
					className="grid min-w-0 gap-3 rounded-md border border-stone-200 bg-[#fbfaf7] p-4"
				>
					<div className="flex min-w-0 items-start justify-between gap-3">
						<div className="flex min-w-0 gap-3">
							<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
								{card.icon}
							</div>
							<div className="min-w-0">
								<h3 className="break-words text-sm font-semibold text-stone-950">{card.title}</h3>
								<p className="mt-1 break-words text-sm leading-5 text-stone-500">{card.description}</p>
							</div>
						</div>
						{typeof card.done === "boolean" && (
							<StatusChip done={card.done} readyLabel={ui.ready} todoLabel={ui.todo} />
						)}
					</div>
				</div>
			))}
		</div>
	);
	const renderChecklist = (items: StepCard[]) => (
		<div className="grid gap-2">
			{items.map((item) => (
				<div
					key={item.title}
					className="flex min-w-0 items-start gap-3 rounded-md border border-stone-200 bg-[#fbfaf7] p-3"
				>
					<div
						className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
							item.done ? "bg-emerald-50 text-emerald-700" : "bg-white text-stone-500"
						}`}
					>
						{item.icon}
					</div>
					<div className="min-w-0 flex-1">
						<div className="flex flex-wrap items-center gap-2">
							<h3 className="break-words text-sm font-semibold text-stone-950">{item.title}</h3>
							{typeof item.done === "boolean" && (
								<StatusChip done={item.done} readyLabel={ui.ready} todoLabel={ui.todo} />
							)}
						</div>
						<p className="mt-1 break-words text-sm leading-5 text-stone-500">{item.description}</p>
					</div>
				</div>
			))}
		</div>
	);
	const renderPersonalization = () => (
		<div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
			<section className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
				<div className="flex items-center gap-3">
					<div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
						<Languages size={18} />
					</div>
					<div>
						<h3 className="text-sm font-semibold text-stone-950">{ui.languageTitle}</h3>
					</div>
				</div>
				<div className="grid grid-cols-2 gap-2">
					{[
						{ id: "ru" as const, label: "Русский" },
						{ id: "en" as const, label: "English" },
					].map((item) => (
						<button
							key={item.id}
							className={`h-10 rounded-md border px-3 text-sm font-semibold transition ${
								language === item.id
									? "border-[var(--theme-primary)] bg-[var(--theme-primary-soft)] text-[var(--theme-primary-hover)]"
									: "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
							}`}
							type="button"
							onClick={() => onLanguageChange(item.id)}
						>
							{item.label}
						</button>
					))}
				</div>
			</section>

			<section className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
				<div className="flex items-center gap-3">
					<div className="flex h-9 w-9 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
						<Palette size={18} />
					</div>
					<div>
						<h3 className="text-sm font-semibold text-stone-950">{ui.themeTitle}</h3>
					</div>
				</div>
				<div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
					{themePresets.map((preset) => (
						<button
							key={preset.id}
							className={`grid gap-2 rounded-md border p-3 text-left transition ${
								themeId === preset.id
									? "border-[var(--theme-primary)] bg-[var(--theme-primary-soft)]"
									: "border-stone-200 bg-white hover:bg-stone-50"
							}`}
							type="button"
							onClick={() => onThemeChange(preset.id)}
						>
							<span className="text-sm font-semibold text-stone-900">{preset.name}</span>
							<span className="flex gap-1.5">
								<span
									className="h-5 w-5 rounded-full border border-black/10"
									style={{ backgroundColor: preset.colors.shellBg }}
								/>
								<span
									className="h-5 w-5 rounded-full border border-black/10"
									style={{ backgroundColor: preset.colors.primary }}
								/>
								<span
									className="h-5 w-5 rounded-full border border-black/10"
									style={{ backgroundColor: preset.colors.primarySoft }}
								/>
								<span
									className="h-5 w-5 rounded-full border border-black/10"
									style={{ backgroundColor: preset.colors.appBg }}
								/>
							</span>
						</button>
					))}
				</div>
			</section>
		</div>
	);

	if (minimized) {
		return (
			<div className="fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-4 sm:w-[420px]">
				<div className="rounded-lg border border-stone-200 bg-white p-3 shadow-2xl">
					<div className="grid gap-3">
						<div className="flex min-w-0 items-start gap-3">
							<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
								{step.icon}
							</div>
							<div className="min-w-0 flex-1">
								<div className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
									{ui.viewingPage}
								</div>
								<div className="mt-0.5 truncate text-sm font-semibold text-stone-950">{step.title}</div>
								<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-200">
									<div
										className="h-full bg-[var(--theme-primary)] transition-all"
										style={{ width: `${Math.round(((stepIndex + 1) / steps.length) * 100)}%` }}
									/>
								</div>
							</div>
							<button
								className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
								type="button"
								onClick={closeAndReset}
								aria-label={ui.finish}
							>
								<X size={16} />
							</button>
						</div>

						<div className="flex flex-wrap justify-end gap-2">
							<button
								className="inline-flex h-9 items-center rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
								type="button"
								onClick={() => setMinimized(false)}
							>
								{ui.backToSetup}
							</button>
							<button
								className="theme-primary-button inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-semibold transition"
								type="button"
								onClick={next}
							>
								{isLast ? ui.finish : ui.next}
								{!isLast && <ArrowRight size={14} />}
							</button>
						</div>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div
			className="fixed inset-0 z-50 overflow-y-auto"
			style={{
				backgroundColor: "var(--theme-app-bg)",
				backgroundImage:
					"radial-gradient(circle at 18% 12%, color-mix(in srgb, var(--theme-primary-soft) 76%, transparent), transparent 34%), radial-gradient(circle at 82% 18%, color-mix(in srgb, var(--theme-primary) 16%, transparent), transparent 30%), linear-gradient(135deg, color-mix(in srgb, var(--theme-app-bg) 90%, white), var(--theme-app-bg))",
			}}
		>
			<main className="grid min-h-screen lg:grid-cols-[320px_minmax(0,1fr)]">
				<aside className="theme-shell flex min-h-[240px] flex-col justify-between border-b border-stone-800 p-5 lg:min-h-screen lg:border-b-0 lg:border-r">
					<div className="grid gap-6">
						<div className="flex items-center gap-3 rounded-md bg-white/[0.06] p-3">
							<div className="theme-shell-logo flex h-11 w-11 items-center justify-center rounded-md">
								<Network size={22} strokeWidth={2.4} />
							</div>
							<div className="min-w-0">
								<div className="truncate text-base font-semibold">Portline</div>
								<div className="theme-shell-muted text-xs font-medium">{ui.summary}</div>
							</div>
						</div>

						<div className="grid gap-2">
							{steps.map((item, index) => {
								const active = index === stepIndex;
								const complete = index < stepIndex;
								return (
									<button
										key={item.id}
										className={`grid min-w-0 grid-cols-[32px_minmax(0,1fr)] items-center gap-3 rounded-md px-3 py-3 text-left transition ${
											active
												? "theme-nav-active"
												: "theme-shell-muted hover:bg-white/[0.08] hover:text-white"
										}`}
										type="button"
										onClick={() => setStepIndex(index)}
									>
										<span
											className={`flex h-8 w-8 items-center justify-center rounded-md ${
												active
													? "bg-white/20"
													: complete
														? "bg-emerald-500/20 text-emerald-200"
														: "bg-white/[0.06]"
											}`}
										>
											{complete ? <CheckCircle2 size={16} /> : item.icon}
										</span>
										<span className="min-w-0">
											<span className="block truncate text-sm font-semibold">{item.title}</span>
											<span className="theme-shell-muted block truncate text-xs">
												{item.eyebrow}
											</span>
										</span>
									</button>
								);
							})}
						</div>
					</div>

					<button
						className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-md border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white transition hover:bg-white/[0.1]"
						type="button"
						onClick={closeAndReset}
					>
						<X size={15} />
						{ui.skip}
					</button>
				</aside>

				<section className="relative flex min-w-0 flex-col overflow-hidden">
					<div
						className="pointer-events-none absolute inset-0 opacity-70"
						style={{
							backgroundImage:
								"linear-gradient(rgba(120,113,108,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(120,113,108,0.12) 1px, transparent 1px)",
							backgroundSize: "32px 32px",
						}}
					/>
					<div className="pointer-events-none absolute right-8 top-28 hidden w-[360px] rotate-1 rounded-lg border border-stone-200 bg-white/65 p-4 shadow-sm backdrop-blur xl:block">
						<div className="mb-3 flex gap-1.5">
							<span className="h-2.5 w-2.5 rounded-full bg-red-300" />
							<span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
							<span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
						</div>
						<div className="grid gap-2 font-mono text-xs text-stone-500">
							<div>$ ssh production</div>
							<div className="text-emerald-700">connected · agent key accepted</div>
							<div>$ tunnel start admin-panel</div>
							<div className="text-[var(--theme-primary)]">127.0.0.1:18080 -&gt; 127.0.0.1:80</div>
						</div>
					</div>
					<header className="relative border-b border-stone-200 bg-white/82 px-5 py-5 backdrop-blur sm:px-7">
						<div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
							<div className="flex min-w-0 items-start gap-4">
								<div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
									{step.icon}
								</div>
								<div className="min-w-0">
									<div className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-500">
										{step.eyebrow}
									</div>
									<h1 className="mt-1 break-words text-2xl font-semibold text-stone-950 sm:text-3xl">
										{step.title}
									</h1>
									<p className="mt-2 max-w-3xl break-words text-sm leading-6 text-stone-600">
										{step.subtitle}
									</p>
								</div>
							</div>

							<div className="grid grid-cols-5 gap-2">
								{steps.map((item, index) => (
									<button
										key={item.id}
										className={`h-2 rounded-full transition ${
											index <= stepIndex ? "bg-[var(--theme-primary)]" : "bg-stone-200"
										}`}
										type="button"
										onClick={() => setStepIndex(index)}
										title={`${ui.step} ${index + 1}`}
									/>
								))}
							</div>
						</div>
					</header>

					<div className="relative mx-auto grid w-full max-w-5xl flex-1 content-start gap-5 px-5 py-6 sm:px-7">
						{step.id === "welcome" && renderPersonalization()}
						{step.cards && renderCards(step.cards)}
						{step.checklist && renderChecklist(step.checklist)}

						{step.id === "services" && (
							<div className="grid gap-2 rounded-md border border-stone-200 bg-[#fbfaf7] p-4 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center">
								<div className="rounded-md bg-white p-3 text-sm font-semibold text-stone-700">
									{ui.tunnelPath[0]}
								</div>
								<ArrowRight className="hidden text-stone-400 sm:block" size={16} />
								<div className="rounded-md bg-white p-3 text-sm font-semibold text-stone-700">
									{ui.tunnelPath[1]}
								</div>
								<ArrowRight className="hidden text-stone-400 sm:block" size={16} />
								<div className="rounded-md bg-white p-3 text-sm font-semibold text-stone-700">
									{ui.tunnelPath[2]}
								</div>
							</div>
						)}

						<div className="rounded-md border border-stone-200 bg-white p-4">
							<div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
								<div className="min-w-0">
									<div className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">
										{ui.progress}
									</div>
									<p className="mt-1 text-sm text-stone-600">{ui.summary}</p>
								</div>
								<div className="flex flex-wrap gap-2 sm:justify-end">
									<StatusChip done={hasKeys} readyLabel={ui.keys} todoLabel={ui.keys} />
									<StatusChip done={hasServers} readyLabel={ui.servers} todoLabel={ui.servers} />
								</div>
							</div>
							<div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-200">
								<div
									className="h-full bg-[var(--theme-primary)] transition-all"
									style={{ width: `${setupPercent}%` }}
								/>
							</div>
						</div>
					</div>

					<footer className="relative flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-white/90 p-5 backdrop-blur sm:px-7">
						<button
							className="inline-flex h-10 items-center gap-2 rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
							type="button"
							disabled={isFirst}
							onClick={previous}
						>
							<ArrowLeft size={15} />
							{ui.back}
						</button>

						<div className="flex flex-wrap gap-2">
							{step.secondaryAction && (
								<button
									className="inline-flex h-10 items-center rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
									type="button"
									onClick={() => runStepAction(step.secondaryAction)}
								>
									{step.secondaryAction.label}
								</button>
							)}
							{step.primaryAction && (
								<button
									className="inline-flex h-10 items-center rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
									type="button"
									onClick={() => runStepAction(step.primaryAction)}
								>
									{step.primaryAction.label}
								</button>
							)}
							<button
								className="theme-primary-button inline-flex h-10 items-center gap-2 rounded-md px-4 text-sm font-semibold transition"
								type="button"
								onClick={next}
							>
								{isLast ? ui.enterApp : ui.next}
								{!isLast && <ArrowRight size={15} />}
							</button>
						</div>
					</footer>
				</section>
			</main>
		</div>
	);
}
