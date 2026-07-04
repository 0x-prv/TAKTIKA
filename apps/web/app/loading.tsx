export default function Loading() {
  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      {/* Header skeleton */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }} className="px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl animate-pulse" style={{ background: 'rgba(245,158,11,0.15)' }} />
            <div className="flex flex-col gap-1.5">
              <div className="h-3 w-20 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <div className="h-2.5 w-32 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.05)' }} />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col gap-10">

        {/* Hero skeleton */}
        <div className="rounded-3xl border p-8" style={{ borderColor: 'rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)' }}>
          <div className="h-5 w-32 rounded-full animate-pulse mb-6" style={{ background: 'rgba(245,158,11,0.15)' }} />
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <div className="h-8 w-48 rounded animate-pulse mb-4" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <div className="h-8 w-48 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.08)' }} />
            </div>
            <div className="rounded-2xl border p-6" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
              <div className="h-4 w-24 rounded animate-pulse mb-6" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <div className="h-2 w-full rounded-full animate-pulse mb-4" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <div className="h-2 w-full rounded-full animate-pulse mb-4" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <div className="h-2 w-full rounded-full animate-pulse" style={{ background: 'rgba(255,255,255,0.08)' }} />
            </div>
          </div>
        </div>

        {/* Match list skeleton */}
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
          ))}
        </div>

      </div>
    </main>
  )
}