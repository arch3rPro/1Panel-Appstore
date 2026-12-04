# WeChat MP Tools

微信公众号文章抓取、离线归档与 RSS 订阅服务端，来自 [x554960766/wechat-mp-tools](https://github.com/x554960766/wechat-mp-tools)（MIT）。

上游提供两套 Dockerfile：公众号 + RSS 精简版（`deploy/docker/Dockerfile`，入口 `app_mp.py`，剔除抖音/快手/小红书/B站/视频号/转码模块）和全功能版（`Dockerfile.full`，入口 `app.py`，约 1.6 GB）。本包用的是精简版，镜像由本仓库自行构建，不含 Chromium，因此 PDF 导出不可用。

## 与 WeRSS 的区别

本仓库另有一个 `we-mp-rss`（上游 rachelos/we-mp-rss）。两者都能抓公众号并输出 RSS，主要差别：

- WeChat MP Tools 多了离线归档（HTML / Markdown 导出）、多账号池轮换与负载均衡、`-2014` 频控本地冷却与 `-2041` 会话自愈。
- WeRSS 走别人的镜像、直接可拉；本包是自建镜像，版本跟进需要手动重建。

如果只需要一个稳定的公众号 RSS，`we-mp-rss` 更省事；如果要批量归档历史文章、或者同时关注多个号且担心风控，本包更合适。

## 安装参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| Web 端口 | 5200 | 1Panel 自动分配 |
| 管理后台密码 | 留空 | 可选。设置后 Web 后台启用 HTTP Basic 认证（用户名任意，密码即此值）。RSS 订阅不受影响 |
| RSS 访问令牌 | 留空 | 可选。设置后订阅链接需追加 `?token=<值>` |
| RSS 对外地址 | 留空 | 可选。反代场景填 `https://rss.example.com`，用于生成链接与图片地址 |
| 数据库类型 | sqlite | sqlite 存 `./data/wechat_tools.db`，无需额外服务；mysql 需填下面五项 |
| MySQL 地址 / 端口 / 用户 / 密码 / 库名 | 空 / 3306 / root / 空 / wechat_tools | 仅 `DB_TYPE=mysql` 时生效 |

`ADMIN_PASSWORD` 留空意味着 Web 后台无认证，局域网内任何人可直接打开。服务可被外网访问时请务必设置，或者只反代 RSS 相关路径。

## 使用流程

1. 安装后打开 `http://<你的IP>:<端口>`。
2. 左侧「账号池」扫码添加公众号登录账号。建议加 2~3 个，系统会自动轮换并退避，单账号大批量抓取容易触发频控。
3. 在关注列表里选择公众号，按时间范围或数量采集，已下载文章会自动跳过。
4. 在 RSS 页面获取单号或聚合订阅链接，填入阅读器。

健康检查地址 `GET /healthz` 返回 `{"status":"ok","version":"..."}`，1Panel 安装后可用它确认服务已启动。

## 数据与备份

容器只挂载一个目录：

```
./data  ->  /app/data
```

里面包含登录凭据、`app_settings.json`、SQLite 数据库、下载的文章与 RSS 缓存。备份这个目录即可，不涉及其它路径。

## 版本说明

当前固定版本 `2.3.10`。`latest` 目录使用 `vuldocker/wechat-mp-tools:latest` 滚动标签，升级前请先备份 `./data`。

本包为源码构建应用，不在自动更新清单内（镜像需重新构建，更新器只能改 compose 里的 tag）。上游发新版本后需要手动重建镜像并更新版本目录。

## 风险提示

镜像由本仓库从上游 MIT 源码构建，不是上游官方发布物。第三方镜像的安全性与合规性请自行评估。抓取公众号内容请遵守微信的服务协议与相关法律法规，本项目声明仅供个人学习与离线备份使用。
