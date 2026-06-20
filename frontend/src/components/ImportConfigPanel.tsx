import { useCallback, useEffect, useMemo, useState } from 'react'
import { CheckSquare, Download, FileJson, FolderOpen, GitMerge, UploadCloud } from 'lucide-react'
import {
  ExportConfig,
  ImportSelectedConfig,
  PreviewImportConfig,
  SelectExportConfigPath,
  SelectImportConfigPath,
} from '../../wailsjs/go/main/App'
import { database } from '../../wailsjs/go/models'
import { OnFileDrop, OnFileDropOff } from '../../wailsjs/runtime/runtime'
import { Translator } from '../i18n/translations'

type ImportMode = 'duplicate' | 'merge'

type ImportConfigPanelProps = {
  servers: database.Server[]
  t: Translator
  onImported: () => Promise<void>
  onError: (value: string) => void
}

const panelButtonClassName =
  'inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition'

const getDroppedFilePath = (file: File) => {
  const path = (file as File & { path?: string }).path

  return path ?? ''
}

const defaultExportPath = 'portline-config.json'

export function ImportConfigPanel({ servers, t, onImported, onError }: ImportConfigPanelProps) {
  const [preview, setPreview] = useState<database.ImportPreview | null>(null)
  const [path, setPath] = useState('')
  const [exportPath, setExportPath] = useState(defaultExportPath)
  const [mode, setMode] = useState<ImportMode>('duplicate')
  const [isDragging, setIsDragging] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState('')
  const [selectedExportServerIds, setSelectedExportServerIds] = useState<number[]>([])
  const [selectedServerIds, setSelectedServerIds] = useState<string[]>([])
  const [selectedServiceIds, setSelectedServiceIds] = useState<Record<string, string[]>>({})

  const selectedServerCount = selectedServerIds.length
  const selectedServiceCount = useMemo(
    () => Object.values(selectedServiceIds).reduce((count, ids) => count + ids.length, 0),
    [selectedServiceIds],
  )
  const exportServerCount = selectedExportServerIds.length || servers.length

  const toggleExportServer = (serverId: number) => {
    setSelectedExportServerIds((prev) =>
      prev.includes(serverId) ? prev.filter((id) => id !== serverId) : [...prev, serverId],
    )
  }

  const handleExport = async () => {
    onError('')
    setExportStatus('')
    setIsExporting(true)

    try {
      const selectedPath = await SelectExportConfigPath()
      if (!selectedPath) return

      await ExportConfig({
        path: selectedPath,
        selectedServerIds: selectedExportServerIds,
      })

      setExportPath(selectedPath)
      setExportStatus(`${t('importExport.saved')} ${exportServerCount}`)
    } catch (err) {
      onError(String(err))
    } finally {
      setIsExporting(false)
    }
  }

  const handleSelectImportPath = async () => {
    onError('')
    setIsLoading(true)

    try {
      const selectedPath = await SelectImportConfigPath()
      if (!selectedPath) return

      await loadPreview(selectedPath)
    } catch (err) {
      onError(String(err))
    } finally {
      setIsLoading(false)
      setIsDragging(false)
    }
  }

  const loadPreview = useCallback(async (filePath: string) => {
    onError('')
    setIsLoading(true)

    try {
      const result = await PreviewImportConfig(filePath)
      const servers = result.servers ?? []

      setPath(filePath)
      setPreview(result)
      setSelectedServerIds(servers.map((server) => server.importId))
      setSelectedServiceIds(
        Object.fromEntries(
          servers.map((server) => [
            server.importId,
            (server.services ?? []).map((service) => service.importId),
          ]),
        ),
      )
    } catch (err) {
      setPreview(null)
      setPath('')
      onError(String(err))
    } finally {
      setIsLoading(false)
      setIsDragging(false)
    }
  }, [onError])

  useEffect(() => {
    OnFileDrop((_x, _y, paths) => {
      const filePath = paths[0]

      if (filePath) {
        loadPreview(filePath).catch((err) => onError(String(err)))
      }
    }, true)

    return () => OnFileDropOff()
  }, [loadPreview, onError])

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()

    const file = event.dataTransfer.files[0]
    if (!file) {
      setIsDragging(false)
      return
    }

    const filePath = getDroppedFilePath(file)
    if (!filePath) {
      onError('Cannot read dropped file path')
      setIsDragging(false)
      return
    }

    await loadPreview(filePath)
  }

  const toggleServer = (server: database.ImportPreviewServer) => {
    const serviceIds = (server.services ?? []).map((service) => service.importId)

    setSelectedServerIds((prev) => {
      const isSelected = prev.includes(server.importId)

      if (isSelected) {
        return prev.filter((id) => id !== server.importId)
      }

      return [...prev, server.importId]
    })

    setSelectedServiceIds((prev) => {
      const isSelected = selectedServerIds.includes(server.importId)

      if (isSelected) {
        return {
          ...prev,
          [server.importId]: [],
        }
      }

      return {
        ...prev,
        [server.importId]: serviceIds,
      }
    })
  }

  const toggleService = (serverId: string, serviceId: string) => {
    setSelectedServiceIds((prev) => {
      const current = prev[serverId] ?? []
      const next = current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId]

      return {
        ...prev,
        [serverId]: next,
      }
    })

    setSelectedServerIds((prev) => {
      if (prev.includes(serverId)) {
        return prev
      }

      return [...prev, serverId]
    })
  }

  const selectEverything = () => {
    const servers = preview?.servers ?? []

    setSelectedServerIds(servers.map((server) => server.importId))
    setSelectedServiceIds(
      Object.fromEntries(
        servers.map((server) => [
          server.importId,
          (server.services ?? []).map((service) => service.importId),
        ]),
      ),
    )
  }

  const clearSelection = () => {
    setSelectedServerIds([])
    setSelectedServiceIds({})
  }

  const handleImport = async () => {
    if (!preview || !path) return

    onError('')
    setIsLoading(true)

    try {
      await ImportSelectedConfig({
        path,
        mode,
        selectedServerIds,
        selectedServiceIds,
      })

      setPreview(null)
      setPath('')
      setSelectedServerIds([])
      setSelectedServiceIds({})
      await onImported()
    } catch (err) {
      onError(String(err))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <aside className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="rounded-t-lg border-b border-stone-200 bg-[#fbfaf7] p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
            <UploadCloud size={20} strokeWidth={2.4} />
          </div>
          <div>
            <h2 className="text-base font-semibold">{t('importExport.title')}</h2>
            <p className="text-sm text-stone-500">{t('importExport.subtitle')}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 p-5">
        <div className="rounded-md border border-stone-200 bg-stone-50 p-3">
          <div className="mb-3 flex items-center gap-2">
            <Download size={16} className="text-[var(--theme-primary)]" />
            <h3 className="text-sm font-semibold text-stone-800">{t('importExport.export')}</h3>
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
            {t('importExport.lastExportPath')}
            <input
              value={exportPath}
              readOnly
              placeholder="portline-config.json"
              className="h-10 rounded-md border border-stone-300 bg-white px-3 text-sm text-slate-950 outline-none placeholder:text-stone-400"
            />
          </label>

          {servers.length > 0 && (
            <div className="mt-3">
              <p className="mb-2 text-xs font-semibold uppercase text-stone-500">Servers</p>
              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {servers.map((server) => (
                  <label key={server.id} className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selectedExportServerIds.includes(server.id)}
                      onChange={() => toggleExportServer(server.id)}
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--theme-primary)]"
                    />
                    <span className="min-w-0">
                      <span className="block break-words font-medium text-stone-700">{server.name}</span>
                      <span className="block break-all text-xs text-stone-500">
                        {server.username}@{server.host}:{server.port}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-stone-500">{t('importExport.noChecked')}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting || servers.length === 0}
            className="theme-primary-button mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <Download size={16} />
            {t('importExport.chooseExport')} {exportServerCount}
          </button>

          {exportStatus && <p className="mt-2 text-xs font-medium text-[var(--theme-primary)]">{exportStatus}</p>}
        </div>

        <div
          onDrop={handleDrop}
          onDragEnter={() => setIsDragging(true)}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(event) => event.preventDefault()}
          className={[
            'flex min-h-[112px] flex-col items-center justify-center rounded-lg border border-dashed p-5 text-center transition',
            isDragging ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-soft)]' : 'border-stone-300 bg-stone-50',
          ].join(' ')}
        >
          <FileJson size={24} className="text-[var(--theme-primary)]" />
          <p className="mt-3 text-sm font-semibold text-stone-800">
            {isLoading ? t('importExport.reading') : t('importExport.drop')}
          </p>
          <p className="mt-1 text-xs leading-5 text-stone-500">JSON exported from Portline</p>
          <button
            type="button"
            onClick={handleSelectImportPath}
            disabled={isLoading}
            className="mt-4 inline-flex h-9 items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:text-stone-400"
          >
            <FolderOpen size={16} />
            {t('importExport.chooseImport')}
          </button>
        </div>

        {preview && (
          <div className="grid gap-4">
            <div className="rounded-md border border-stone-200 bg-stone-50 p-3">
              <p className="truncate text-xs font-medium text-stone-500">{preview.fileName}</p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-md bg-white px-2 py-2">
                  <p className="text-lg font-semibold">{preview.serverCount}</p>
                  <p className="text-[11px] text-stone-500">{t('app.servers')}</p>
                </div>
                <div className="rounded-md bg-white px-2 py-2">
                  <p className="text-lg font-semibold">{preview.serviceCount}</p>
                  <p className="text-[11px] text-stone-500">{t('importExport.services')}</p>
                </div>
                <div className="rounded-md bg-white px-2 py-2">
                  <p className="text-lg font-semibold">{selectedServerCount}</p>
                  <p className="text-[11px] text-stone-500">{t('importExport.selected')}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('duplicate')}
                className={[
                  panelButtonClassName,
                  mode === 'duplicate'
                    ? 'theme-primary-button'
                    : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50',
                ].join(' ')}
              >
                <CheckSquare size={15} />
                {t('importExport.copies')}
              </button>
              <button
                type="button"
                onClick={() => setMode('merge')}
                className={[
                  panelButtonClassName,
                  mode === 'merge'
                    ? 'theme-primary-button'
                    : 'border border-stone-300 bg-white text-stone-700 hover:bg-stone-50',
                ].join(' ')}
              >
                <GitMerge size={15} />
                {t('importExport.merge')}
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={selectEverything}
                className="h-8 rounded-md border border-stone-300 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                {t('common.selectAll')}
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="h-8 rounded-md border border-stone-300 px-3 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                {t('common.clear')}
              </button>
            </div>

            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {(preview.servers ?? []).map((server) => {
                const serverSelected = selectedServerIds.includes(server.importId)
                const selectedServices = selectedServiceIds[server.importId] ?? []

                return (
                  <div key={server.importId} className="rounded-md border border-stone-200 p-3">
                    <label className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={serverSelected}
                        onChange={() => toggleServer(server)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--theme-primary)]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="break-words text-sm font-semibold text-stone-800">{server.name}</span>
                          {server.exists && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              {t('importExport.exists')}
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block break-all text-xs text-stone-500">
                          {server.username}@{server.host}:{server.port}
                        </span>
                      </span>
                    </label>

                    {server.services.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-stone-100 pt-3 pl-6">
                        {server.services.map((service) => (
                          <label key={service.importId} className="flex items-start gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={selectedServices.includes(service.importId)}
                              onChange={() => toggleService(server.importId, service.importId)}
                              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--theme-primary)]"
                            />
                            <span className="min-w-0">
                              <span className="block break-words font-medium text-stone-700">{service.name}</span>
                              <span className="block break-all text-xs text-stone-500">
                                {service.type} / 127.0.0.1:{service.localPort} {'->'} {service.remoteHost}:
                                {service.remotePort}
                              </span>
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              onClick={handleImport}
              disabled={isLoading || selectedServerIds.length === 0}
              className="theme-primary-button inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:bg-stone-300"
            >
              <UploadCloud size={17} strokeWidth={2.4} />
              Import {selectedServerCount} / {selectedServiceCount} {t('importExport.services')}
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
