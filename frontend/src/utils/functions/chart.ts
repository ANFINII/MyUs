const TICK_COUNT = 4

export const niceStep = (range: number): number => {
  const raw = range / TICK_COUNT
  const base = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].find((m) => m * base >= raw) ?? 10
  return step * base
}
