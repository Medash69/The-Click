import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGzip } from 'node:zlib'

const mediaTypes: Record<string, string> = {
  '.avif': 'image/avif',
  '.css': 'text/css; charset=utf-8',
  '.diff': 'text/plain; charset=utf-8',
  '.fzz': 'application/octet-stream',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ts': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

function acceptsGzip(encodingHeader: string | undefined) {
  const entries = encodingHeader?.toLowerCase().split(',').map((item) => item.trim().split(/\s*;\s*/, 2))
  const gzip = entries?.find(([encoding]) => encoding === 'gzip') ?? entries?.find(([encoding]) => encoding === '*')
  return Boolean(gzip && (gzip[1] === undefined || Number(gzip[1].replace(/^q=/, '')) > 0))
}

export async function serveMuseumPage(
  request: IncomingMessage,
  response: ServerResponse,
  staticRoot: string,
  pathname: string,
) {
  let decodedPath: string
  try {
    decodedPath = decodeURIComponent(pathname)
  } catch {
    return false
  }
  if (decodedPath.includes('\\') || decodedPath.split('/').some((segment) => segment.startsWith('.'))) return false
  const requestedExtension = extname(decodedPath)
  if (['.diff', '.md', '.ts'].includes(requestedExtension) && !decodedPath.startsWith('/proofs/')) return false
  if (requestedExtension && !Object.hasOwn(mediaTypes, requestedExtension)) return false

  const root = await realpath(staticRoot).catch(() => undefined)
  if (!root) return false
  const requestedFile = requestedExtension ? `.${decodedPath}` : 'index.html'
  const filename = await realpath(resolve(root, requestedFile)).catch(() => undefined)
  if (!filename) return false
  const localPath = relative(root, filename)
  if (!localPath || isAbsolute(localPath) || localPath === '..' || localPath.startsWith(`..${sep}`)) return false
  const file = await stat(filename)
  if (!file.isFile()) return false

  const extension = extname(filename)
  const type = mediaTypes[extension]
  if (!type) return false
  const compressible = file.size >= 256 && (type.startsWith('text/') || extension === '.json' || extension === '.svg')
  const gzip = compressible && acceptsGzip(request.headers['accept-encoding'])
  const fingerprinted = localPath.startsWith(`assets${sep}`) && /-[\w-]{8,}\.[a-z\d]+$/i.test(localPath)
  response.setHeader('content-type', type)
  response.setHeader('cache-control', extension === '.html' ? 'no-cache' : fingerprinted ? 'public, max-age=31536000, immutable' : 'public, max-age=86400')
  if (compressible) response.setHeader('vary', 'Accept-Encoding')
  if (gzip) response.setHeader('content-encoding', 'gzip')
  else response.setHeader('content-length', file.size)
  if (request.method === 'HEAD') response.end()
  else if (gzip) await pipeline(createReadStream(filename), createGzip(), response)
  else await pipeline(createReadStream(filename), response)
  return true
}
