# 1Panel-DevOps

通过 1Panel API 管理面板节点、应用、容器、网站、证书、数据库、备份和计划任务。需要 Node.js 20 或更高版本。

将 `1panel-devops/` 复制到客户端的技能目录。在 Pi 中可以输入 `/skill:1panel-devops 检查生产面板的连接和访问权限`。

## 连接配置

在面板中启用 API，设置 Key、有效期和客户端 IP 白名单。使用面板服务地址。TLS 默认校验证书，私有 CA 可在启动 Node 前通过 `NODE_EXTRA_CA_CERTS` 指定。默认使用 HMAC-SHA256，旧面板可以在其连接上设置 `"auth": "md5"`。签名使用秒级时间戳，请保持两端时钟同步。[官方 API 手册](https://docs.fit2cloud.com/1panel/dev_manual/api_manual)

以 Pi 的安装位置为例，以下命令在本机终端执行。`configure` 隐藏密钥输入，保存后可按名称调用面板。

```bash
cli="$HOME/.pi/agent/skills/1panel-devops/scripts/cli.mjs"
node "$cli" configure --panel 测试 --url https://test.example.com:8443 --default
node "$cli" check --panel 测试
node "$cli" panels
```

也可以直接设置 `ONEPANEL_BASE_URL` 和 `ONEPANEL_API_KEY`，无命名连接时自动识别为 `env`。在已有连接中使用这组变量，可以显式指定 `urlEnv` 和 `keyEnv`。

多个面板默认使用 `~/.config/1panel-devops/config.json`，支持 `XDG_CONFIG_HOME`。`ONEPANEL_CONFIG` 可指定其他配置文件位置。手工配置示例：

```json
{
  "defaultPanel": "测试",
  "panels": {
    "测试": { "url": "https://test.example.com:8443", "keyEnv": "STAGING_PANEL_KEY" },
    "生产": { "urlEnv": "PRODUCTION_PANEL_URL", "keyFile": "keys/production" },
    "备份": {
      "urlFile": "existing.json", "urlField": "backup.endpoint",
      "keyFile": "existing.json", "keyField": "backup.token"
    }
  }
}
```

地址和密钥各选一个来源。配置值对应 `url` 和 `apiKey`，环境变量对应 `urlEnv` 和 `keyEnv`，文件对应 `urlFile` 和 `keyFile`。文件相对路径从配置文件所在目录解析。纯文本文件读取整段值，JSON 文件用点分字段选择值。含密钥的文件请设为 `0600`。用 `configure --panel 名称 --input 文件` 可以导入上例中的单条连接对象，并立即测试；使用外部来源时保存的是引用。

## 检查与运维

```bash
node "$cli" nodes.list --panel 生产
node "$cli" check --panel 生产 --node 广州
node "$cli" apps.list --panel 生产 --node 广州
node "$cli" actions
```

`check` 分别测试节点指标、应用、容器、网站和计划任务的读取，返回检查时间、认证结果和每项反馈。`panels --node 广州` 可查看该节点上次检查结果。`check` 还会列出同一连接和节点上曾实际受理、核验或明确拒绝的变更及时间。初次配置失败可保留待验证连接。替换已保存配置时，新连接通过认证后才写入。如果密钥来自外部文件或环境变量，通过更新来源再执行 `check` 复测。连接地址、签名方式或密钥变化后需要重新验证。

常用请求包括“刷新测试机的本地商店并安装指定版本”“查昨晚备份的执行记录”“重启广州节点的指定容器并检查状态”。查询可使用默认面板，多面板变更需要明确目标。应用卸载默认保留数据库、备份和镜像。各模块的输入及结果核验见[操作参考](references/operations.md)。
