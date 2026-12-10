# 1Panel Skills

每个子目录都是一个可独立安装的 Skill。

| Skill | 用途 |
| --- | --- |
| [1Panel App Builder](1panel-app-builder/README.md) | 从 GitHub 项目、Compose 文件或 `docker run` 命令制作和校验 1Panel 本地应用包。 |
| [1Panel-DevOps](1panel-devops/README.md) | 连接 1Panel 面板，检查节点访问权限，管理应用、容器、网站、数据库和计划任务。 |

## 安装

只需将所需 Skill 的完整子目录安装到客户端的技能目录。以 Pi 为例，在解压后包含 `1panel-app-builder/` 的目录中运行：

```bash
mkdir -p ~/.pi/agent/skills
cp -R 1panel-app-builder ~/.pi/agent/skills/
```

在自己的工作目录打开 Pi，输入 `/skill:1panel-app-builder 把当前目录的 compose.yaml 打包成 1Panel 应用`。安装 DevOps 时将 `1panel-devops/` 复制到同一技能目录，使用 `/skill:1panel-devops 检查测试面板的连接` 调用。如果已有指向旧 `skills/` 的开发用软链接，请将链接目标更新为 `skills/1panel-app-builder/`。[Builder 使用说明](1panel-app-builder/README.md)
