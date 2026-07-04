export default function Loading() {
  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="h-7 w-56 rounded animate-pulse mb-3" style={{ background: 'rgba(255,255,255,0.08)' }} />
        <div className="h-4 w-96 rounded animate-pulse mb-8" style={{ background: 'rgba(255,255,255,0.05)' }} />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 rounded-xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
          ))}
        </div>

        <div className="rounded-2xl p-3" style={{ border: '1px solid #1f1f1f', background: '#08080a' }}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-12 rounded-lg animate-pulse mb-1.5" style={{ background: 'rgba(255,255,255,0.04)' }} />
          ))}
        </div>
      </div>
    </main>
  )
}