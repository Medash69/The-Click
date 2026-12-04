const MAX_BYTES = 8 * 1024 * 1024

// Read one sketch from the ZIP central directory, without unpacking other entries.
export async function sketchXml(bytes) {
  if (bytes.byteLength > MAX_BYTES) throw new Error('Fichier trop volumineux (8 Mio maximum).')
  const view = new DataView(bytes)
  const decoder = new TextDecoder()
  let end = bytes.byteLength - 22
  while (end >= Math.max(0, bytes.byteLength - 65557)) {
    if (view.getUint32(end, true) === 0x06054b50 && end + 22 + view.getUint16(end + 20, true) === bytes.byteLength) break
    end--
  }
  if (end < Math.max(0, bytes.byteLength - 65557)) throw new Error('Archive Fritzing illisible.')
  let entry = view.getUint32(end + 16, true)
  const count = view.getUint16(end + 10, true)
  for (let index = 0; index < count; index++) {
    if (entry + 46 > end || view.getUint32(entry, true) !== 0x02014b50) break
    const nameSize = view.getUint16(entry + 28, true)
    const name = decoder.decode(new Uint8Array(bytes, entry + 46, nameSize))
    if (/\.fz$/i.test(name)) {
      const size = view.getUint32(entry + 20, true)
      const expanded = view.getUint32(entry + 24, true)
      const local = view.getUint32(entry + 42, true)
      if (expanded > MAX_BYTES || local + 30 > entry || view.getUint32(local, true) !== 0x04034b50) break
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
      if (start + size > entry) break
      const data = new Uint8Array(bytes, start, size)
      const method = view.getUint16(entry + 10, true)
      if (method === 0 && size === expanded) return decoder.decode(data)
      if (method !== 8) break
      const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
      let length = 0
      let xml = ''
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          length += value.byteLength
          if (length > expanded) throw new Error('Taille du schéma invalide.')
          xml += decoder.decode(value, { stream: true })
        }
        if (length !== expanded) throw new Error('Schéma incomplet.')
        return xml + decoder.decode()
      } finally {
        await reader.cancel()
      }
    }
    entry += 46 + nameSize + view.getUint16(entry + 30, true) + view.getUint16(entry + 32, true)
  }
  throw new Error('Aucun schéma Fritzing lisible dans cette archive.')
}
