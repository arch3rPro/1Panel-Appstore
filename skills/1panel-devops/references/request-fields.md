# Request fields

Path arguments and list defaults appear in `actions`. The table lists additional fields explicitly marked required on upstream request structs. Embedded fields, operation-specific choices and optional settings are described in the linked definitions. Check the target panel schema for version differences.

| Action | Additional required fields | Upstream request |
| --- | --- | --- |
| `monitor.history` | `param` | [dto.MonitorSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/monitor.go#L5) |
| `apps.catalog` | — | [request.AppSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/app.go#L9) |
| `apps.sync-local` | — | [dto.OperateWithTask](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/common_req.go#L81) |
| `apps.sync-remote` | — | [dto.OperateWithTask](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/common_req.go#L81) |
| `apps.list` | — | [request.AppInstalledSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/app.go#L66) |
| `apps.versions` | `appInstallID` | [request.AppUpdateVersion](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/app.go#L162) |
| `apps.install` | `appDetailId`, `name` | [request.AppInstallCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/app.go#L19) |
| `apps.configure` | `installId`, `params` | [request.AppInstalledUpdate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/app.go#L135) |
| `containers.list` | — | [dto.PageContainer](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/container.go#L7) |
| `containers.logs` | `container` | [dto.ContainerLog](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/container.go#L358) |
| `containers.operate` | `names`, `operation` | [dto.ContainerOperation](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/container.go#L217) |
| `compose.list` | — | [dto.SearchWithPage](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/common_req.go#L3) |
| `compose.deploy` | `from` | [dto.ComposeCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/container.go#L319) |
| `compose.update` | `name`, `path`, `content` | [dto.ComposeUpdate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/container.go#L339) |
| `compose.operate` | `name`, `operation` | [dto.ComposeOperation](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/container.go#L330) |
| `sites.list` | — | [request.WebsiteSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L7) |
| `sites.create` | `type`, `alias`, `webSiteGroupID` | [request.WebsiteCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L26) |
| `sites.update` | `id`, `primaryDomain` | [request.WebsiteUpdate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L111) |
| `sites.operate` | `id` | [request.WebsiteOp](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L128) |
| `sites.add-domains` | `websiteID`, `domains` | [request.WebsiteDomainCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L192) |
| `sites.proxies` | `id` | [request.WebsiteProxyReq](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L321) |
| `sites.update-proxy` | `id`, `operate`, `name`, `match`, `proxyPass`, `proxyHost` | [request.WebsiteProxyConfig](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L272) |
| `sites.set-https` | `id` (also used as `websiteId`) | [request.WebsiteHTTPSOp](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website.go#L213) |
| `certs.list` | — | [request.WebsiteSSLSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website_ssl.go#L5) |
| `certs.create` | `primaryDomain`, `provider`, `acmeAccountId` | [request.WebsiteSSLCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website_ssl.go#L17) |
| `certs.obtain` | `ID` | [request.WebsiteSSLApply](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/website_ssl.go#L50) |
| `db.instances` | — | [dto.DatabaseSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/database.go#L389) |
| `db.mysql-list` | `database` | [dto.MysqlDBSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/database.go#L30) |
| `db.mysql-create` | `name`, `from`, `database`, `format`, `permission` | [dto.MysqlDBCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/database.go#L61) |
| `db.pg-list` | `database` | [dto.PostgresqlDBSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/database_postgresql.go#L5) |
| `db.pg-create` | `name`, `from`, `database` | [dto.PostgresqlDBCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/database_postgresql.go#L35) |
| `db.mongo-list` | `database` | [dto.MongodbDBSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/database.go#L209) |
| `db.mongo-create` | `name`, `from`, `database`, `username`, `password`, `permission` | [dto.MongodbDBCreate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/database.go#L229) |
| `backup.records` | `type` | [dto.RecordSearch](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/backup.go#L93) |
| `backup.create` | `type` | [dto.CommonBackup](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/backup.go#L67) |
| `backup.restore` | `downloadAccountID`, `type` | [dto.CommonRecover](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/backup.go#L80) |
| `jobs.list` | — | [dto.PageCronjob](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/cronjob.go#L10) |
| `jobs.info` | `id` | [dto.OperateByID](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/common_req.go#L35) |
| `jobs.create` | `name`, `type`, `spec` | [dto.CronjobOperate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/cronjob.go#L51) |
| `jobs.update` | `name`, `type`, `spec` | [dto.CronjobOperate](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/cronjob.go#L51) |
| `jobs.status` | `id`, `status` | [dto.CronjobUpdateStatus](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/cronjob.go#L104) |
| `jobs.run` | `id` | [dto.OperateByID](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/common_req.go#L35) |
| `jobs.records` | — | [dto.SearchRecord](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/cronjob.go#L230) |
| `jobs.log` | `id` | [dto.OperateByID](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/common_req.go#L35) |
| `tasks.list` | — | [dto.SearchTaskLogReq](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/logs.go#L9) |
| `tasks.log` | — | [request.TaskLogReadReq](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/request/file.go#L184) |
| `logs.system` | — | [dto.SystemLogReq](https://github.com/1Panel-dev/1Panel/blob/dev-v2/agent/app/dto/logs.go#L20) |
