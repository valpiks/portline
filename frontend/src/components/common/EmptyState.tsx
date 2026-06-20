import { ReactNode } from 'react'

type EmptyStateAction = {
  label: string
  onClick: () => void
  variant?: 'primary' | 'secondary'
}

type EmptyStateProps = {
  icon: ReactNode
  title: string
  description: string
  actions?: EmptyStateAction[]
  compact?: boolean
}

export function EmptyState({ icon, title, description, actions = [], compact = false }: EmptyStateProps) {
  return (
    <div className={`rounded-lg border border-dashed border-stone-300 bg-white text-center shadow-sm ${compact ? 'p-5' : 'p-10'}`}>
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[var(--theme-primary-soft)] text-[var(--theme-primary)]">
        {icon}
      </div>
      <h3 className="mt-4 text-sm font-semibold text-stone-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-stone-500">{description}</p>
      {actions.length > 0 && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {actions.map((action) => (
            <button
              key={action.label}
              className={
                action.variant === 'secondary'
                  ? 'inline-flex h-10 min-w-0 items-center justify-center rounded-md border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-100'
                  : 'theme-primary-button inline-flex h-10 min-w-0 items-center justify-center rounded-md px-4 text-sm font-semibold transition'
              }
              type="button"
              onClick={action.onClick}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
