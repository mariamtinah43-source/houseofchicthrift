export default function ProductLoading() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 md:grid-cols-2 md:gap-16 md:px-10" aria-busy="true">
      <span className="sr-only">Loading piece…</span>
      <div className="aspect-[3/4] animate-pulse bg-secondary" />
      <div className="flex flex-col gap-4">
        <div className="h-12 w-3/4 animate-pulse bg-secondary" />
        <div className="h-8 w-32 animate-pulse bg-secondary" />
        <div className="mt-6 h-40 animate-pulse bg-secondary" />
        <div className="h-14 animate-pulse bg-secondary" />
      </div>
    </div>
  )
}
