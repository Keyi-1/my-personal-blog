# Keyi 的个人网站

这是一个无需构建工具即可打开的初版原型，当前包含：

- 中文个人主页与“月光虚拟舞台”视觉方向
- 明暗模式切换
- 博客文章列表、文章阅读、Markdown 实时预览
- `.md` / `.markdown` 文件导入
- 本地图片插入、Markdown 图片展示
- KaTeX 数学公式渲染
- Steam 最近游戏展示，并为服务端真实数据预留接口
- 浏览器定位、天气和“省 · 市”反向地理编码
- 公开 To-do List、本地保存与截止日期管理
- 自动跟随当前月份、可前后翻月的公开清单月历

## 运行

需要 Node.js 当前 LTS。首次运行：

```bash
npm install
copy .env.example .env
npm run create-admin -- --username keyi
npm start
```

初始化管理员时，在密码提示处输入 `Keyi8051`；密码只会以 Argon2id 哈希写入本地数据库。随后访问 `http://localhost:3000`。仅查看静态原型时，也可以直接打开 `public/index.html`，但此时登录、会话和服务端接口不可用。

当前文章、图片和 To-do 数据仍保存在浏览器 `localStorage` 中，仅用于原型体验；管理员认证与 SQLite 会话服务已接入，正式内容持久化仍按后续阶段迁移。

前端会优先读取 `/api/steam/recent`，支持 `{ "games": [...] }` 或 Steam 原始的 `{ "response": { "games": [...] } }` 数据结构。接口不可用时会自动显示演示游戏。Steam Web API Key 必须只保存在服务端环境变量中，不能写入 `app.js`。

## 后续接入

1. 已完成服务端和管理员认证骨架（详细方案见下文）。
2. 将文章与 To-do 从 `localStorage` 迁移到数据库。
3. 在服务端实现 `/api/steam/recent`，使用 `76561199761105916` 调用 Steam 的 `GetRecentlyPlayedGames`。
4. 增加图片对象存储和 Markdown 图片 URL 替换。
5. 部署后绑定域名。

## 增加服务端和管理员认证方案

### 1. 目标与边界

当前项目是由 `index.html`、`styles.css` 和 `app.js` 组成的纯静态单页应用，管理台直接包含在页面中；任何访客都能打开管理台，文章与 To-do 的增删改也只会修改访客自己的 `localStorage`。因此，隐藏按钮或在前端比较密码都不能构成真正的权限控制。

本阶段的目标是：

- 增加一个与页面同源的服务端，统一托管静态文件和 `/api/*` 接口。
- 建立单管理员登录、退出、会话查询和服务端权限校验。
- 未登录访客只能读取公开内容；只有登录后的管理员能调用写接口和进入可操作的管理台。
- 为后续文章、To-do、图片和 Steam 接口迁移建立稳定的 API 与安全边界。

本阶段不把“仅在浏览器本地保存”包装成“已经安全”。在第 2 阶段完成数据库迁移前，认证只保护服务端写接口和管理台入口，原有 `localStorage` 内容仍不是跨设备的正式数据源。建议连续完成本阶段和数据库迁移后再公开部署管理功能。

### 2. 推荐技术路线

采用单体、同源部署，避免为这个个人网站过早拆分前后端：

- 运行时：Node.js 当前 LTS。
- HTTP 服务：Express；负责静态文件、JSON API、安全响应头和统一错误处理。
- 认证数据：SQLite。个人网站单实例部署足够轻量，备份也简单。
- 密码：只保存 Argon2id 哈希，绝不保存明文密码。
- 登录状态：使用服务端会话，浏览器只保存随机会话 ID Cookie；不把 JWT、密码或管理员标记放进 `localStorage`。
- 部署：反向代理或托管平台负责 HTTPS，Node 服务只暴露一个应用端口。

若未来改成无状态 Serverless 或多实例部署，应把 SQLite 和内存限流分别替换为托管 PostgreSQL 与共享会话/限流存储；API 契约可以保持不变。

