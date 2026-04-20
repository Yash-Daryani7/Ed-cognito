import BentoCard from '../ui/BentoCard.jsx'
import StatPill from '../ui/StatPill.jsx'
import useRoom from '../../context/useRoom.js'

export default function FocusPanel() {
  const { insights, presence } = useRoom()

  return (
    <BentoCard
      className="col-span-12 lg:col-span-5"
      eyebrow="Focus Tracking"
      title="Visibility-aware presence"
      description="The Page Visibility API marks users idle when they leave the tab, giving your room a live focus pulse."
    >
      <div className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <StatPill label="Focus score" value={`${insights.focusScore}%`} tone="mint" />
          <StatPill label="Active now" value={insights.activeParticipants} tone="cyan" />
          <StatPill label="Sharing" value={insights.sharingParticipants} tone="coral" />
        </div>

        <div className="space-y-3">
          {presence.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 px-4 py-8 text-sm text-slate-400">
              Presence updates will appear as soon as a participant enters the room.
            </div>
          ) : null}

          {presence.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between rounded-3xl border border-white/10 bg-slate-950/45 px-4 py-3"
            >
              <div>
                <p className="font-medium text-white">{member.displayName}</p>
                <p className="text-sm text-slate-400">
                  {member.isIdle ? 'Currently away from the tab' : 'Actively focused in room'}
                </p>
              </div>
              <div className="flex gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs uppercase tracking-[0.2em] ${
                    member.isIdle
                      ? 'bg-amber-300/10 text-amber-100'
                      : 'bg-emerald-300/10 text-emerald-100'
                  }`}
                >
                  {member.isIdle ? 'Idle' : 'Focused'}
                </span>
                {member.isScreenSharing ? (
                  <span className="rounded-full bg-cyan-300/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-100">
                    Sharing
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </BentoCard>
  )
}
