export default function StatPill({ label, value, tone = 'cyan' }) {
  const tones = {
    cyan: 'border-cyan-400/20 bg-cyan-400/10 text-cyan-100',
    mint: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100',
    coral: 'border-rose-400/20 bg-rose-400/10 text-rose-100',
    gold: 'border-amber-300/20 bg-amber-300/10 text-amber-100',
  }

  return (
    <div className={`rounded-2xl border px-4 py-3 ${tones[tone] || tones.cyan}`}>
      <p className="text-[11px] uppercase tracking-[0.24em] opacity-70">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  )
}
