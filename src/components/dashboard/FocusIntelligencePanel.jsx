import BentoCard from '../ui/BentoCard.jsx'
import useRoom from '../../context/useRoom.js'

function statusMeta(status) {
  if (status === 'left-tab') {
    return {
      icon: 'Ghost',
      tone: 'bg-violet-400/10 text-violet-100',
      dot: 'bg-violet-300',
      text: 'Left Tab',
    }
  }

  if (status === 'away') {
    return {
      icon: 'Moon',
      tone: 'bg-amber-300/10 text-amber-100',
      dot: 'bg-amber-300',
      text: 'Away',
    }
  }

  return {
    icon: 'Green',
    tone: 'bg-emerald-300/10 text-emerald-100',
    dot: 'bg-emerald-300',
    text: 'Active',
  }
}

export default function FocusIntelligencePanel() {
  const { focusMetrics, presence } = useRoom()

  return (
    <BentoCard
      className="col-span-12 xl:col-span-8"
      eyebrow="Focus & Streak Intelligence"
      title="Attention that drains and recovers in real time"
      description="Focus level responds to actual keyboard and mouse inactivity, while participant bubbles reveal who is engaged, away, or tabbed out."
    >
      <div className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[32px] border border-violet-300/20 bg-slate-950/60 p-6">
          <div className="grid gap-5 sm:grid-cols-[220px_1fr] sm:items-center">
            <div className="relative mx-auto flex h-48 w-48 items-center justify-center rounded-full border border-white/10 bg-[conic-gradient(from_180deg_at_50%_50%,rgba(139,92,246,0.95)_0%,rgba(103,232,249,0.95)_var(--focus),rgba(255,255,255,0.06)_var(--focus),rgba(255,255,255,0.06)_100%)]"
              style={{ '--focus': `${focusMetrics.focusScore}%` }}
            >
              <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full bg-[#0b0e1a]">
                <span className="text-4xl font-bold text-white">
                  {focusMetrics.focusScore}%
                </span>
                <span className="mt-2 text-xs uppercase tracking-[0.26em] text-violet-200/70">
                  Focus Meter
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-violet-200/70">
                  Focus Score Live
                </p>
                <p className="mt-2 text-3xl font-semibold text-white">
                  {focusMetrics.focusScore}%
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                    Focus Streak
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-white">
                    {focusMetrics.streakMinutes} mins
                  </p>
                </div>
                <div className="rounded-[24px] border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
                    Streak Breaks
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-white">
                    {focusMetrics.streakBreaks}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[32px] border border-white/10 bg-white/[0.03] p-6">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
            Participant Bubbles
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {presence.map((member) => {
              const meta = statusMeta(member.activityStatus)

              return (
                <div
                  key={member.id}
                  className="min-w-[180px] rounded-[24px] border border-white/10 bg-slate-950/55 px-4 py-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-violet-400/15 text-sm font-semibold text-violet-100">
                      {member.displayName?.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-white">{member.displayName}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                        <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                        <span>{meta.icon}</span>
                      </div>
                    </div>
                  </div>
                  <div className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs ${meta.tone}`}>
                    {meta.text}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </BentoCard>
  )
}
