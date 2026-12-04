import type { IncomingMessage, ServerResponse } from 'node:http'

export function json(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  }).end(JSON.stringify(data))
}

export function hasJsonContentType(request: IncomingMessage) {
  return request.headers['content-type']?.split(';')[0]?.trim().toLowerCase() === 'application/json'
}

type BodyResult = { valid: true; value: unknown } | { valid: false; status: 400 | 413 | 415 }

export async function readJsonBody(request: IncomingMessage, maximumBytes: number, allowEmpty = false): Promise<BodyResult> {
  if (!hasJsonContentType(request)) return { valid: false, status: 415 }
  if (Number(request.headers['content-length']) > maximumBytes) return { valid: false, status: 413 }

  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > maximumBytes) return { valid: false, status: 413 }
    chunks.push(chunk)
  }
  if (allowEmpty && size === 0) return { valid: true, value: undefined }

  try {
    return { valid: true, value: JSON.parse(Buffer.concat(chunks, size).toString('utf8')) as unknown }
  } catch {
    return { valid: false, status: 400 }
  }
}
