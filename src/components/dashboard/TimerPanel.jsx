import BentoCard from '../ui/BentoCard.jsx'
import StatPill from '../ui/StatPill.jsx'
import useRoom from '../../context/useRoom.js'

const presets = [25, 50, 90]

export default function TimerPanel() {
  const { formatDuration, openPiP, resetPomodoroState, room, startPomodoro, timer } =
    useRoom()

  return (
    <BentoCard
      className="col-span-12 xl:col-span-5"
      eyebrow="Global Pomodoro"
      title="Network-aware focus timer"
      description="Every participant sees the same countdown. Firestore drift correction keeps the room aligned even when clients join late."
    >
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[26px] border border-white/10 bg-slate-950/55 p-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-slate-400">Room status</p>
              <p className="mt-2 text-5xl font-bold tracking-tight text-white sm:text-6xl">
                {formatDuration(timer.remainingMs || room?.timer?.durationMs || 0)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-300/20 bg-emerald-300/10 px-4 py-2 text-sm text-emerald-100">
              {room?.timer?.status === 'running' ? 'Live sync active' : 'Ready to start'}
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-teal-300 to-emerald-300 transition-[width]"
              style={{ width: `${timer.progress}%` }}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {presets.map((minutes) => (
              <button
                key={minutes}
                className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-white transition hover:border-cyan-300/50 hover:bg-white/10"
                type="button"
                onClick={() => startPomodoro(minutes)}
              >
                Start {minutes}m
              </button>
            ))}
            <button
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-white transition hover:border-rose-300/50 hover:bg-rose-300/10"
              type="button"
              onClick={resetPomodoroState}
            >
              Reset room timer
            </button>
            <button
              className="rounded-2xl border border-cyan-300/30 bg-cyan-300/10 px-4 py-3 text-sm font-medium text-cyan-100 transition hover:bg-cyan-300/15"
              type="button"
              onClick={openPiP}
            >
              Floating PiP timer
            </button>
          </div>
        </div>

        <div className="grid gap-3">
          <StatPill label="Progress" value={`${Math.round(timer.progress)}%`} tone="cyan" />
          <StatPill
            label="Duration"
            value={`${Math.round((room?.timer?.durationMs || 0) / 60000)} min`}
            tone="mint"
          />
          <StatPill
            label="Sync mode"
            value={room?.timer?.status === 'running' ? 'Realtime' : 'Standby'}
            tone="gold"
          />
        </div>
      </div>
    </BentoCard>
  )
}
