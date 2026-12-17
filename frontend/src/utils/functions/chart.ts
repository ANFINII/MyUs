const TICK_COUNT = 4

export const niceStep = (range: number): number => {
  const raw = range / TICK_COUNT
  const base = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].find((m) => m * base >= raw) ?? 10
  return step * base
}

const CURVE_RATE = 0.2

export const smoothPath = (points: [number, number][]): string => {
  const [first, ...rest] = points
  if (!first) return ''

  const curves = rest.map(([x, y], i) => {
    const prev = points[i - 1] ?? first
    const [x1, y1] = points[i]!
    const next = points[i + 2] ?? [x, y]
    const low = Math.min(y1, y)
    const high = Math.max(y1, y)
    const clamp = (value: number) => Math.min(Math.max(value, low), high)
    const c1 = `${x1 + (x - prev[0]) * CURVE_RATE},${clamp(y1 + (y - prev[1]) * CURVE_RATE)}`
    const c2 = `${x - (next[0] - x1) * CURVE_RATE},${clamp(y - (next[1] - y1) * CURVE_RATE)}`
    return `C${c1} ${c2} ${x},${y}`
  })

  return `M${first[0]},${first[1]}${curves.join('')}`
}