建议目录调整为：

```text
.
├─ public/
│  ├─ index.html
│  ├─ app.js
│  ├─ styles.css
│  ├─ assets/
│  └─ vendor/
├─ server/
│  ├─ index.js              # 启动服务、静态文件与中间件
│  ├─ config.js             # 校验环境变量，不提供危险默认值
│  ├─ db.js                 # SQLite 连接、迁移与事务
│  ├─ auth/
│  │  ├─ routes.js          # 登录、退出、会话查询
│  │  ├─ service.js         # 密码验证、会话创建/撤销
│  │  └─ middleware.js      # requireAdmin、CSRF/Origin 校验
│  └─ routes/               # 后续 posts、todos、steam、uploads
├─ migrations/
├─ scripts/
│  └─ create-admin.js       # 交互式创建/重置唯一管理员
├─ data/                    # 本地数据库；加入 .gitignore
├─ .env.example
└─ package.json
```

静态资源移入 `public/` 后，页面相对路径不变。开发和生产都必须通过服务端 URL 访问，不再以双击 `index.html` 作为完整功能的运行方式。

### 3. 认证模型

本站按“一个站点、一个管理员”设计，不开放注册、找回密码或多角色权限：

1. 部署者在服务器执行 `create-admin` 脚本，交互式输入用户名和密码。
2. 脚本校验密码强度，生成 Argon2id 哈希并写入 `admins` 表；密码不出现在命令参数、Git 或日志中。
3. 登录成功后，服务端生成至少 32 字节的密码学随机令牌；数据库只保存令牌摘要，原始令牌通过 Cookie 返回。
4. 后续请求由 `requireAdmin` 读取 Cookie、校验会话是否存在及过期，并把管理员身份挂到请求上下文。
5. 退出时删除当前会话并清除 Cookie；重置密码时撤销该管理员的所有现有会话。

Cookie 建议配置：

```text
名称：keyi_session
HttpOnly：true
Secure：生产环境为 true
SameSite：Lax
Path：/
Max-Age：7 天（每次有效访问可滑动续期，但总寿命不超过 30 天）
```

选择服务端会话而非前端 JWT，是因为本站没有跨域客户端；它能立即撤销登录状态，也不会把长期凭据暴露给 JavaScript。

### 4. 数据表

本阶段先建立认证所需的两张表，后续数据库迁移再增加 `posts`、`todos` 和 `media`：

```sql
CREATE TABLE admins (
  id            INTEGER PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE TABLE sessions (
  id           INTEGER PRIMARY KEY,
  admin_id     INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_hash   TEXT NOT NULL UNIQUE,
  csrf_hash    TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at   TEXT NOT NULL
);
```

时间统一以 UTC ISO 8601 保存。服务启动时执行带版本号的迁移，不在请求处理中临时建表。数据库文件、日志、会话密钥和 `.env` 必须加入 `.gitignore`。

### 5. API 契约

