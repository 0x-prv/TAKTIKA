export default function Loading() {
  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="h-6 w-40 rounded animate-pulse mb-8" style={{ background: 'rgba(255,255,255,0.08)' }} />
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
          ))}
        </div>
      </div>
    </main>
  )
}