# AIHOT

AIHOT is an open-source industry news engine by 数字生命卡兹克, with source collection, AI selection, event clustering, trending stories and daily digests. The default template site is named MyHOT.

- Source: https://github.com/KKKKhazix/AIHOT
- Deployment guide: https://github.com/KKKKhazix/AIHOT/blob/main/docs/deploy.md
- Image: `vuldocker/aihot:latest`, built by this app store's maintainer, independently of upstream.
- Package channel: `latest`. The published image currently supports `linux/amd64`.

## Installation

Set the Web port and the actual public `SITE_URL`, including its scheme and port when needed. Set your OpenAI-compatible API URL, model ID and API key. Extra model parameters accept JSON; advanced settings such as `LLM_REASONING_TOKENS` can be added to the installed `data/backend.env`.

Keep the randomly generated installation passwords and signing secrets. The admin password must contain at least 12 characters. Use only letters and digits for the database password, which is interpolated into a database URI. Retain the database password and both signing secrets across container recreation and upgrades.

Open `/admin` to sign in. Source collection and model calls are disabled by default. After checking configuration, enable the two switches in the 1Panel app settings and recreate the containers. Model calls and enabled paid collection services incur charges.

Requires Docker Compose v2 or newer. Four services stay running: PostgreSQL, API, Worker and Web. A fifth service, `setup`, runs migrations and seeds demonstration sources, then exits successfully. If it fails, inspect its logs and fix the issue before rerunning initialization and starting the application.

Only Web joins `1panel-network` and publishes a host port. The database and backend use an app-scoped bridge network.

## HTTPS

Use 1Panel OpenResty to proxy to the Web container on port 3000, or to the configured host Web port. Set `SITE_URL` to the public HTTPS address and `TRUST_PROXY=true`. Forward `X-Forwarded-For` and `X-Forwarded-Proto`. Caddy is not included.

## Persistent data

- `./data/postgres`: PostgreSQL 17 data.
- `./data/storage`: uploads, image cache and local backups, mounted at `/data` in backend containers.
- `./data/backend.env`: optional backend-only configuration for embeddings, proxies, backups and integrations. Explicit Compose environment settings take precedence. Web does not read this file.
- The installation `.env` managed by 1Panel stores actual installation parameters and credentials. The public package contains empty credential fields and non-sensitive defaults.

The installation script sets the storage mount root to UID/GID `1000:1000`, matching the upstream image's `node` user. Keep private configuration out of Git. Recreate affected containers after changing environment settings.

## Updates

`latest` is mutable. Read upstream migration notes and back up the database, storage and private configuration before updating. Prepare the new image, stop the old API, Worker and Web services, run the new `setup`, and start the new services only after migrations succeed. Allow the Worker's 515-second shutdown grace period. Cross-version automatic updates are disabled in the package metadata; manual updates of `latest` still require this migration procedure. Rollback may require restoring the database backup as well.

## Attribution

Copyright (c) 2026 数字生命卡兹克. Upstream code is MIT licensed; retain LICENSE, NOTICE and author attribution. The AIHOT name and logo are excluded from that license; independent sites should use their own branding. This package uses the MyHOT template icon from upstream `site/brand/icon.png`.

This package uses a third-party image. Users must assess its security, availability and legal compliance and assume the associated risks.
