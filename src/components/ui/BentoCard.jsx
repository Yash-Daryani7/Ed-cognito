export default function BentoCard({
  children,
  className = '',
  eyebrow,
  title,
  description,
}) {
  return (
    <section className={`glass-panel rounded-[28px] p-5 sm:p-6 ${className}`}>
      {(eyebrow || title || description) && (
        <header className="mb-5 space-y-2">
          {eyebrow ? (
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">
              {eyebrow}
            </p>
          ) : null}
          {title ? <h2 className="text-2xl font-bold text-slate-50">{title}</h2> : null}
          {description ? (
            <p className="max-w-2xl text-sm leading-6 text-slate-300/80">
              {description}
            </p>
          ) : null}
        </header>
      )}
      {children}
    </section>
  )
}
