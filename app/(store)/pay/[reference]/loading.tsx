export default function PayLoading() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-5 py-20 md:px-10" aria-busy="true">
      <span className="sr-only">Loading payment details…</span>
      <div className="h-16 w-72 animate-pulse bg-secondary" />
      <div className="grid gap-12 md:grid-cols-2">
        <div className="h-80 animate-pulse bg-secondary" />
        <div className="h-80 animate-pulse bg-secondary" />
      </div>
    </div>
  )
}
