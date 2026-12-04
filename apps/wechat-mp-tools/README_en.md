# WeChat MP Tools

WeChat Official Account scraper, offline archiver and RSS server, from [x554960766/wechat-mp-tools](https://github.com/x554960766/wechat-mp-tools) (MIT).

Upstream ships two Dockerfiles: a trimmed Official Account + RSS build (`deploy/docker/Dockerfile`, entry `app_mp.py`, with the Douyin/Kuaishou/Xiaohongshu/Bilibili/WeChat Channels/transcoding modules removed) and a full build (`Dockerfile.full`, entry `app.py`, about 1.6 GB). This package uses the trimmed build, and its image is built by this repository. It does not include Chromium, so PDF export is unavailable.

## How it differs from WeRSS

This repository also carries `we-mp-rss` (upstream rachelos/we-mp-rss). Both fetch Official Account articles and produce RSS feeds. The differences:

- WeChat MP Tools adds offline archiving (HTML / Markdown export), a multi-account pool with rotation and load balancing, local cooldown on `-2014` rate limits and session self-healing on `-2041`.
- WeRSS uses a published image you can pull directly; this package builds its own image, so version bumps require a rebuild.

If all you need is a stable Official Account RSS feed, `we-mp-rss` is less work. If you want to archive back catalogue in bulk, or follow several accounts without tripping rate limits, this package fits better.

## Install parameters

| Parameter | Default | Notes |
| --- | --- | --- |
| Web port | 5200 | Allocated by 1Panel |
| Admin password | empty | Optional. Enables HTTP Basic auth on the web admin UI (any username, this value as the password). RSS feeds are unaffected |
| RSS token | empty | Optional. When set, feed URLs must carry `?token=<value>` |
| Public RSS base URL | empty | Optional. Behind a reverse proxy, set e.g. `https://rss.example.com` so links and image URLs use that origin |
| Database type | sqlite | sqlite keeps everything in `./data/wechat_tools.db` with no extra service; mysql needs the five fields below |
| MySQL host / port / user / password / database | empty / 3306 / root / empty / wechat_tools | Only used when `DB_TYPE=mysql` |

An empty `ADMIN_PASSWORD` means the web admin UI has no authentication at all and anyone on the LAN can open it. Set it when the service is reachable from outside, or proxy only the RSS paths.

## Getting started

1. After install, open `http://<your-ip>:<port>`.
2. Use the account pool to add Official Account login accounts by QR code. Two or three accounts are recommended; the service rotates between them and backs off, while a single account doing bulk fetching tends to hit rate limits.
3. Pick accounts from the follow list and collect by date range or count. Articles already downloaded are skipped.
4. Take the per-account or aggregated feed URL from the RSS page and add it to your reader.

The health endpoint `GET /healthz` returns `{"status":"ok","version":"..."}`; use it to confirm the service came up.

## Data and backup

The container mounts a single directory:

```
./data  ->  /app/data
```

It holds login credentials, `app_settings.json`, the SQLite database, downloaded articles and the RSS cache. Back up this directory; nothing else needs it.

## Version notes

Pinned at `2.3.10`. The `latest` directory uses the rolling `vuldocker/wechat-mp-tools:latest` tag, so back up `./data` before upgrading.

This package is source-built and is not in the automatic update list: the image has to be rebuilt, while the updater can only rewrite the compose tag. A new upstream release means rebuilding the image and adding a version directory by hand.

## Risk notice

The image is built by this repository from upstream MIT sources; it is not an official upstream artifact. Assess third-party image security and compliance yourself. Scraping Official Account content is subject to WeChat's terms of service and applicable law; the upstream project states it is for personal study and offline backup only.