所有接口使用 JSON，成功返回 `2xx`，业务或校验失败使用明确的 `4xx`；错误格式统一为：

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "用户名或密码错误"
  }
}
```

认证接口：

| 方法 | 路径 | 权限 | 用途 |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | 公开 | 校验用户名和密码，设置会话 Cookie，返回管理员基本信息与 CSRF token |
| `GET` | `/api/auth/session` | 公开 | 返回 `{ "authenticated": false }`，或当前管理员和 CSRF token |
| `POST` | `/api/auth/logout` | 管理员 | 撤销当前会话并清除 Cookie |
| `GET` | `/api/health` | 公开 | 仅报告服务与数据库是否可用，不泄露配置和异常堆栈 |

登录请求与成功响应示例：

```json
{
  "username": "keyi",
  "password": "由密码管理器生成的高强度密码"
}
```

```json
{
  "authenticated": true,
  "admin": { "username": "keyi" },
  "csrfToken": "一次会话内使用的随机值"
}
```

后续内容接口按权限拆分：

| 方法 | 路径 | 权限 | 用途 |
| --- | --- | --- | --- |
| `GET` | `/api/posts` | 公开 | 读取已发布文章列表 |
| `GET` | `/api/posts/:id` | 公开 | 读取单篇已发布文章 |
| `POST` | `/api/posts` | 管理员 | 新建文章 |
| `PUT` | `/api/posts/:id` | 管理员 | 更新文章 |
| `DELETE` | `/api/posts/:id` | 管理员 | 删除文章 |
| `GET` | `/api/todos` | 公开 | 读取公开清单 |
| `POST` | `/api/todos` | 管理员 | 新建清单项 |
| `PATCH` | `/api/todos/:id` | 管理员 | 修改完成状态、文字或日期 |
| `DELETE` | `/api/todos/:id` | 管理员 | 删除清单项 |

服务端是最终权限边界：即使访客手工显示管理台、伪造按钮或直接调用接口，所有写请求也必须再次经过 `requireAdmin`。不能依赖前端是否展示按钮来判断权限。

### 6. 前端改造点

尽量保留现有 DOM、样式和 Markdown 渲染代码，只替换“打开管理台”和“持久化数据”的边界：

1. 页面启动时请求 `GET /api/auth/session`，在内存中保存 `authenticated`、管理员信息和 CSRF token。
2. “管理台”按钮仍可保留；未登录时打开登录对话框，登录成功后再打开现有 `#manager-modal`。
3. 管理台标题区域增加登录身份与“退出”按钮；会话失效时关闭管理台并回到登录状态。
4. `savePost`、`deletePost`、To-do 新增/切换/删除逐步改为调用对应 API；写请求都携带 `Content-Type: application/json` 和 `X-CSRF-Token`。
5. API 返回 `401` 时统一显示“登录已过期，请重新登录”；返回 `403` 时提示请求校验失败；网络错误不能假装保存成功。
6. 保存按钮在请求期间禁用，成功后重新拉取服务端数据，避免快速重复点击和前端状态与数据库不一致。
7. 保留“下载 Markdown 备份”作为本地兜底能力；不要把密码、会话 ID 或 CSRF token写入 `localStorage`。

建议增加一个轻量 `apiFetch` 封装，集中处理 JSON、CSRF、`401` 和错误消息，避免每个事件监听器重复实现认证逻辑。

### 7. 安全要求

- 全站仅通过 HTTPS 部署；生产环境若收到非 HTTPS 流量，由代理重定向。
- 使用 `helmet` 或等价中间件设置安全响应头，并根据现有 CDN 脚本和图片来源配置明确的 CSP；上线前优先把第三方脚本固定版本并迁为本地静态资源。
- 所有写接口同时检查有效会话、CSRF token 和同源 `Origin`；Cookie 的 `SameSite` 只是额外防线。
- 登录接口按 IP 与用户名组合限流，例如连续失败后指数退避；响应统一使用“用户名或密码错误”，避免枚举账号。
- 请求体设置合理上限；用户名、标题、简介、正文、To-do 文本和日期均在服务端做类型、长度与格式校验。
- 日志记录时间、请求 ID、路由、状态码和登录成功/失败事件，但不记录密码、Cookie、CSRF token、Markdown 正文或完整 IP。
- SQL 一律使用参数化查询；错误响应不返回堆栈、SQL、文件路径或环境变量。
- Markdown 仍在浏览器使用 DOMPurify 清洗；未来若服务端生成 HTML，也必须在服务端增加独立清洗，不能信任数据库里的 Markdown。
- 定期清理过期会话；管理员密码重置、疑似泄露或部署密钥轮换后撤销全部会话。
- `STEAM_API_KEY`、会话相关密钥和部署配置只放环境变量，`.env.example` 只保留变量名与说明。

建议的环境变量：

