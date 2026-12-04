export const limits = {
  mobilite: { trip: 1.6, restore: 1.35 },
  solaire: { trip: 25, restore: 29 },
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const approach = (value, target, rate) => value + (target - value) * rate
const minuteOfDay = (tick) => (660 + tick * 2) % 1440

export function displayTime(tick) {
  const minute = minuteOfDay(tick)
  return [Math.floor(minute / 60), minute % 60].map((part) => String(part).padStart(2, '0')).join(':')
}

function record(run, key, active, cause) {
  run.events.unshift({ key, active, cause, tick: run.reading.tick })
  run.events.splice(12)
}

function readLimits(run, cause = 'Mesure du banc') {
  const reading = run.reading
  const { mobilite, solaire } = limits
  const limited = reading.limited
    ? reading.tick < run.releaseAt || reading.current > mobilite.restore
    : reading.current >= mobilite.trip
  const reserve = reading.reserve ? reading.battery < solaire.restore : reading.battery <= solaire.trip
  if (limited !== reading.limited) record(run, 'mobilite', limited, cause)
  if (reserve !== reading.reserve) record(run, 'solaire', reserve, cause)
  reading.limited = limited
  reading.reserve = reserve
  if (limited || reserve) reading.speed = 0
}

export function createRun() {
  const reading = {
    tick: 0,
    current: 0.83,
    speed: 0.95,
    solar: 25,
    battery: 53,
    load: 11.5,
    exposure: 1,
    reserve: false,
    limited: false,
  }
  const run = { reading, history: [{ ...reading }], events: [], releaseAt: 0 }
  for (let index = 0; index < 44; index++) stepRun(run)
  return run
}

export function stepRun(run, { terrain = 'path', weather = 'clear' } = {}) {
  const reading = run.reading
  const tick = ++reading.tick
  const daylight = Math.max(0, Math.sin(Math.PI * (minuteOfDay(tick) - 360) / 720))
  const cloud = 0.56 + 0.37 * Math.cos(tick / 12) ** 2
  const exposureTarget = { clear: 1, passing: cloud, shade: 0.17 }[weather]
  reading.exposure = approach(reading.exposure, exposureTarget, 0.16)
  reading.solar = approach(reading.solar, 30 * daylight * reading.exposure, 0.24)

  const grain = 0.034 * Math.sin(tick * 2.13) + 0.065 * Math.sin(tick / 4.2)
  const bump = 0.32 * Math.max(0, Math.sin(tick / 15)) ** 8
  const resistance = terrain === 'sand' ? 1.29 + bump : 0.8 + bump * 0.5
  const stopped = reading.limited || reading.reserve
  const currentTarget = stopped ? 0.12 : resistance + grain
  reading.current = approach(reading.current, currentTarget, 0.21)
  reading.speed = stopped ? 0 : approach(reading.speed, terrain === 'sand' ? 0.57 : 1.02, 0.2)
  reading.load = 2.2 + (stopped ? 0 : 11.1 * reading.current)
  // Un relevé représente 2 minutes. La capacité fictive est de 112 Wh.
  reading.battery = clamp(reading.battery + (reading.solar - reading.load) * (2 / 60) / 112 * 100, 0, 100)
  if (reading.current >= limits.mobilite.trip && !reading.limited) run.releaseAt = tick + 7
  readLimits(run)
  if (!reading.reserve && !reading.limited && stopped) reading.speed = 0.15

  run.history.push({ ...reading })
  if (run.history.length > 45) run.history.shift()
}

export function forceBreach(run, channel) {
  const reading = run.reading
  if (channel === 'mobilite') {
    reading.current = 1.92
    run.releaseAt = reading.tick + 9
  } else {
    reading.battery = Math.min(reading.battery, 22)
  }
  readLimits(run, channel === 'mobilite' ? 'Blocage de roue simulé' : 'Chute de charge simulée')
  // Conserver le relevé qui précède l’incident même si l’horloge est en pause.
  run.history.push({ ...reading })
  if (run.history.length > 45) run.history.shift()
}
