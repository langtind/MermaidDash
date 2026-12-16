# Upstream sync

MermaidDash is a fork of [ExcaliDash](https://github.com/ZimengXiong/ExcaliDash) (Excalidraw-based). We do not merge upstream; we review its commits and port the ones that fit by hand.

## Status

| | Commit | Date |
|---|---|---|
| Fork point | `5dfcb7c` (upstream v0.4.27) | 2026-02-17 |
| Last reviewed | `1a2c457` (upstream 0.7.0) | 2026-12-14 |

Next time, start at `1a2c457..upstream/main`. Update this table after each review.

## Setup

The remote is not stored in git, so add it on a fresh clone:

```sh
git remote add upstream https://github.com/ZimengXiong/ExcaliDash.git
git config remote.upstream.tagOpt --no-tags
git fetch upstream
```

Fetch without tags. Upstream uses the same `vX.Y.Z` tags as we do, so its tags collide with our releases (`git tag v0.4.28` failed because of this).

## Reviewing

```sh
git log --oneline --no-merges 1a2c457..upstream/main -- backend frontend
git show <sha> --stat
```

Most upstream changes don't apply here. The paths differ (Excalidraw vs. Mermaid) and upstream has added features we don't use. Port by hand, and add a test that fails without the fix.

## Always skip

- Excalidraw-specific code (scene, elements, library, thumbnails).
- AI features, Postgres support, S3 storage.
- OIDC fixes, unless we start using OIDC. Production runs `AUTH_MODE=local`.
- Scheduled backup / WAL backup changes. We have none; Tower backs up the volume.
- nginx rate-limit zones. Our `nginx.conf.template` does not have them.
- Non-root containers with nginx on another port. The backend already drops to `nodejs` through su-exec, and the change would touch the Tower deploy for little gain.

## Ported in v0.4.28

- SQLite connection defaults (`connection_limit=1`, timeouts) in `backend/src/db/prisma.ts`.
- Bootstrap setup code always required outside `local` mode.
- Session recovery: single-flight refresh, a `/auth/me` probe before logout, and share links no longer bypass it.
- Renames save on blur (`InlineEditInput`).
- Node 24, archiver 8.

## Pinned overrides

These are `overrides` in `package.json`. Check whether they are still needed when bumping:

- backend `@types/express-serve-static-core: 5.1.0`: from 5.1.5, `req.params` values are `string | string[]`, which breaks about 45 call sites.
- backend `minimatch: ^11.0.13`, frontend `dompurify: ^3.5.1`: `npm audit` fixes for transitive dependencies.

## Local gotchas

- npm 11 blocks install scripts, so `better-sqlite3`, `bcrypt` and `esbuild` arrive without native builds. Run `npm rebuild` in the affected package after `npm install`. Docker builds are unaffected.
- The frontend image must be built from the repo root: `docker build -f frontend/Dockerfile .`.

## Release and deploy

1. Bump `VERSION`, `backend/package.json` and `frontend/package.json`. Commit `chore(release): vX.Y.Z` and add a signed tag.
2. `./scripts/publish-docker.sh` (main only) pushes multi-arch `langtind/mermaiddash-{backend,frontend}:<version>` and `:latest`.
3. Back up the `docker-services_backend-data` volume on Tower.
4. `../home-server-setup/scripts/deploy.sh mermaiddash`. The stack uses `:latest`, so it only needs to pull.
5. Check that both containers are healthy and that `https://mermaid.interlink.no/api/health` returns `{"status":"ok"}`.