```dotenv
NODE_ENV=development
PORT=3000
DATABASE_PATH=./data/site.db
SESSION_TTL_DAYS=7
TRUST_PROXY=0
STEAM_API_KEY=
STEAM_ID=76561199761105916
```

管理员密码不放进环境变量；由初始化脚本写入密码哈希。部署在反向代理后时，再按实际代理层级设置 `TRUST_PROXY`，不能直接无条件信任所有代理头。

### 8. 分阶段实施顺序

#### 阶段 A：服务端骨架

- 移动现有静态文件到 `public/`，建立启动脚本和配置校验。
- 服务端提供静态文件、SPA 回退、`/api/health`、404 与统一错误响应。
- 保证首页、文章路由、主题、天气、雨滴效果和 Steam 演示回退与当前表现一致。

#### 阶段 B：管理员认证

- 建立数据库迁移、`admins`/`sessions` 表和 `create-admin` 脚本。
- 实现登录、会话查询、退出、过期清理、限流、CSRF 与 `requireAdmin`。
- 增加登录界面并按会话状态控制管理台；验证直接调用受保护测试接口会返回 `401/403`。

#### 阶段 C：接入正式写接口

- 先迁移文章，再迁移 To-do，避免一次改动所有状态逻辑。
- 提供一次性迁移工具，把某个受信任浏览器导出的 `keyi-posts`、`keyi-post-overrides`、`keyi-deleted-posts` 和 `keyi-todos` 合并、校验后写入数据库。
- 迁移前生成 JSON/Markdown 备份；导入操作必须幂等，以文章 ID 和 To-do ID 防止重复写入。
- 数据核对完成后删除生产路径中的 `localStorage` 写逻辑，只保留首次迁移提示或显式的本地备份功能。

#### 阶段 D：上线加固

- 配置 HTTPS、CSP、安全响应头、可信代理和生产日志。
- 设置 SQLite 数据库与上传文件的定时备份，并实际演练恢复。
- 创建生产管理员，使用密码管理器保存高强度密码；检查 Git 历史和部署日志中没有密钥。
- 完成认证、权限、数据迁移和回归测试后，再对公网开放管理入口。

### 9. 测试与验收标准

自动化测试至少覆盖：

- 正确密码能登录；错误密码、未知用户和空输入均失败，且错误信息不暴露账号是否存在。
- Cookie 具备预期属性；会话过期、退出、密码重置后都不能继续访问受保护接口。
- 未登录写请求返回 `401`；已登录但缺少/伪造 CSRF token 的写请求返回 `403`；合法管理员请求成功。
- 登录限流生效，且不会影响公开文章、To-do 和健康检查接口。
- 服务重启后有效会话仍按设计可用，过期会话会被清理。
- 输入超长字段、错误日期、未知 JSON 字段和非法 ID 时返回稳定的 `400/404`，服务不崩溃。
- 登录前无法执行文章和 To-do 写操作；登录后原有新增、编辑、删除、Markdown 预览和日历联动都正常。
- API 或网络失败时页面给出明确提示，不会显示虚假的“保存成功”。

最终验收以服务端行为为准：访客即使绕过前端 UI，也不能改变任何正式数据；管理员可以在新浏览器登录并看到同一份数据；重启服务或清空浏览器存储不会丢失已迁移内容。

### 10. 完成定义

只有同时满足以下条件，路线图第 1 项才可标记完成：

- 网站必须通过服务端启动，公开页面功能无回归。
- 生产环境存在通过初始化脚本创建的唯一管理员，仓库中没有明文凭据。
- 登录、会话查询、退出、过期、限流、CSRF 和服务端授权均已实现并通过测试。
- 管理台不会在未认证状态下执行写操作，所有正式写接口都由服务端强制鉴权。
- README 中补充实际启动、初始化管理员、备份恢复和部署命令。

“文章与 To-do 已跨设备持久化”属于路线图第 2 项；但公网部署管理功能时，应把第 1、2 项视为一个连续发布单元，避免出现“有登录界面、数据却仍只保存在本机浏览器”的半成品状态。
