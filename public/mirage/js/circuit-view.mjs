import { sketchXml } from './fzz.mjs'
import { createRun, stepRun, forceBreach } from './twin-model.mjs'

const el = (id) => document.getElementById(id)
const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const sources = { mobilite: 'mobilite.fzz', solaire: 'photovoltaique.fzz' }
let channel
let run
let paused = false
let request = 0

function list(id, lines) {
  el(id).replaceChildren(...lines.map((line) => {
    const item = document.createElement('li')
    item.textContent = line
    return item
  }))
}

function drawWiring(parts, groups) {
  const svg = el('wiring')
  const ns = 'http://www.w3.org/2000/svg'
  const output = document.createDocumentFragment()
  function draw(tag, attrs, caption) {
    const node = document.createElementNS(ns, tag)
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value)
    if (caption) node.textContent = caption
    output.append(node)
  }
  const height = Math.max(170, parts.size * 46 + 30, groups.length * 24 + 28)
  const rows = new Map([...parts.keys()].map((index, i) => [index, 30 + i * 46]))
  svg.setAttribute('viewBox', '0 0 520 ' + height)
  draw('title', { id: 'wiring-title' }, 'Liaisons entre les composants du circuit')
  groups.forEach((group, index) => {
    const y = 22 + index * 24
    for (const pin of group) {
      const from = rows.get(pin.index)
      draw('path', { d: `M190 ${from} C300 ${from}, 330 ${y}, 425 ${y}`, class: 'wire' })
    }
    draw('circle', { cx: 425, cy: y, r: 3, class: 'wire-node' })
    draw('text', { x: 437, y: y + 4 }, 'Liaison ' + (index + 1))
  })
  for (const [index, part] of parts) {
    const y = rows.get(index)
    draw('rect', { x: 8, y: y - 16, width: 182, height: 32, rx: 5, class: 'wire-part' })
    draw('text', { x: 16, y: y + 5 }, part.title.slice(0, 24))
  }
  svg.replaceChildren(output)
}

function showResults() {
  if (!run) return
  const { current, speed, solar, battery, limited, reserve } = run.reading
  const rows = channel === 'mobilite'
    ? [['Courant des moteurs', current, 'A'], ['Vitesse', speed, 'm/s']]
    : [['Production solaire', solar, 'W'], ['Charge batterie', battery, '%']]
  el('metrics').replaceChildren(...rows.flatMap(([name, amount, unit]) => {
    const label = document.createElement('dt')
    const measure = document.createElement('dd')
    label.textContent = name
    measure.textContent = format.format(amount) + ' ' + unit
    return [label, measure]
  }))
  const state = limited ? 'Seuil dépassé · Traction coupée' : reserve ? 'Seuil franchi · Mode réserve' : 'Mesures dans la plage normale'
  if (el('reaction').textContent !== state) el('reaction').textContent = state
}

