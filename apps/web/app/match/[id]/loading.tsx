export default function Loading() {
  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Match header skeleton */}
        <div className="rounded-2xl mb-8 overflow-hidden" style={{
          background: 'linear-gradient(160deg, #111 0%, #0d0d0d 100%)',
          border: '1px solid #1f1f1f'
        }}>
          <div className="px-8 py-10 flex items-center justify-center gap-6">
            <div className="h-8 w-32 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.06)' }} />
            <div className="h-14 w-24 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.06)' }} />
            <div className="h-8 w-32 rounded animate-pulse" style={{ background: 'rgba(255,255,255,0.06)' }} />
          </div>
        </div>

        {/* 2-column card skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="space-y-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 rounded-2xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid #1f1f1f' }} />
            ))}
          </div>
          <div className="space-y-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 rounded-2xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid #1f1f1f' }} />
            ))}
          </div>
        </div>

        {/* Long-form section skeletons */}
        <div className="space-y-6">
          <div className="h-32 rounded-2xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid #1f1f1f' }} />
          <div className="h-32 rounded-2xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid #1f1f1f' }} />
        </div>

      </div>
    </main>
  )
}