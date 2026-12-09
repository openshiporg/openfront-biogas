# Docker

`docker/Dockerfile` builds a production image of this app. It sits in `docker/` rather than the repository root so the
**Deploy on Railway** button keeps using Railway's normal builder and `railway.toml`: Railway only picks up a
Dockerfile automatically when it sits at the root.

## Build

From the repository root:

```bash
docker build -f docker/Dockerfile -t openfront-biogas .
```

Values the browser needs are baked in at build time; pass the ones you use:

```bash
docker build -f docker/Dockerfile -t openfront-biogas \
  --build-arg NEXT_PUBLIC_STRIPE_KEY=pk_... \
  --build-arg S3_BUCKET_NAME=my-bucket --build-arg S3_REGION=us-east-1 \
  --build-arg S3_ENDPOINT=https://s3.us-east-1.amazonaws.com \
  .
```

`next build` runs with a 6 GB Node heap (`--build-arg NODE_BUILD_MEMORY_MB=...` to change it); give Docker at
least 8 GB of memory.

## Run

```bash
docker run --rm -p 3000:3000 \
  -e DATABASE_URL=postgresql://user:pass@host:5432/openfront-biogas \
  -e SESSION_SECRET=$(openssl rand -hex 32) \
  -e S3_BUCKET_NAME=my-bucket -e S3_REGION=us-east-1 \
  -e S3_ACCESS_KEY_ID=... -e S3_SECRET_ACCESS_KEY=... \
  -e S3_ENDPOINT=https://s3.us-east-1.amazonaws.com \
  openfront-biogas
```

The container applies pending migrations, then starts the server on `PORT` (default 3000). Open
`http://localhost:3000/dashboard` to create the first admin. Then click **Get started** in the dashboard to set up
the company.

Publish the same port the server listens on (`-p 3000:3000`, or `-p 8080:8080 -e PORT=8080`). The dashboard's
server-side auth check calls back to the request's own host, so a remapped port such as `-p 8080:3000` leaves
those apps unable to reach `/dashboard/init`.

A Postgres on your own machine is reachable as `host.docker.internal` from Docker Desktop/OrbStack. For
everything in containers:

```bash
docker network create openfront-biogas
docker run -d --name openfront-db --network openfront-biogas -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=openfront-biogas postgres:17
docker run --rm -p 3000:3000 --network openfront-biogas \
  -e DATABASE_URL=postgresql://postgres:postgres@openfront-db:5432/openfront-biogas \
  -e SESSION_SECRET=$(openssl rand -hex 32) \
  -e S3_BUCKET_NAME=... -e S3_REGION=... -e S3_ACCESS_KEY_ID=... -e S3_SECRET_ACCESS_KEY=... -e S3_ENDPOINT=https://... \
  openfront-biogas
```

The S3 settings are optional. Without them uploads are written to `UPLOAD_DIR` (default `/app/.runtime/uploads`) inside
the container, so mount a volume there to keep them: `-v biogas-uploads:/app/.runtime/uploads`. Other settings are listed
in the main README.

## How it stays in step with Railway

`docker/railway-command.mjs` reads `buildCommand` and `startCommand` from `railway.toml`, so the image builds and
starts exactly like the Railway deploy. `docker/build.env` (only in repos that need it) holds extra build-only
values that the production config check requires while `next build` runs. They are never copied into the image.
