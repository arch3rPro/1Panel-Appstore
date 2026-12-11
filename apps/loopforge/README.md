# LoopForge

腾讯开源的编程 Agent 团队工作台。Main Bot 可在项目工作区中对话和修改代码，也可用 LOOP 把设计、实现、测试、评审和人工审批组织成可复用的交付流程。本应用包提供自托管平台版，使用上游 GHCR 发布镜像和 MySQL 8.4。[项目主页](https://github.com/Tencent/LoopForge) · [部署指南](https://github.com/Tencent/LoopForge/blob/v0.4.5/docs/deployment.md)

## 安装与首次使用

- 适用于带本地 Docker Engine 的 Linux amd64/arm64 主机。上游给单机试用的配置参考为 2 核、4 GiB 内存、20 GiB 可用磁盘；同机运行沙箱和 Chromium 时建议从 4 核、8 GiB 内存起步。
- 选择 Web 端口（默认 `18090`）和工作区父目录（默认 `/opt/loopforge-workspaces`）。应用会在父目录下按容器名创建实例目录。宿主机和平台容器使用相同的绝对路径，以便 Docker 把正确的工作区挂载到任务容器。
- 平台挂载宿主机的 `/var/run/docker.sock`，能够控制本机 Docker。请选择可信团队专用的主机。首次访问仅对管理员开放，打开 `http://服务器地址:Web端口` 注册第一个账号后，该账号即为管理员。在面板中可以关闭后续注册，并为远程访问配置 HTTPS 反向代理。已登录成员可查看实例内的项目和运行记录。
- 等待 `catalog-setup` 以退出码 0 完成，进入体验项目运行「平台验收 · 脚本与审批」。确认能看到报告、审批并继续执行。这个流程无需模型 Key；要使用编程 Agent，请在个人设置里配置对应执行器凭据，要提交 PR 则另行连接仓库。部分执行器和可选浏览器会在首次使用时下载组件。

## 数据与维护

| 位置 | 内容 |
| --- | --- |
| 实例目录 `data/mysql/` | MySQL 数据库 |
| 实例目录 `data/platform/` | 平台会话和首次启动生成的 `instance-keys.json`。恢复数据库时需配套恢复密钥，才能解密已保存的凭据 |
| 工作区父目录下的实例子目录 | 沙箱工作区、对话目录、执行器 HOME 和 CLI 缓存 |
| 实例 `.env` | 安装参数和数据库密码，应随实例安全保存 |

数据库只在实例网络内提供服务。`artifact-migration` 等待 MySQL 就绪后执行版本迁移，平台随后建表；`catalog-setup` 等待平台健康后补充观测列并导入上游流程模板和体验项目。这两个容器正常完成后会退出，可从容器日志查看结果。

备份时请一并覆盖数据库、平台目录、工作区和 `.env`。工作区位于安装目录外时，需要另外备份。升级按正式版人工维护，平台镜像、默认沙箱镜像、迁移 SQL 和模板需成套核对。此包面向新装平台；从早期原生安装迁移请先核对上游对应版本的迁移步骤。[版本记录](https://github.com/Tencent/LoopForge/blob/v0.4.5/CHANGELOG.md)

LoopForge 和随包的 SQL、图标来源于 Tencent/LoopForge，许可证和第三方声明见本目录的 `LICENSE`、`THIRD_PARTY_NOTICES.md`。部署方自行评估所用第三方镜像及其更新。
