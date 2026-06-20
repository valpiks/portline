import { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  subtitle: string
  actions?: ReactNode
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="grid min-w-0 gap-3 rounded-lg border border-stone-200 bg-white px-5 py-4 shadow-sm lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-stone-950">{title}</h1>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-stone-500">{subtitle}</p>
      </div>
      {actions && <div className="flex min-w-0 flex-wrap gap-2 lg:justify-end">{actions}</div>}
    </header>
  )
}
