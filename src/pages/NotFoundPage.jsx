import { Link } from 'react-router-dom'
import AppShell from '../components/layout/AppShell.jsx'

export default function NotFoundPage() {
  return (
    <AppShell>
      <div className="glass-panel mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center rounded-[32px] px-6 py-12 text-center">
        <p className="text-xs uppercase tracking-[0.32em] text-cyan-200/70">404</p>
        <h1 className="mt-4 text-5xl font-bold text-white">This study room drifted out of orbit.</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300/80">
          Head back to the authenticated workspace and launch a valid Edcognito room route.
        </p>
        <Link
          className="mt-8 rounded-2xl bg-white px-5 py-3 font-semibold text-slate-950"
          to="/"
        >
          Return to safety
        </Link>
      </div>
    </AppShell>
  )
}
