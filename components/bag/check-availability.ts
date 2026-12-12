export type AvailabilityResult = { unavailable: { id: string; name: string }[] }

export async function checkAvailability(ids: string[]): Promise<AvailabilityResult> {
  const res = await fetch('/api/bag/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  })
  if (!res.ok) throw new Error('We could not check your bag right now. Please try again.')
  return res.json()
}
