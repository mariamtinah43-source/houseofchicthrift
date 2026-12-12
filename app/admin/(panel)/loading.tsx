export default function AdminLoading() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="h-10 w-48 animate-pulse bg-secondary" />
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse bg-secondary/70" />
      ))}
    </div>
  )
}
