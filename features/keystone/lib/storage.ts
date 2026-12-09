import { mkdirSync } from 'node:fs'
import path from 'node:path'
import type { StorageConfig } from '@keystone-6/core/types'

/**
 * Photos, documents and manuals. S3-compatible storage when a bucket is configured, as E-commerce does
 * it; otherwise the server's own disk, so uploads work with no settings at all.
 *
 * - `biogas_images` / `biogas_files`: public (product and category photos, the logo, manuals).
 * - `biogas_private_images` / `biogas_private_files`: visit photos and attached documents (signed
 *   quotes, land titles, proof for incentive claims). Staff only: on disk they are served by
 *   /api/uploads after a session check; on S3 they are signed links that expire after five minutes.
 *
 * On disk the files live in UPLOAD_DIR (default `.runtime/uploads` under the app), never in `public/`
 * and never in the build output. Point UPLOAD_DIR at a folder that outlives a redeploy.
 */
export const LOCAL_UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), '.runtime', 'uploads'))

export const PUBLIC_FOLDERS = ['images', 'files']
export const PRIVATE_FOLDERS = ['private-images', 'private-files']

export function s3Configured(env = process.env) {
  return Boolean(env.S3_BUCKET_NAME && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY)
}

/** Railway buckets reject path-style requests; MinIO, SeaweedFS and the rest keep path-style. */
function forcePathStyle(endpoint?: string) {
  let hostname = ''
  try { hostname = endpoint ? new URL(endpoint).hostname : '' } catch {}
  return !(hostname === 'storageapi.dev' || hostname.endsWith('.storageapi.dev'))
}

function s3(type: 'image' | 'file', folder: string, expiry: number): StorageConfig {
  const endpoint = process.env.S3_ENDPOINT || undefined
  return {
    kind: 's3', type, bucketName: process.env.S3_BUCKET_NAME!, region: process.env.S3_REGION || 'auto',
    accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    ...(endpoint ? { endpoint, forcePathStyle: forcePathStyle(endpoint) } : {}), pathPrefix: `${folder}/`, signed: { expiry },
  } as StorageConfig
}

function local(type: 'image' | 'file', folder: string): StorageConfig {
  const storagePath = path.join(LOCAL_UPLOAD_ROOT, folder)
  // Keystone writes into this folder but never creates it; without it every upload fails with ENOENT.
  mkdirSync(storagePath, { recursive: true })
  return { kind: 'local', type, storagePath, serverRoute: null, generateUrl: (file: string) => `/api/uploads/${folder}${file}` } as StorageConfig
}

export function storageConfig(): Record<string, StorageConfig> {
  const make = (type: 'image' | 'file', folder: string, expiry: number) => (s3Configured() ? s3(type, folder, expiry) : local(type, folder))
  return {
    biogas_images: make('image', 'images', 3600),
    biogas_files: make('file', 'files', 3600),
    biogas_private_images: make('image', 'private-images', 300),
    biogas_private_files: make('file', 'private-files', 300),
  }
}