async function openFile(filename, load) {
  const token = ++request
  run = null
  el('result').hidden = true
  el('message').textContent = 'Lecture du fichier…'
  try {
    const xml = await sketchXml(await load())
    if (token !== request) return
    const sketch = new DOMParser().parseFromString(xml, 'application/xml')
    if (sketch.querySelector('parsererror') || sketch.documentElement.localName !== 'module') throw new Error('Schéma Fritzing invalide.')
    const parts = new Map()
    const wires = new Set()
    const links = new Map()
    function connect(first, second) {
      if (!links.has(first)) links.set(first, new Set())
      if (!links.has(second)) links.set(second, new Set())
      links.get(first).add(second)
      links.get(second).add(first)
    }
    for (const item of sketch.querySelectorAll('instances > instance')) {
      const index = item.getAttribute('modelIndex')
      const module = item.getAttribute('moduleIdRef') ?? ''
      if (module === 'WireModuleID') {
        wires.add(index)
        connect(index + ':connector0', index + ':connector1')
      } else if (module && module !== 'TwoLayerRectanglePCBModuleID') {
        parts.set(index, { title: item.querySelector('title')?.textContent || index, module })
      }
      for (const pin of item.querySelectorAll('schematicView > connectors > connector')) {
        const pinId = pin.getAttribute('connectorId')
        const endpoint = index + ':' + pinId
        for (const peer of pin.querySelectorAll('connects > connect')) {
          connect(endpoint, peer.getAttribute('modelIndex') + ':' + peer.getAttribute('connectorId'))
        }
        if (module === 'TinyBreadboardModuleID' && /^[A-E]\d+$/.test(pinId)) {
          connect(endpoint, index + ':rangee-' + pinId.slice(1))
        }
      }
    }
    if (!parts.size) throw new Error('Aucun composant trouvé.')
    list('parts', [...parts.values()].map(({ title, module }) => title + ' · ' + module.replace(/_[a-f0-9]{24,}.*$/i, '')))
    const visited = new Set()
    const nets = []
    for (const start of links.keys()) {
      const group = []
      const pending = [start]
      while (pending.length) {
        const endpoint = pending.pop()
        if (visited.has(endpoint)) continue
        visited.add(endpoint)
        for (const peer of links.get(endpoint)) pending.push(peer)
        const [index, pin] = endpoint.split(':')
        if (!wires.has(index) && parts.has(index) && !pin.startsWith('rangee-')) {
          group.push({ index, label: parts.get(index).title + ' · ' + pin })
        }
      }
      if (group.length > 1) nets.push(group)
    }
    drawWiring(parts, nets)
    list('wires', nets.length ? nets.map((group, index) => 'Liaison ' + (index + 1) + ' · ' + group.map(({ label }) => label).sort().join(' ↔ ')) : ['Aucune connexion dans la vue schématique.'])
    const modules = [...parts.values()].map(({ module }) => module)
    channel = nets.length && modules.some((name) => /L298N/i.test(name)) && modules.some((name) => /^1000FADF/.test(name))
      ? 'mobilite'
      : nets.length && modules.some((name) => /solar_panel/i.test(name)) && modules.some((name) => /^PWM-Shield/.test(name))
        ? 'solaire' : undefined
    el('message').textContent = filename + ' · ' + parts.size + ' composants · ' + nets.length + ' groupes de connexions'
    el('description').textContent = channel
      ? 'Modèle pédagogique ' + (channel === 'mobilite' ? 'de traction' : 'de recharge') + ' associé au montage reconnu. Les mesures sont simulées avec le modèle du rover.'
      : 'Ce montage est consultable. Aucun modèle de simulation du rover ne correspond à ses composants.'
    for (const id of ['metrics', 'reaction', 'event', 'pause']) el(id).hidden = !channel
    el('result').hidden = false
    paused = false
    el('pause').textContent = 'Mettre en pause'
    run = channel ? createRun() : null
    showResults()
  } catch (error) {
    if (token === request) el('message').textContent = 'Ouverture impossible. ' + error.message
  }
}

function openPreset() {
  const key = location.hash.slice(1)
  if (!Object.hasOwn(sources, key)) return
  const filename = sources[key]
  openFile(filename, async () => {
    const response = await fetch('circuits/' + filename)
    if (!response.ok) throw new Error('Fichier indisponible.')
    return response.arrayBuffer()
  })
}

for (const link of document.querySelectorAll('a[href^="#"]')) {
  link.addEventListener('click', () => { if (location.hash === link.hash) openPreset() })
}
el('archive').addEventListener('change', () => {
  const file = el('archive').files[0]
  if (file) openFile(file.name, () => {
    if (file.size > 8 * 1024 * 1024) throw new Error('Fichier trop volumineux (8 Mio maximum).')
    return file.arrayBuffer()
  })
  el('archive').value = ''
})
el('event').addEventListener('click', () => { if (run) { forceBreach(run, channel); showResults() } })
el('pause').addEventListener('click', () => {
  paused = !paused
  el('pause').textContent = paused ? 'Reprendre' : 'Mettre en pause'
})
window.addEventListener('hashchange', openPreset)
openPreset()
window.setInterval(() => {
  if (run && !paused && !document.hidden) {
    stepRun(run)
    showResults()
  }
}, 1000)
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => {})
