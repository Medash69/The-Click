import { createRun, displayTime, forceBreach, limits, stepRun } from './twin-model.mjs'

const byId = (id) => document.getElementById(id)
const metrics = ['current', 'speed', 'solar', 'battery']
const formats = [0, 1, 2].map((digits) => new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: digits, maximumFractionDigits: digits,
}))
const value = (number, digits = 0) => formats[digits].format(number)
const channels = {
  mobilite: {
    label: 'Traction · L298N', title: 'Courant des moteurs', name: 'Mobilité',
    metric: 'current', unit: 'A', digits: 2, max: 2.2, flag: 'limited',
    scenario: 'Blocage de roue : pic de courant suivi d’une coupure temporaire de la traction.',
    reaction: 'Le limiteur immobilise le rover. La traction reprend à 1,35 A ou moins, après le délai de protection.',
  },
  solaire: {
    label: 'Recharge · Photovoltaïque', title: 'Charge de la batterie', name: 'Photovoltaïque',
    metric: 'battery', unit: '%', digits: 1, max: 100, flag: 'reserve',
    scenario: 'Chute de charge : passage immédiat en réserve, puis recharge selon l’ensoleillement.',
    reaction: 'La traction est suspendue. La télémétrie reste active et la traction est de nouveau autorisée à partir de 29 %.',
  },
}
const ui = Object.fromEntries([
  'live-state', 'sim-clock', 'console', 'channel-label', 'chart-title', 'chart-axis', 'curve', 'area', 'last-point',
  'threshold', 'threshold-text', 'alert', 'response', 'terrain', 'terrain-label', 'weather', 'weather-label',
  'scenario', 'breach', 'pause', 'reset', 'events', 'readings', 'reading-label', 'samples',
  ...metrics.map((metric) => 'metric-' + metric),
].map((id) => [id, byId(id)]))
const storageKey = 'mirage-2046:demo:1'
const terrains = ['path', 'sand']
const skies = ['clear', 'passing', 'shade']
let run = createRun()
let paused = false
let channel = 'mobilite'
let previousLog
let circuitsRequest

function validReading(reading) {
  return reading && [...metrics, 'tick', 'load', 'exposure'].every((key) => Number.isFinite(reading[key])) &&
    Number.isSafeInteger(reading.tick) && reading.tick >= 0 &&
    typeof reading.reserve === 'boolean' && typeof reading.limited === 'boolean'
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (!saved) return
    const { checkpoint, terrain, weather } = saved
    if (validReading(checkpoint?.reading) && Number.isFinite(checkpoint.releaseAt) &&
      checkpoint.history?.length === 45 && checkpoint.history.every(validReading) &&
      Array.isArray(checkpoint.events) && checkpoint.events.length <= 12 && checkpoint.events.every((event) =>
        event && Object.hasOwn(channels, event.key) && typeof event.active === 'boolean' &&
        typeof event.cause === 'string' && Number.isSafeInteger(event.tick))) {
      run = checkpoint
    }
    paused = saved.paused === true
    if (terrains.includes(terrain)) ui.terrain.value = terrain
    if (skies.includes(weather)) ui.weather.value = weather
  } catch {
    // La simulation reste disponible avec un stockage local bloqué ou corrompu.
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ checkpoint: run, paused, terrain: ui.terrain.value, weather: ui.weather.value }))
  } catch {
    // Les commandes peuvent fonctionner sans espace de stockage.
  }
}

function write(element, content) {
  if (element.textContent !== content) element.textContent = content
}

function makeList(items) {
  const list = document.createElement('ul')
  for (const entry of items) {
    const item = document.createElement('li')
    item.textContent = entry
    list.append(item)
  }
  return list
}

function drawChart(config) {
  const chartY = (amount) => 224 - 212 * Math.min(config.max, Math.max(0, amount)) / config.max
  const points = run.history.map((reading, index) => {
    const x = 6 + index * 588 / (run.history.length - 1)
    return x.toFixed(2) + ',' + chartY(reading[config.metric]).toFixed(2)
  })
  const threshold = String(chartY(limits[channel].trip))
  ui.threshold.setAttribute('y1', threshold)
  ui.threshold.setAttribute('y2', threshold)
  ui.curve.setAttribute('points', points.join(' '))
  ui.area.setAttribute('d', 'M6,224 L' + points.join(' L') + ' L594,224 Z')
  ui['last-point'].setAttribute('cy', String(chartY(run.reading[config.metric])))

  if (ui.readings.open) {
    const fragment = document.createDocumentFragment()
    for (const reading of run.history.slice(-8).reverse()) {
      const row = document.createElement('tr')
      row.insertCell().textContent = displayTime(reading.tick)
      row.insertCell().textContent = value(reading[config.metric], config.digits) + ' ' + config.unit
      fragment.append(row)
    }
    ui.samples.replaceChildren(fragment)
  }
}

function renderLog() {
  const newest = run.events[0] ?? null
  if (newest === previousLog) return
  previousLog = newest
  if (!newest) {
    const item = document.createElement('li')
    item.textContent = 'Aucun incident enregistré.'
    ui.events.replaceChildren(item)
    return
  }
  ui.events.replaceChildren(...run.events.map((event) => {
    const item = document.createElement('li')
    const time = document.createElement('time')
    time.textContent = displayTime(event.tick)
    item.append(time, channels[event.key].name + ' · ' + (event.active ? event.cause + ' · Protection activée' : 'Protection levée'))
    return item
  }))
}

