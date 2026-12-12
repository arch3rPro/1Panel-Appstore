# LoopForge

Tencent's self-hosted workbench for coding agents. Use Main Bot in a project workspace or build a reusable LOOP with implementation, tests, independent review and human approval. This package deploys the platform edition from its upstream GHCR image with MySQL 8.4. [Project](https://github.com/Tencent/LoopForge) · [Deployment guide](https://github.com/Tencent/LoopForge/blob/v0.4.5/docs/deployment.md)

## Installation and first run

- Use a Linux amd64 or arm64 host with a local Docker Engine. Upstream suggests 2 vCPUs, 4 GiB RAM and 20 GiB free disk for evaluation, or 4 vCPUs and 8 GiB RAM when running sandboxes and Chromium on the same host.
- Pick a web port (default `18090`) and an absolute workspace parent directory (default `/opt/loopforge-workspaces`). Each instance uses a subdirectory named after its container. The platform sees the same absolute workspace path as the Docker host so sibling containers can mount it.
- The platform controls the host Docker daemon through `/var/run/docker.sock`. Deploy on a host dedicated to a trusted team. Restrict initial access to the administrator, then visit `http://HOST:PORT` and register the first account. It becomes the administrator. You can disable further registration in the app parameters and configure HTTPS at your reverse proxy. Signed-in members can see projects and runs across the instance.
- Wait for `catalog-setup` to exit with code 0. In the welcome project, run the script-and-approval workflow, inspect its report, approve the gate and verify completion. This example needs no model key. For agent work, configure the chosen executor's credentials in personal settings. Connect a repository for PR delivery. Some executors and the optional browser download components on first use.

## Storage and maintenance

| Location | Contents |
| --- | --- |
| `data/mysql/` in the instance directory | MySQL database |
| `data/platform/` in the instance directory | Platform sessions and the generated `instance-keys.json`. Restore these keys with the database to decrypt stored credentials |
| Instance subdirectory of the workspace parent | Sandbox workspaces, conversations, executor home and CLI cache |
| Instance `.env` | Installation parameters and database passwords. Keep a private backup |

MySQL is available on the instance network. The one-shot `artifact-migration` runs after MySQL is healthy, before the platform creates its schema. The one-shot `catalog-setup` runs after the platform is healthy and installs the observability columns, starter workflows and welcome project. Both containers exit on completion. Check their logs for errors.

Back up the database, platform data, workspaces and `.env` together. Include the external workspace directory separately in your backups. The default sandbox follows the official platform image version automatically. Review the target release’s migration instructions before upgrading. For migration from an older native installation, follow the corresponding upstream migration steps. [Changelog](https://github.com/Tencent/LoopForge/blob/v0.4.5/CHANGELOG.md)

LoopForge, the bundled SQL and the icon are from Tencent/LoopForge. See `LICENSE` and `THIRD_PARTY_NOTICES.md` in this directory. Operators are responsible for assessing third-party images and updates.
