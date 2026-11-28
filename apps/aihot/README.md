# AIHOT

AIHOT 是数字生命卡兹克开源的行业热点网站引擎，支持信源采集、AI 预筛和评分、事件聚簇、热点榜及日报。默认模板站点名称为 MyHOT。

- 上游项目：https://github.com/KKKKhazix/AIHOT
- 部署文档：https://github.com/KKKKhazix/AIHOT/blob/main/docs/deploy.md
- 应用镜像：`vuldocker/aihot:latest`，由本应用商店维护者自行构建，非上游官方发布。
- 版本目录：`latest`；当前公开镜像提供 `linux/amd64`。

## 安装

1. 填写 Web 端口及实际访问地址 `SITE_URL`，例如 `http://服务器IP:3000` 或 `https://news.example.com`。链接、RSS 和 MCP 使用该地址。
2. 保留安装表单生成的随机密码和签名密钥。管理员密码至少 12 位；数据库密码仅使用字母和数字，避免数据库连接 URI 中的特殊字符。数据库密码和两个签名密钥在重建、升级时沿用。
3. 填写 OpenAI 兼容的模型接口地址、实际模型 ID 和 API Key。按服务商要求填写额外 JSON 参数；推理额度等高级选项可在安装后的 `data/backend.env` 中配置。
4. 安装后访问站点，后台入口为 `/admin`。采集和模型调用默认关闭，确认配置后在 1Panel 应用参数中分别切换为 `true` 并重建。开启后会产生模型及所启用采集服务的费用。

需要 Docker Compose v2 或更新版本。应用运行四个常驻服务（数据库、API、Worker、Web），另有一个执行迁移和示范信源初始化后退出的 `setup` 服务；成功退出是预期状态。`setup` 失败时先检查其日志，解决后重新运行初始化，再启动应用服务。

四个应用服务共用同一个镜像。数据库和后端使用应用独立的桥接网络，仅 Web 接入 `1panel-network`，只映射 Web 端口，数据库和 API 不向宿主机发布端口。

## 域名与 HTTPS

通过 1Panel OpenResty 反向代理至 Web 服务的 3000 端口，或宿主机配置的 Web 端口。将 `SITE_URL` 改为实际 HTTPS 地址，并将 `TRUST_PROXY` 设为 `true`。代理需传递 `X-Forwarded-For` 和 `X-Forwarded-Proto`。应用包不包含 Caddy。

## 数据与配置

- `./data/postgres`：PostgreSQL 17 数据。
- `./data/storage`：上传文件、图片缓存和本地备份，挂载到后端 `/data`。
- `./data/backend.env`：可选后端配置模板，可添加向量服务、代理、备份存储等参数。Compose 中明确列出的安装参数优先于此文件；Web 不读取此文件。
- 安装时 1Panel 保存的 `.env`：实际密码、模型密钥及安装参数。公开应用包仅有空字段和非敏感默认值。

安装脚本为存储目录设置 UID/GID `1000:1000`，匹配官方 Dockerfile 的 `node` 用户。不要把现有私人配置提交回应用仓库。修改后端配置后重建相关容器，使其重新载入环境变量。

## 更新与备份

`latest` 是可变标签，更新前阅读上游迁移说明，并备份数据库、存储目录及本地配置。先准备好新版镜像，再停止旧 API、Worker、Web，执行新版 `setup`；仅在迁移成功后启动新版服务。不要让旧后端与新版迁移同时运行。Worker 保留官方的 515 秒停止宽限期，停止时允许在途任务完成。

本包关闭跨版本自动更新标记。若安装的是 `latest`，手动更新仍需遵循上述迁移顺序。失败回退可能需要同时恢复数据库备份。

## 来源与许可

Copyright (c) 2026 数字生命卡兹克。上游代码采用 MIT 许可证，发布和定制时保留其 LICENSE、NOTICE 和作者署名。AIHOT 的名字和 Logo 不在该许可范围内；独立站应使用自己的名称与品牌。本包图标取自上游源码的 `site/brand/icon.png`，为随源码提供的 MyHOT 模板图标。

本包使用第三方自建镜像，镜像的安全性、可用性及合规性由使用者自行评估，使用风险由使用者承担。
