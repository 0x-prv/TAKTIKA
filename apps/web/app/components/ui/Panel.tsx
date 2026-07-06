type PanelProps = {
  children: React.ReactNode
  className?: string
  glow?: boolean
}

/**
 * Canonical card shell for TAKTIKA, based on the Homepage's Hero/MatchCard
 * "glass" style. This replaces the four different ad-hoc card treatments
 * that existed across match-page components (#111827 flat, #1f1f1f
 * two-tone, etc). Every panel in the app should use this instead of a
 * hand-rolled <div> with inline styles.
 */
export default function Panel({ children, className = "", glow = false }: PanelProps) {
  return (
    <section
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 ${
        glow ? "shadow-[0_0_40px_rgba(245,158,11,0.08)]" : ""
      } ${className}`}
    >
      {children}
    </section>
  )
}

/**
 * Small eyebrow label used at the top of a Panel (e.g. "AI Powered",
 * "Live Analysis"). Standardizes the tracking/size that used to vary
 * between tracking-widest and tracking-[0.25em]/[0.3em] per file.
 */
export function PanelEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
      {children}
    </span>
  )
}

/** Standard Panel heading, matches Homepage's card title weight/size. */
export function PanelTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xl font-bold text-white">{children}</h2>
}

/** Nested inner tile inside a Panel (e.g. stat boxes, insight callouts). */
export function PanelTile({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-white/10 bg-white/[0.04] p-4 ${className}`}>
      {children}
    </div>
  )
}