# 1Panel API workflows

Run `node "$cli" actions` for the operation catalog. Set `cli` to the installed `scripts/cli.mjs`. All queries and changes in a workflow use the same `--panel` and `--node`. Supply parameters as one JSON object. Path fields such as `id` are substituted by the command. Lists with `page` and `pageSize` return a single page. For version-specific payloads use the selected panel's `/1panel/swagger/index.html`. [Official API manual](https://docs.fit2cloud.com/1panel/dev_manual/api_manual) · [Upstream router definitions](https://github.com/1Panel-dev/1Panel/tree/dev-v2/agent/router)

## Nodes and monitoring

`nodes.list` queries the panel's simple node list. Multi-node listing depends on the edition. `monitor.current` reads current node metrics. `monitor.cpu` and `monitor.memory` identify top processes. `monitor.history` takes `param` (`cpu`, `memory`, `load`, `io`, `network` or `all`), `startTime` and `endTime` in RFC 3339 format. Report the node and sampling window. A 404 during node enumeration can coexist with successful reads on the default node.

## Application catalog and lifecycle

- **Sync.** Use `apps.sync-local` once the package exists in the panel's local store directory, or `apps.sync-remote` for the remote catalog. Poll `apps.catalog` with `{"name":"AIHOT"}`. Inspect its exact `key` with `apps.catalog-entry` to verify the requested version is visible.
- **Install.** Read `apps.form` with `id`, `version`, `type` from the catalog. For an install use the detail record's ID as `appDetailId`, the requested instance `name` and the actual form's `params`. Pass them to `apps.install`. Use the returned instance ID with `apps.info`; verify name, version, running state and exposed ports. Correlate the submitted task using `tasks.list`.
- **Update settings.** Locate the installation with `apps.list`. Read `apps.parameters` with `id`. Use `apps.configure` with `installId` and panel form parameters. Get current values securely when the API requires a complete object. Never submit redaction placeholders. Re-read parameters and status after the change.
- **Upgrade.** `apps.versions` takes `appInstallID`. The name-based `apps.upgrade` workflow resolves the exact installation, looks up `detailId`, submits the change and checks version and running state. Input `latest` selects the first upgrade offered by the panel. A literal pinned version selects an exact match. Set `backup` explicitly when the user requests an upgrade backup.
- **Start, stop, restart.** `apps.start`, `apps.stop` and `apps.restart` take an exact installation `name`. Check the correlated task when the expected state already existed before the operation.
- **Uninstall.** `apps.uninstall` takes the exact installation `name`, checks dependencies and reports any linked resources. It submits with force deletion, DB deletion, backup deletion and image deletion disabled. Verify the instance is deleted. Separately check requested retained resources before reporting them as observed.

```bash
printf '%s\n' '{"name":"aihot-test","version":"latest","backup":true}' |
  node "$cli" apps.upgrade --panel 测试 --input -
```

[App routes](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/router/ro_app.go) · [App fields](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/app.go)

## Containers and Compose

Resolve the exact container via `containers.list` (`name` filter). Read `containers.stats` by `id`, or `containers.logs` with `container`, `tail` and `since`. Use a bounded tail for diagnostics. `containers.operate` takes `names` and `operation`, for example `{"names":["web-test"],"operation":"restart"}`. Read the task and container state afterward.

Use `compose.list` before changing a project. For `compose.deploy` choose the relevant source (`from` is `path`, `edit` or `template`) and pass the corresponding `path`, `file` or `template`. Paths are on the panel host. For `compose.update`, resolve the existing project name and path and supply the complete intended Compose content. `compose.operate` takes `name`, `path` and the selected `operation`. Verify the project and each affected service with `compose.list` and `containers.list`. [Container and Compose fields](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/container.go)

## Websites and certificates

Find an exact domain with `sites.list` and read `sites.info` by `id`. For creation use `sites.create` with the site type, alias, group and domain definitions required by the target version. Use `sites.update` for metadata and `sites.operate` for status changes. Read the site again to verify. Use `sites.domains` to inspect bindings and `sites.add-domains` with `websiteID` and `domains` to add them.

`sites.proxies` takes the site `id`. For `sites.update-proxy` supply the intended operation and full proxy configuration including `name`, `match`, `proxyPass` and `proxyHost`; read the proxy list again. Read `sites.https` before using `sites.set-https`, which binds the request body to the same site as the path. For an existing certificate use the resolved `websiteSSLId` and the requested HTTPS and redirect settings. Verify the binding, scheme and requested domain.

`certs.list` accepts a `domain` filter. Read `certs.info` before `certs.obtain` (`{"ID":12}`), or `certs.create` for a new certificate. Read the record until issuance finishes, compare domain and expiry with the previous record and check the site's binding. Panel configuration and an observed public TLS handshake are separate evidence. [Website fields](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go) · [Certificate fields](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website_ssl.go)

## Databases, backup and restore

Use `db.instances` first. `db.mysql-list`, `db.pg-list` and `db.mongo-list` require the exact database service name in `database`. To create a logical database choose the corresponding `*-create` action and engine-specific request fields. Resolve character set, owner and access choices from the user's request and the panel schema. Verify via the same engine's list.

For `backup.create` specify `type`, `name` and, when applicable, `detailName`, for the selected resource. `backup.records` accepts the same filters. Verify the new successful record, account, filename and creation time. For `backup.restore` select one record and destination explicitly. Resolve `backupRecordID`, `downloadAccountID`, `file`, `type`, `name` and `detailName` from the record and target. Explain any overwrite before submitting. Track the task to completion and read the restored resource. Presence of the source archive alone establishes only that a backup exists. [Backup fields](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/backup.go)

## Scheduled jobs, tasks and logs

Use `jobs.list` with `info` then `jobs.info` with the exact `id`. For `jobs.create` and `jobs.update`, use `name`, `type`, `spec` and the type-specific settings. For enable/disable, `jobs.status` takes `id` and `status` (`Enable` or `Disable`). Verify the resulting schedule and status. For `jobs.run`, record the latest execution first, submit the job `id`, then poll `jobs.records` using `cronjobID` until a new matching execution appears. `jobs.log` takes the execution record's `id`.

`tasks.list` accepts `taskID`, `status`, `type` and pagination. Match the returned task's `id` to the submitted task ID. Use `tasks.log` with `taskID` and `latest: true` for recent lines. A missing record immediately after submission can indicate task registration delay. Continue with bounded polling and target-specific readback; report unresolved outcomes if access or the deadline prevents verification. Use `logs.system` for system diagnostics filtered by `service`, `keyword`, `startTime` and `endTime`. [Task and log routes](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/router/ro_log.go)
