export const moistureLimit = 75

export function twinReading(tick: number, stormAt: number | null = null) {
  const cycle = tick / 24
  const age = stormAt === null ? Infinity : Math.max(0, tick - stormAt)
  const moisture = Math.min(100, Math.round((51 + Math.sin(cycle) * 6 + Math.sin(tick * 1.7) * 0.4 + 42 * Math.exp(-age / 19)) * 10) / 10)
  const temperature = Math.round((21 + 4 * Math.sin(cycle - 0.45)) * 10) / 10
  return { tick, moisture, temperature, alert: moisture >= moistureLimit }
}
