import type { ReactNode } from 'react'

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="hero">
        <div className="hero-inner text-center">
          <h1 className="hero-title text-2xl md:text-3xl">{title}</h1>
          <div className="hero-dashes justify-center">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>
      <div className="px-4 py-10">
        <div className="panel">
          <div className="panel-inner max-w-sm">
            <div className="card">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
