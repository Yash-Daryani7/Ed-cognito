import { Link } from 'react-router-dom'
import useAuth from '../../context/useAuth.js'

function initials(value) {
  if (!value) {
    return 'EC'
  }

  return value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export default function AppShell({ children }) {
  const { user } = useAuth()

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-sheen opacity-50" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(circle_at_top,rgba(139,92,246,0.22),transparent_58%)]" />
      <div className="pointer-events-none absolute -left-24 top-24 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />
      <main className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <nav className="mb-6 flex items-center justify-between rounded-[26px] border border-white/10 bg-slate-950/55 px-5 py-4 backdrop-blur-xl">
          <Link className="flex items-center gap-3 text-white" to="/">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-cyan-400 font-mono text-sm font-semibold">
              EC
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-violet-200/70">
                Edcognito
              </p>
              <p className="text-sm text-slate-300">Study Room Collaboration</p>
            </div>
          </Link>

          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-sm font-semibold text-white">
            {initials(user?.displayName || user?.email || 'EC')}
          </div>
        </nav>
        {children}
      </main>
    </div>
  )
}
