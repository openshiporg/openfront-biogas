import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { LOCAL_UPLOAD_ROOT, PRIVATE_FOLDERS, PUBLIC_FOLDERS } from './storage'

/**
 * Serving files kept on the server's disk (no S3). Public photos and manuals go to anyone. Visit photos
 * and attached documents go only to a signed-in user who can read the Media record that holds the file,
 * so this route never grants more than GraphQL would.
 */

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', pdf: 'application/pdf',
}

/** A single safe file name: no folders, no dot-dot, only the characters Keystone writes. */
export function safeName(name: string) {
  let n = ''
  try { n = decodeURIComponent(String(name || '')) } catch { return null }
  if (!/^[A-Za-z0-9._-]{1,200}$/.test(n) || n.startsWith('.') || n.includes('..')) return null
  return n
}

async function send(folder: string, name: string, cache: string) {
  const full = path.join(LOCAL_UPLOAD_ROOT, folder, name)
  try {
    if (!(await stat(full)).isFile()) return new Response('Not found', { status: 404 })
    const body = await readFile(full)
    const type = TYPES[name.split('.').pop()!.toLowerCase()]
    return new Response(new Uint8Array(body), {
      headers: {
        'content-type': type || 'application/octet-stream', 'content-length': String(body.length), 'cache-control': cache, 'x-content-type-options': 'nosniff',
        // Anything that is not a known picture or PDF downloads instead of opening on this site.
        ...(type ? {} : { 'content-disposition': 'attachment' }),
      },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}

/** context: a Keystone context built from the request's session cookie. */
export async function serveUpload(getContext: () => Promise<any>, folder: string, rawName: string) {
  const name = safeName(rawName)
  if (!name) return new Response('Not found', { status: 404 })
  if (PUBLIC_FOLDERS.includes(folder)) return send(folder, name, 'public, max-age=86400')
  if (!PRIVATE_FOLDERS.includes(folder)) return new Response('Not found', { status: 404 })

  const context = await getContext()
  if (!context?.session?.itemId) return new Response('Sign in to see this file.', { status: 401 })
  const image = folder === 'private-images'
  const where = image ? { image_id: name.replace(/\.[^.]+$/, '') } : { file_filename: name }
  const rows: { id: string }[] = await context.sudo().prisma.media.findMany({ where, select: { id: true }, take: 5 })
  for (const row of rows) {
    // Read it back through the user's own access: null means no.
    const item = await context.query.Media.findOne({ where: { id: row.id }, query: 'id' }).catch(() => null)
    if (item) return send(folder, name, 'private, no-store')
  }
  return new Response('Not found', { status: 404 })
}
