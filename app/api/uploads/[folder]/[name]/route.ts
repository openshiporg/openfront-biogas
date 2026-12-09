import type { IncomingMessage } from 'node:http'
import { keystoneContext } from '@/features/keystone/context'
import { serveUpload } from '@/features/keystone/lib/serve-upload'

export const runtime = 'nodejs'

/**
 * GET /api/uploads/<folder>/<file>: files stored on the server's disk (no S3). Product photos, the logo
 * and manuals are public; visit photos and attached documents need a signed-in member of staff.
 */
export async function GET(req: Request, { params }: { params: Promise<{ folder: string; name: string }> }) {
  const { folder, name } = await params
  const context = () => keystoneContext.withRequest({ headers: { cookie: req.headers.get('cookie') || '' }, method: 'GET', url: new URL(req.url).pathname } as IncomingMessage)
  return serveUpload(context, folder, name)
}