function render() {
  const reading = run.reading
  const config = channels[channel]
  const alert = reading[config.flag]
  ui.console.dataset.condition = alert ? 'alert' : 'normal'
  metrics.forEach((metric, index) => write(ui['metric-' + metric], value(reading[metric], [2, 2, 1, 1][index])))
  write(ui['sim-clock'], displayTime(reading.tick) + ' · heure simulée')
  write(ui['live-state'], paused ? 'Données simulées · En pause' : 'Données simulées · En direct')
  write(ui.pause, paused ? 'Reprendre' : 'Mettre en pause')
  write(ui.alert, alert ? (channel === 'mobilite' ? 'Seuil dépassé · Traction coupée' : 'Seuil franchi · Mode réserve') : 'Mesures dans la plage normale')
  const otherFlag = channel === 'mobilite' ? reading.reserve : reading.limited
  write(ui.response, alert ? config.reaction : otherFlag ? 'La traction est suspendue par l’autre banc.' : 'Le rover peut poursuivre son trajet.')
  drawChart(config)
  renderLog()
}

function route() {
  const hash = location.hash.slice(1)
  if (!location.pathname.startsWith('/mirage/') && ['about', 'technology', 'cockpit', 'checklist', 'mission', 'robot'].includes(hash)) {
    location.replace('./legacy.html#' + hash)
    return
  }
  if (Object.hasOwn(channels, hash)) channel = hash
  const config = channels[channel]
  for (const link of document.querySelectorAll('[data-channel]')) {
    if (link.dataset.channel === channel) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  }
  ui.terrain.hidden = ui['terrain-label'].hidden = channel !== 'mobilite'
  ui.weather.hidden = ui['weather-label'].hidden = channel !== 'solaire'
  write(ui['channel-label'], config.label)
  write(ui['chart-title'], config.title)
  write(ui['reading-label'], config.title + ' (' + config.unit + ')')
  write(ui.scenario, config.scenario)
  write(ui['threshold-text'], 'Seuil ' + (channel === 'mobilite' ? '≥ ' : '≤ ') + value(limits[channel].trip, channel === 'mobilite' ? 1 : 0) + ' ' + config.unit)
  ui['chart-axis'].replaceChildren(...Array.from({ length: 5 }, (_, index) => {
    const tick = document.createElement('span')
    tick.textContent = value(config.max * (1 - index / 4), channel === 'mobilite' ? 2 : 0)
    return tick
  }))
  render()
  if (Object.hasOwn(channels, hash) || hash === 'dashboard') {
    ui.console.focus({ preventScroll: true })
    byId('simulateur').scrollIntoView()
  }
}

for (const details of document.querySelectorAll('[data-circuit]')) {
  details.addEventListener('toggle', async () => {
    if (!details.open) return
    const result = details.querySelector('.circuit-detail')
    if (result.dataset.ready) return
    write(result, 'Chargement des liaisons…')
    try {
      circuitsRequest ??= fetch('./circuits/index.json').then((response) => {
        if (!response.ok) throw new Error('Circuit indisponible')
        return response.json()
      })
      const circuit = (await circuitsRequest)[details.dataset.circuit]
      const name = document.createElement('p')
      const components = document.createElement('p')
      const nets = document.createElement('p')
      name.textContent = circuit.name
      components.textContent = 'Composants du schéma'
      nets.textContent = 'Groupes de broches reliées'
      result.replaceChildren(name, components, makeList(circuit.components.map(({ ref, name: part }) => ref + ' · ' + part)),
        nets, makeList(circuit.nets.map((group) => group.join(' ↔ '))))
      result.dataset.ready = 'true'
    } catch {
      circuitsRequest = undefined
      write(result, 'Les liaisons sont indisponibles. Le fichier Fritzing reste accessible via le lien de téléchargement.')
    }
  })
}

restore()
route()
if (location.pathname.startsWith('/mirage/')) {
  for (const link of document.querySelectorAll('[data-museum]')) link.hidden = false
}
window.addEventListener('hashchange', route)
for (const link of document.querySelectorAll('a[href="#mobilite"], a[href="#solaire"]')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (location.hash === link.hash) route()
  })
}
ui.breach.addEventListener('click', () => { forceBreach(run, channel); render(); save() })
ui.pause.addEventListener('click', () => { paused = !paused; render(); save() })
ui.reset.addEventListener('click', () => {
  run = createRun()
  ui.terrain.value = 'path'
  ui.weather.value = 'clear'
  render()
  save()
})
ui.terrain.addEventListener('change', save)
ui.weather.addEventListener('change', save)
ui.readings.addEventListener('toggle', () => drawChart(channels[channel]))
window.addEventListener('pagehide', save)
document.addEventListener('visibilitychange', () => { if (document.hidden) save() })
window.setInterval(() => {
  if (paused || document.hidden) return
  stepRun(run, { terrain: ui.terrain.value, weather: ui.weather.value })
  render()
}, 1000)

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
}
