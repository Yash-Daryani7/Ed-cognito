import BentoCard from '../ui/BentoCard.jsx'
import useRoom from '../../context/useRoom.js'

const presets = [25, 50]

export default function PomodoroEngine() {
  const { formatDuration, openPiP, resetPomodoroState, room, startPomodoro, timer } =
    useRoom()

  const goalMinutes = Math.round((room?.timer?.durationMs || 25 * 60 * 1000) / 60_000)
  const active = room?.timer?.status === 'running'

  return (
    <BentoCard
      className="col-span-12 xl:col-span-4"
      eyebrow="Synced Pomodoro Engine"
      title="Collective focus timing"
      description="A single room-wide countdown keeps every collaborator paced against the same objective."
    >
      <div className="rounded-[34px] border border-violet-300/20 bg-slate-950/65 p-6 violet-ring">
        <p className="text-sm uppercase tracking-[0.3em] text-violet-200/70">
          {active ? 'Focusing (Active)' : 'Timer Standby'}
        </p>
        <div className="mt-5 text-center">
          <p className="font-mono text-7xl font-semibold tracking-tight text-white sm:text-8xl">
            {formatDuration(timer.remainingMs || room?.timer?.durationMs || 0)}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {presets.map((minutes) => (
            <button
              key={minutes}
              className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-medium text-white transition hover:border-violet-300/40 hover:bg-violet-400/10"
              type="button"
              onClick={() => startPomodoro(minutes)}
            >
              Start {minutes}m
            </button>
          ))}
          <button
            className="rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm font-medium text-rose-100 transition hover:bg-rose-300/15"
            type="button"
            onClick={resetPomodoroState}
          >
            Stop
          </button>
          <button
            className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm font-medium text-cyan-100 transition hover:bg-cyan-300/15"
            type="button"
            onClick={openPiP}
          >
            PiP
          </button>
        </div>

        <div className="mt-8">
          <div className="flex items-center justify-between text-sm text-slate-300">
            <span>Goal: {goalMinutes}m Focus</span>
            <span>{Math.round(timer.progress)}%</span>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/[0.05]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-violet-300 to-cyan-400 transition-[width]"
              style={{ width: `${timer.progress}%` }}
            />
          </div>
        </div>
      </div>
    </BentoCard>
  )
}
