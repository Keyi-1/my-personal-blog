# Keyi 网站部署与恢复

面向阿里云 ECS 西南 1（成都）、Ubuntu 24.04 LTS（x86_64）、Node.js 22、Caddy 和 systemd。以下示例使用 `/opt/keyi-site` 存放代码，`/var/lib/keyi-site/site.db` 存放可写数据库。按中国内地流程办理 ICP 备案，通过后再公开网站。 [阿里云备案说明](https://help.aliyun.com/zh/icp-filing/basic-icp-service/getting-started/quick-start-for-icp-filing-for-personal-websites)

## 1. 确认登录并准备发布包

1. 当前从 Workbench 私网登录验证接续。保留现有 SSH 会话，先在控制台核对 RDP 规则和 Workbench 专用规则的当前状态。确保入方向允许 `100.104.0.0/16` 访问 TCP `22`，再另开一个 Workbench 会话并选择私网 IP。登录后执行 `whoami` 和 `sudo -v`。确认新会话可用，且后续的文件传输也有可用通道后，再移除允许所有公网 IP 的 SSH 规则，并重新建立私网会话验证。若私网验证失败，继续使用原会话排查。 [阿里云 Workbench 安全组设置](https://help.aliyun.com/zh/ecs/user-guide/workbench-overview/)
2. 在本地运行 `npm ci`、`npm run vendor:web`、`npm test` 和 `npm audit`。已经随源码收录的 `public/vendor/web` 为浏览器使用的本地依赖。服务器只安装运行时依赖。
3. 从当前项目打包 `public`、`server`、`scripts`、`package.json`、`package-lock.json`。在本机用 `npm run export-content -- C:\path\keyi-content-backup.json` 导出普通内容，以权限受控的方式传到服务器的登录用户目录。备份与 `.env` 应放在网站公开目录之外。新版内容包包含发布文章和草稿、清单、书单与影单、相册和天气地点。软删除历史与原始记录版本号随完整数据库备份保存。普通内容包只包含业务数据，其中天气地点和相册仅交付给站点管理员。
4. 先用 `127.0.0.1:3000` 做服务器内验收。中国内地实例保持公网 TCP `80`、`443` 关闭，备案完成后再进入域名与 HTTPS 步骤。

## 2. 安装运行环境并导入内容

先用 `free -h`、`node -v` 和 `caddy version` 核对实例现状。按需从签名软件源安装 Node.js 22 和 Caddy。Ubuntu 的 `build-essential` 和 `python3` 可用于 npm 原生依赖回退编译，`sqlite3` 用于恢复演练。 [NodeSource 安装说明](https://github.com/nodesource/distributions/blob/master/DEV_README.md) · [Caddy 安装说明](https://caddyserver.com/docs/install)

```bash
node -v
sudo useradd --system --user-group --home-dir /var/lib/keyi-site --shell /usr/sbin/nologin keyisite
sudo install -d -o keyisite -g keyisite -m 0750 /var/lib/keyi-site
```

用部署用户把发布包解到 `/opt/keyi-site`，让服务用户可以读代码目录，再执行：

```bash
cd /opt/keyi-site
npm ci --omit=dev
sudo install -o keyisite -g keyisite -m 0600 "$HOME/keyi-content-backup.json" /var/lib/keyi-site/import.json
sudo -u keyisite env DATABASE_PATH=/var/lib/keyi-site/site.db npm run import-local -- /var/lib/keyi-site/import.json --dry-run
sudo -u keyisite env DATABASE_PATH=/var/lib/keyi-site/site.db npm run import-local -- /var/lib/keyi-site/import.json --apply
sudo -u keyisite env DATABASE_PATH=/var/lib/keyi-site/site.db npm run create-admin -- --username keyi
```

`--dry-run` 会验证照片及其余内容并显示计数和目标状态。确认输出后再执行 `--apply`。同一内容可重复提交，已有内容的数据库会拒绝不同的导入。浏览器里旧版的导入按钮仍用于 v1 文章与清单，完整 v2 包使用命令行。密码由管理员在私有 SSH 会话里输入。导入完成后，可将临时导入文件从服务器转移到私有备份位置。

## 3. systemd 和 Caddy

创建权限为 `0600`、由 `root` 持有的 `/etc/keyi-site.env`：

```dotenv
NODE_ENV=production
PORT=3000
DATABASE_PATH=/var/lib/keyi-site/site.db
TRUST_PROXY=1
CSP_MODE=report-only
# 如需实时 Steam 数据，在本机环境文件中添加 STEAM_API_KEY。
```

创建 `/etc/systemd/system/keyi-site.service`：

```ini
[Unit]
Description=Keyi personal website
After=network.target

[Service]
User=keyisite
WorkingDirectory=/opt/keyi-site
EnvironmentFile=/etc/keyi-site.env
ExecStart=/usr/bin/node /opt/keyi-site/server/index.js
Restart=on-failure
UMask=0077

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now keyi-site
curl -fsS http://127.0.0.1:3000/api/health
ss -ltn '( sport = :3000 )'
```

确认数据库状态为 `ok`，监听地址为 `127.0.0.1:3000`。符合公开上线条件后，开放公网 TCP `80`、`443`。在 `/etc/caddy/Caddyfile` 添加站点，并将 DNSPod 的 `@` A 记录改为新服务器公网 IPv4：

```caddyfile
keyisme.top {
    reverse_proxy 127.0.0.1:3000
}
```

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
curl -fsSI https://keyisme.top/
```

用 HTTPS 验证首页、日夜切换、旧文章内的图和数学公式、管理台登录与写入、相册上传、天气和音乐入口。浏览器控制台与 `sudo journalctl -u keyi-site --since '30 min ago'` 可查看报告。服务只记录 CSP 指令名，省略访客 URL、样本和其他正文。`style-src-attr` 保留 KaTeX 和页面动态样式所需的内联样式属性，脚本和样式表均从本站加载。远程 HTTPS 图片和 YouTube 无痕嵌入保留。

确认以上关键操作没有拦截后，将 `/etc/keyi-site.env` 的 `CSP_MODE` 改为 `enforce`，执行 `sudo systemctl restart keyi-site`，重复验收。用 `curl -fsSI https://keyisme.top/` 确认返回 `Content-Security-Policy`。发现兼容性回归时可改回 `report-only`、重启、定位指令后再重新启用。

## 4. 自动备份和恢复

创建私有目录 `sudo install -d -o keyisite -g keyisite -m 0700 /var/backups/keyi-site`。以下服务使用 SQLite 在线备份 API，备份包含 WAL 中已经提交的数据，经 `quick_check` 后才发布。完整数据库副本包含管理员哈希、登录会话等私有数据，应按凭据资料保护和异地存放。

`/etc/systemd/system/keyi-backup.service`

```ini
[Unit]
Description=Back up Keyi SQLite database

[Service]
Type=oneshot
User=keyisite
WorkingDirectory=/opt/keyi-site
EnvironmentFile=/etc/keyi-site.env
ExecStart=/usr/bin/node /opt/keyi-site/scripts/backup-sqlite.js /var/backups/keyi-site
UMask=0077
```

`/etc/systemd/system/keyi-backup.timer`

```ini
[Unit]
Description=Daily SQLite backup for Keyi

[Timer]
OnCalendar=daily
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl start keyi-backup.service
sudo systemctl enable --now keyi-backup.timer
sudo systemctl list-timers keyi-backup.timer
sudo journalctl -u keyi-backup.service -n 20 --no-pager
```

保留近期备份和一份加密的异地副本，按月检查磁盘空间和恢复能力。演练时先把副本复制到隔离目录，再把独立测试进程的 `DATABASE_PATH` 指向它，检查日期、正文、相册和天气。实际恢复时，先备份现有数据库并停止 `keyi-site`，将原数据库及同名 `-wal`、`-shm` 文件一并移到私有留存目录。用检查通过的备份生成新的 `site.db`，设为 `keyisite:keyisite`、权限 `0600`。备份含旧会话时，在启动前用 `sqlite3` 对恢复目标执行 `DELETE FROM sessions;`。最后启动服务并再次检查 `/api/health`、线上页面和管理员登录。旧文件保留到验收结束。
