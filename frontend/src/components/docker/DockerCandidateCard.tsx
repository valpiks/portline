import { AlertTriangle } from 'lucide-react'
import { client } from '../../../wailsjs/go/models'
import { Language } from '../../i18n/translations'
import { Translator } from '../../i18n/translations'
import {
  getDockerConfidenceLabel,
  getDockerReasonLabel,
  getDockerRiskLabel,
  getDockerSourceLabel,
  serviceTypeLabels,
  serviceTypes,
} from './dockerLabels'

type DockerCandidateCardProps = {
  candidate: client.DockerServiceCandidate
  selected: boolean
  onToggle: () => void
  onFieldChange: (
    field: 'name' | 'type' | 'localPort' | 'remoteHost' | 'remotePort',
    value: string,
  ) => void
  language: Language
  t: Translator
}

const inputClassName =
  'theme-focus-ring h-10 w-full rounded-md border border-stone-300 bg-white px-3 text-slate-950 outline-none transition disabled:bg-stone-100 disabled:text-stone-500'

const badgeClassName = 'rounded-md border border-stone-200 bg-white px-2 py-0.5 text-xs font-semibold text-stone-600'

export function DockerCandidateCard({
  candidate,
  selected,
  onToggle,
  onFieldChange,
  language,
  t,
}: DockerCandidateCardProps) {
  const source = candidate.source || (candidate.published ? 'published' : 'exposed')
  const riskLevel = candidate.riskLevel || (candidate.published ? 'safe' : 'advanced')
  const disabled = candidate.alreadyExists
  const route = candidate.route ? ` · ${candidate.route}` : ''
  const copy = language === 'ru'
    ? {
      alreadyAdded: 'Уже добавлен',
      warning: 'Используется IP контейнера. Он может измениться после пересоздания контейнера.',
      confidence: 'Точность',
      reason: 'Причина',
    }
    : {
      alreadyAdded: 'Already added',
      warning: 'Uses container IP. It may change after container recreate.',
      confidence: 'Confidence',
      reason: 'Reason',
    }

  return (
    <div className={`grid min-w-0 gap-3 rounded-md border p-3 ${
      disabled ? 'border-emerald-200 bg-emerald-50/40' : 'border-stone-200 bg-[#fbfaf7]'
    }`}>
      <label className="flex min-w-0 items-start gap-3">
        <input
          checked={selected}
          className="mt-1 h-5 w-5 shrink-0 accent-[var(--theme-primary)] disabled:cursor-not-allowed"
          disabled={disabled}
          type="checkbox"
          onChange={onToggle}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="break-words text-sm font-semibold text-stone-900">{candidate.containerName}</span>
            <span className={badgeClassName}>{getDockerSourceLabel(source, language)}</span>
            <span className={riskLevel === 'advanced'
              ? 'rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700'
              : 'rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700'}
            >
              {getDockerRiskLabel(riskLevel, language)}
            </span>
            {candidate.alreadyExists && (
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                {copy.alreadyAdded}
              </span>
            )}
          </span>

          <span className="mt-1 block break-all text-xs font-medium text-stone-500">
            {candidate.image}
          </span>
          <span className="mt-1 block break-all text-xs text-stone-500">
            {candidate.containerPort}/{candidate.protocol || 'tcp'} {'->'} {candidate.remoteHost}:{candidate.remotePort}
            {candidate.networkName ? ` · ${candidate.networkName}` : ''}
            {route}
          </span>
          <span className="mt-1 block break-words text-xs text-stone-400">
            {copy.confidence}: {getDockerConfidenceLabel(candidate.confidence, language)} · {copy.reason}: {getDockerReasonLabel(candidate.reason, language)}
          </span>
        </span>
      </label>

      {riskLevel === 'advanced' && (
        <div className="flex min-w-0 items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium leading-5 text-amber-800">
          <AlertTriangle className="mt-0.5 shrink-0" size={14} />
          <span className="min-w-0 break-words">
            {copy.warning}
          </span>
        </div>
      )}

      <div className="grid min-w-0 gap-3 md:grid-cols-2 2xl:grid-cols-[minmax(160px,1fr)_120px_120px_minmax(150px,0.9fr)_120px]">
        <label className="grid min-w-0 gap-1.5 text-sm font-medium text-stone-700">
          {t('addServer.name')}
          <input
            className={inputClassName}
            disabled={disabled}
            value={candidate.name}
            onChange={(event) => onFieldChange('name', event.target.value)}
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium text-stone-700">
          {t('serverCard.type')}
          <select
            className={inputClassName}
            disabled={disabled}
            value={candidate.type}
            onChange={(event) => onFieldChange('type', event.target.value)}
          >
            {serviceTypes.map((type) => (
              <option key={type} value={type}>
                {serviceTypeLabels[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium text-stone-700">
          {t('serverCard.localPort')}
          <input
            className={inputClassName}
            disabled={disabled}
            value={candidate.localPort}
            onChange={(event) => onFieldChange('localPort', event.target.value)}
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium text-stone-700">
          {t('serverCard.remoteHost')}
          <input
            className={inputClassName}
            disabled={disabled}
            value={candidate.remoteHost}
            onChange={(event) => onFieldChange('remoteHost', event.target.value)}
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium text-stone-700">
          {t('serverCard.remotePort')}
          <input
            className={inputClassName}
            disabled={disabled}
            value={candidate.remotePort}
            onChange={(event) => onFieldChange('remotePort', event.target.value)}
          />
        </label>
      </div>
    </div>
  )
}
