# Keyi 的个人网站

生产环境的 Ubuntu 部署、CSP 验收及 SQLite 定时备份见 [部署与恢复](DEPLOYMENT.md)。

这是一个无需构建工具即可打开的初版原型，当前包含：

- 中文个人主页与“月光虚拟舞台”视觉方向
- 明暗模式切换
- 博客文章列表、文章阅读、Markdown 实时预览
- `.md` / `.markdown` 文件导入
- 本地图片插入、Markdown 图片展示
- KaTeX 数学公式渲染
- Steam 最近游戏展示，并为服务端真实数据预留接口
- 浏览器定位、天气和“省 · 市”反向地理编码
- 公开 To-do List、数据库持久化与截止日期管理
- 自动跟随当前月份、可前后翻月的公开清单月历

## 运行

需要 Node.js 当前 LTS。首次运行：

```bash
npm install
copy .env.example .env
npm run create-admin -- --username keyi
npm start
```

内容迁移工具：先准备符合下文 `schemaVersion: 1` 格式的旧浏览器导出文件，再执行：

```bash
npm run import-local -- path/to/keyi-content-export.json --dry-run
npm run import-local -- path/to/keyi-content-export.json --apply
npm run export-content -- data/content-backup.json
```

`--apply` 只允许写入空的内容表；重复导入同一快照会按 SHA-256 幂等跳过，数据库已有内容时不会覆盖。

初始化管理员时，在密码提示处输入你自己的高强度密码；密码只会以 Argon2id 哈希写入本地数据库。随后访问 `http://localhost:3000`。仅查看静态原型时，也可以直接打开 `public/index.html`，但此时登录、会话和服务端接口不可用。

文章与 To-do 已由 SQLite 数据库统一持久化；`localStorage` 仅保存访客自己的主题偏好。首次迁移旧浏览器内容时，请按下文的导出快照与 `import-local` 流程操作。

前端会优先读取 `/api/steam/recent`，支持 `{ "games": [...] }` 或 Steam 原始的 `{ "response": { "games": [...] } }` 数据结构。接口不可用时会自动显示演示游戏。Steam Web API Key 必须只保存在服务端环境变量中，不能写入 `app.js`。

### 本地 QQ 音乐取源

在网站所在机器上安装并启动取源服务。已经在 `data/qq-music-local/` 装好依赖时，可以直接启动。

```bash
npm install --prefix ./data/qq-music-local --save-exact @yakult-green-tea/qq-music-api@3.3.9
npm run qq-music:local
```

取源服务监听 `127.0.0.1:3217`。在网站管理台的「QQ 音乐」页签扫码。取源服务会复用保存在 `data/qq-music-local/` 的加密会话，主页和文章播放器通过网站后端播放。该目录由 Git 忽略。

## 后续接入

1. 已完成服务端和管理员认证骨架（详细方案见下文）。
2. 将文章与 To-do 从 `localStorage` 迁移到数据库（详细方案见下文）。
3. 在服务端实现 `/api/steam/recent`，使用 `76561199761105916` 调用 Steam 的 `GetRecentlyPlayedGames`（详细方案见下文）。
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

## 将文章与 To-do 从 `localStorage` 迁移到数据库方案

### 1. 当前状态与迁移难点

项目已经具备 Express 服务端、SQLite 连接和管理员会话认证，但内容仍由 `public/app.js` 在浏览器启动时从以下键读取：

| 键 | 当前用途 |
| --- | --- |
| `keyi-posts` | 管理员新建的文章，以及启动时合并进去的内置文章 |
| `keyi-post-overrides` | 对 `defaultPosts` 和 `featuredPost` 的标题、简介、正文、图片覆盖 |
| `keyi-deleted-posts` | 已删除内置文章的 ID；作用类似删除标记 |
| `keyi-todos` | To-do 数组，包括文字、截止日期与完成状态 |
| `keyi-theme` | 访客自己的主题偏好，与内容无关 |

文章并不是简单读取一个数组。当前代码会执行以下合并：

```text
内置 defaultPosts
        + 管理员新建文章
        + keyi-post-overrides 覆盖
        - keyi-deleted-posts 删除标记
        + 单独定义并可能被覆盖的 featuredPost
        = 页面实际展示的文章集合
```

因此不能直接把 `keyi-posts` 原样写进数据库，否则可能出现：

- `featuredPost` 遗漏；
- 同一个内置文章重复导入；
- 已编辑的内置文章恢复成代码中的旧版本；
- 已删除的内置文章在数据库中重新出现；
- 当前数组顺序丢失；
- `media` 中的本地图片 Data URL 丢失；
- 旧 To-do 的 `due` 兼容字段没有转换成正式的 `dueDate`。

迁移必须以当前浏览器中经过合并后“用户实际看到的最终状态”为准，而不是分别搬运四个原始键。

另一个重要限制是 `localStorage` 按浏览器配置和页面来源隔离。如果历史数据是在双击 `index.html` 的 `file://` 页面、旧域名或另一个端口中创建的，改用 `http://localhost:3000` 后不一定能读取到它。导出必须在保存了正式数据的原浏览器、原用户配置和原页面来源中完成。

### 2. 目标与数据边界

迁移完成后：

- SQLite 是文章与 To-do 的唯一正式数据源。
- 所有访客无需登录即可读取已发布文章和公开 To-do。
- 只有通过现有管理员认证的请求才能新增、修改、删除或调整顺序。
- 清空浏览器存储、换浏览器或换设备不会影响正式内容。
- 服务重启后内容仍然存在，并能通过数据库备份恢复。
- `keyi-theme` 等纯个人偏好继续保留在 `localStorage`，不上传数据库。
- `defaultPosts`、`featuredPost` 和 `defaultTodos` 不再在每次页面启动时参与正式数据合并；它们只作为首次建站种子或迁移工具的兼容输入。

公开 To-do 在迁移后是只读内容。当前公开页面上的复选框和日历任务按钮会直接修改访客自己的 `localStorage`；迁移后应改成：未登录访客只能查看状态，已登录管理员才能通过 `PATCH /api/todos/:id` 切换完成状态。不能让访客直接改变全站共享数据。

### 3. 数据库结构

在现有 `admins` 和 `sessions` 表之外新增 `posts`、`todos` 与 `content_imports`。字段使用 SQLite 可稳定表达的基础类型，布尔值以带 `CHECK` 的 `INTEGER` 保存。

```sql
CREATE TABLE posts (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  excerpt       TEXT NOT NULL DEFAULT '',
  body          TEXT NOT NULL,
  published_on  TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'published'
                  CHECK (status IN ('draft', 'published')),
  is_featured   INTEGER NOT NULL DEFAULT 0
                  CHECK (is_featured IN (0, 1)),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  media_json    TEXT NOT NULL DEFAULT '{}',
  version       INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  deleted_at    TEXT
);

CREATE UNIQUE INDEX idx_posts_one_featured
  ON posts(is_featured)
  WHERE is_featured = 1 AND deleted_at IS NULL;

CREATE INDEX idx_posts_public_order
  ON posts(status, deleted_at, is_featured, sort_order, published_on);

CREATE TABLE todos (
  id            TEXT PRIMARY KEY,
  text          TEXT NOT NULL,
  due_date      TEXT NOT NULL,
  done          INTEGER NOT NULL DEFAULT 0
                  CHECK (done IN (0, 1)),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  version       INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  deleted_at    TEXT
);

CREATE INDEX idx_todos_public_order
  ON todos(deleted_at, sort_order, due_date);

CREATE TABLE content_imports (
  id              INTEGER PRIMARY KEY,
  source_sha256   TEXT NOT NULL UNIQUE,
  schema_version  INTEGER NOT NULL,
  post_count      INTEGER NOT NULL,
  todo_count      INTEGER NOT NULL,
  imported_by     INTEGER REFERENCES admins(id),
  imported_at     TEXT NOT NULL
);
```

字段约定：

- `posts.id` 保留现有 `featured`、`note-01`、`note-时间戳` 等 ID，避免旧的 `#post/:id` 链接失效。
- `todos.id` 使用 `TEXT`，导入时把现有数字 ID 转成字符串；以后可改用 UUID，而无需修改表类型。
- `published_on` 和 `due_date` 统一保存 `YYYY-MM-DD`，显示时再格式化成 `YYYY.MM.DD` 或 `MM.DD`。
- `sort_order` 保存当前数组顺序，数值越小越靠前，不能依赖 SQLite 默认返回顺序。
- `status` 为以后保存草稿预留；迁移进来的现有文章全部是 `published`。
- `deleted_at` 实现软删除。公开接口排除已删除项，管理员后续可恢复，避免一次误操作永久丢失内容。
- `version` 用于乐观并发控制，防止两个浏览器标签页互相覆盖。
- `created_at`、`updated_at`、`deleted_at` 使用 UTC ISO 8601 时间。

#### 图片兼容策略

当前文章的 `media` 是“文件名到 Data URL”的对象，Markdown 中通过 `media:文件名` 引用。图片对象存储属于路线图第 4 项，因此本阶段暂时把该对象序列化到 `media_json`，保证旧文章能完整显示。

这只是过渡方案：

- 导入时必须验证 `media_json` 是对象，键为安全文件名，值只能是允许的图片 Data URL。
- 普通文章接口设置正文与媒体总大小上限，避免无限制放大 SQLite 和响应体。
- 数据库备份必须包含 `media_json`，否则正文中的 `media:` 引用会失效。
- 第 4 阶段接入对象存储后，将 Data URL 上传为文件 URL、替换 Markdown 引用，再删除 `media_json` 兼容层。

不要在本阶段静默丢弃媒体，也不要未经核对就把 Data URL 当作普通外链公开。

### 4. 数据库迁移与代码组织

当前 `server/db.js` 直接执行 `CREATE TABLE IF NOT EXISTS`。内容表接入前应先引入版本化迁移，避免未来字段变化只能手工修改生产数据库。

建议结构：

```text
server/
├─ db.js
├─ content/
│  ├─ posts-repository.js
│  ├─ todos-repository.js
│  ├─ validation.js
│  └─ routes.js
migrations/
├─ 001_auth.sql
└─ 002_content.sql
scripts/
├─ create-admin.js
├─ export-content-backup.js
└─ import-local-content.js
```

增加 `schema_migrations(version, applied_at)` 表。服务启动时按事务依次执行尚未应用的迁移；某个迁移失败时回滚并拒绝启动，不能带着半张表继续提供写服务。

数据访问统一放在 repository 中，路由层不直接拼 SQL。所有写操作使用参数化语句和事务，数据库错误转换成稳定的 API 错误，不向浏览器返回 SQL 或本地路径。

### 5. API 契约

公开读取接口不要求登录；写接口必须依次经过 `requireAdmin`、`requireCsrf` 和 `sameOrigin`。字段名在 API 中使用 camelCase，数据库 repository 负责映射 snake_case。

#### 文章接口

| 方法 | 路径 | 权限 | 行为 |
| --- | --- | --- | --- |
| `GET` | `/api/posts` | 公开 | 返回未删除且已发布的文章摘要，按精选与 `sortOrder` 排序 |
| `GET` | `/api/posts/:id` | 公开 | 返回一篇未删除且已发布的完整文章 |
| `GET` | `/api/admin/posts` | 管理员 | 返回草稿、已发布及软删除文章，供管理台使用 |
| `POST` | `/api/posts` | 管理员 | 新建文章，服务端生成 ID、时间和初始版本 |
| `PUT` | `/api/posts/:id` | 管理员 | 全量更新文章并递增 `version` |
| `DELETE` | `/api/posts/:id` | 管理员 | 设置 `deletedAt` 并递增 `version` |
| `POST` | `/api/posts/:id/restore` | 管理员 | 恢复软删除文章 |

列表响应不返回正文和 `media`，避免首页加载所有 Markdown 与 Data URL；进入文章阅读页或编辑器时再请求单篇详情。

文章详情示例：

```json
{
  "post": {
    "id": "note-02",
    "title": "Obsidian中的Markdown语法",
    "excerpt": "学用 Obsidian 时记录的 Markdown 语法。",
    "body": "## 插入链接\n……",
    "publishedOn": "2026-08-15",
    "status": "published",
    "featured": false,
    "sortOrder": 1,
    "media": {},
    "version": 1,
    "updatedAt": "2026-08-28T10:00:00.000Z"
  }
}
```

客户端更新时必须提交自己读取到的 `version`。SQL 更新包含 `WHERE id = ? AND version = ?`；没有命中时返回 `409 CONTENT_CONFLICT`，提示管理员刷新后重新编辑，不能静默覆盖新版本。

同一时间只能存在一篇未删除的精选文章。把新文章设为 `featured` 时，应在一个事务中取消原精选文章再设置新文章，避免触发唯一索引或出现两个精选入口。

#### To-do 接口

| 方法 | 路径 | 权限 | 行为 |
| --- | --- | --- | --- |
| `GET` | `/api/todos` | 公开 | 返回未删除的公开 To-do |
| `POST` | `/api/todos` | 管理员 | 新建 To-do |
| `PATCH` | `/api/todos/:id` | 管理员 | 修改文字、日期、完成状态或顺序 |
| `DELETE` | `/api/todos/:id` | 管理员 | 软删除 To-do |
| `POST` | `/api/todos/:id/restore` | 管理员 | 恢复软删除 To-do |

To-do 示例：

```json
{
  "todo": {
    "id": "1724820000000",
    "text": "完成个人网站数据库迁移",
    "dueDate": "2026-09-01",
    "done": false,
    "sortOrder": 0,
    "version": 1,
    "updatedAt": "2026-08-28T10:00:00.000Z"
  }
}
```

所有输入都在服务端验证。建议初始限制为：标题 1–160 字符、简介最多 500 字符、To-do 文字 1–300 字符、日期为真实的 `YYYY-MM-DD`、状态只能取白名单值、`media` 必须通过类型与总大小检查。未知字段直接返回 `400 VALIDATION_ERROR`，避免客户端拼写错误被悄悄忽略。

### 6. 前端数据层改造

不要在现有大量渲染函数中到处直接添加 `fetch`。先建立很薄的数据层，再替换状态来源：

```text
apiFetch
├─ listPosts / getPost / createPost / updatePost / deletePost
└─ listTodos / createTodo / updateTodo / deleteTodo
```

页面启动流程改为：

1. 保留 `refreshAuth()` 的静默会话检查，不向普通访客弹出登录框。
2. 并行请求公开文章摘要和 To-do。
3. API 成功后更新内存中的 `posts`、`todos` 并调用现有渲染函数。
4. 文章路由打开时，若内存中没有正文，再请求 `/api/posts/:id` 并缓存本次页面会话中的结果。
5. 服务不可用时显示“内容暂时无法加载”和重试按钮，不把代码中的默认文章伪装成最新正式数据。

写操作改造：

- `savePost` 根据是否有 `editingPostId` 调用 `POST` 或 `PUT`；成功后以服务端响应替换本地对象。
- `deletePost` 调用 `DELETE`，成功后重新读取管理列表与公开列表。
- To-do 的新增、编辑、勾选和删除分别调用 `POST`、`PATCH` 和 `DELETE`。
- 请求期间禁用对应控件，避免重复提交；失败时恢复原 UI 状态并显示服务端错误。
- `401` 继续触发现有重新登录流程，`403` 提示请求校验失败，`409` 提示内容已被其他页面修改。
- 管理员可在首页和日历中勾选 To-do；普通访客看到禁用或非交互式状态标识，不发送写请求。

完成切换后，从正式运行路径删除以下内容状态写入：

```text
keyi-posts
keyi-post-overrides
keyi-deleted-posts
keyi-todos
```

`getStored`/`setStored` 可以继续供 `keyi-theme` 使用，但应改名或封装为“用户偏好存储”，防止以后误把正式内容重新写回浏览器。

### 7. 生成可迁移快照

先在仍能访问旧数据的前端版本增加“导出站点数据”功能。该功能必须运行当前合并逻辑，生成版本化 JSON，而不是让用户手工复制浏览器存储。

推荐格式：

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-08-28T10:00:00.000Z",
  "source": {
    "origin": "http://localhost:3000",
    "storageAvailable": true
  },
  "posts": [
    {
      "id": "featured",
      "title": "……",
      "date": "2026.08.26",
      "excerpt": "……",
      "body": "……",
      "media": {},
      "featured": true,
      "sortOrder": 0
    }
  ],
  "todos": [
    {
      "id": "1",
      "text": "完成个人网站第一版",
      "dueDate": "2026-08-28",
      "done": true,
      "sortOrder": 0
    }
  ]
}
```

导出算法：

1. 确认 `localStorage` 可读；若不可读，应拒绝导出，不能悄悄导出默认数据。
2. 调用与 `getAllPosts()` 等价的解析函数：合并内置文章、新建文章与 overrides，再应用 deleted IDs。
3. 把 `featuredPost` 作为普通文章写入数组并设置 `featured: true`，其他文章为 `false`。
4. 按 ID 去重；同一 ID 出现多次时报告错误，不自行猜测哪个版本正确。
5. 把文章日期从 `YYYY.MM.DD` 规范化为可验证日期；保留文章 ID、顺序和完整 `media`。
6. 把旧 To-do 数字 ID 转成字符串，并用现有兼容逻辑把 `due` 转成 `dueDate`。
7. 为每条数据检查必填字段、日期、重复 ID、媒体类型和大小，输出总数与警告。
8. 下载 UTF-8 JSON，同时允许逐篇下载 Markdown 作为独立人工备份。

导出按钮只对已登录管理员展示，但导出动作本身读取的是当前浏览器的旧内容。切换数据库版本前必须先确认导出的文章标题、数量、精选文章、To-do 数量和页面当前显示一致。

### 8. 导入工具与幂等性

推荐使用服务端脚本导入，而不是开放一个长期存在的大文件上传接口：

```text
npm run import-local -- path/to/keyi-content-export.json --dry-run
npm run import-local -- path/to/keyi-content-export.json --apply
```

脚本执行步骤：

1. 读取并解析 JSON，检查 `schemaVersion`。
2. 重新执行完整的服务端校验，不信任浏览器导出结果。
3. 输出将新增、跳过和冲突的文章/To-do 数量；`--dry-run` 不写数据库。
4. 计算整个规范化快照的 SHA-256。
5. 默认只允许导入空的内容表；数据库已有正式内容时停止并要求明确处理冲突。
6. 在单个数据库事务中写入所有文章、To-do 和一条 `content_imports` 记录。
7. 同一 SHA-256 已存在时直接报告“已导入”，不重复写入。
8. 任意记录失败则回滚整个事务，不能只导入一半。
9. 完成后输出文章数、To-do 数、精选文章 ID 和媒体总大小，供人工核对。

不建议默认使用 `UPSERT` 覆盖已有内容，因为重新运行旧备份可能抹掉迁移后的新编辑。若未来确实需要 `--replace`，必须先自动创建数据库备份、打印受影响 ID，并要求显式参数确认；普通迁移路径不提供隐式覆盖。

如果部署机器无法方便地接收 JSON 文件，可临时实现仅管理员可访问的导入端点，但它必须使用独立的请求体大小限制、CSRF/同源校验、SHA-256 去重和完整事务，并在迁移完成后删除或通过配置永久关闭。

### 9. 正式切换步骤

按照以下顺序切换，避免浏览器存储与数据库同时被修改：

#### 阶段 A：准备

- 建立版本化迁移和三张内容相关表。
- 实现 repository、公开读取 API、管理员写 API 和自动化测试。
- 为旧前端增加版本化导出功能，但暂时继续以 `localStorage` 为数据源。
- 在保存真实数据的原浏览器与原来源中导出 JSON、Markdown 和图片兼容数据。

#### 阶段 B：预演

- 复制生产数据库文件，并确保对应的 `-wal`/`-shm` 状态已正确 checkpoint；优先使用 SQLite Online Backup API 或 `VACUUM INTO` 生成一致备份。
- 在测试数据库执行 `--dry-run` 和正式导入。
- 对比文章 ID、标题、正文摘要、精选状态、顺序、媒体数量、To-do 日期与完成状态。
- 用测试环境逐篇打开含 Markdown、KaTeX、代码块和图片的文章。

#### 阶段 C：短暂停写与导入

- 暂停管理台写操作，提示“内容迁移中”，普通访客仍可阅读旧版本。
- 再导出一次最终快照并记录 SHA-256。
- 备份正式数据库，执行最终 `--dry-run`，确认后在一个事务中 `--apply`。
- 核对导入统计和页面展示，再部署以数据库为数据源的新前端。

#### 阶段 D：观察与清理

- 首次上线后检查公开文章、单篇路由、管理台编辑、To-do 日历和跨设备读取。
- 保留最终 JSON 和数据库备份，不立即清除旧浏览器数据。
- 稳定观察至少一个完整发布周期后，提供一次显式“清除旧内容缓存”操作，只删除四个内容键。
- `keyi-theme` 和其他访客偏好不得被清理。
- 从代码中删除默认文章自动合并和内容 `localStorage` 回退，防止数据库故障时展示过期内容。

不要实现长期“双写数据库 + localStorage”。双写在网络失败、关闭页面或其中一侧校验失败时很容易产生两份不同的真相。切换期间采用短暂停写、最终导出和事务导入更可靠。

### 10. 失败处理与回滚

- 数据库迁移失败：事务自动回滚，服务保持旧版本，不切换前端数据源。
- 导入校验失败：修复导出文件或导出器后重新生成快照，禁止手工删除错误记录凑数。
- 新前端读取失败：切回上一版本前端；数据库和导出文件保持不动，排查后重新部署。
- 导入内容核对错误且尚未产生新写入：恢复切换前数据库备份，再修复并重新导入。
- 已经在数据库产生新内容后：不要直接恢复旧备份覆盖，应先导出当前数据库内容并按 ID/版本人工合并。
- SQLite 文件损坏：从最近数据库备份恢复，再用最终迁移 JSON 补齐初始内容；恢复流程必须提前演练。

回滚只能保证回到某个明确快照。切换后如果允许数据库继续写入，旧 `localStorage` 不会同步获得这些修改，因此不能再把旧浏览器数据当作无损回滚源。

### 11. 测试与验收标准

自动化测试至少覆盖：

- 数据库迁移可在空库执行；重复启动不会重复建表或破坏数据。
- 导出解析能正确处理内置文章覆盖、删除标记、`featuredPost`、新建文章和旧 To-do `due` 字段。
- 重复文章/To-do ID、非法日期、错误媒体类型、超限正文与损坏 JSON 会被拒绝。
- `--dry-run` 不写入任何数据；同一快照重复 `--apply` 不重复导入；任一失败会回滚全部记录。
- 公开 `GET` 接口不要求登录，但不会返回草稿、软删除记录或管理字段。
- 未登录访客不能创建、修改、删除或勾选正式 To-do；管理员合法请求可以完成这些操作。
- 文章新增、编辑、软删除、恢复、精选唯一性、排序和 `version` 冲突均符合 API 契约。
- To-do 新增、编辑、完成、软删除、恢复、排序和 `version` 冲突均符合 API 契约。
- 列表接口不返回正文和 Data URL；文章详情中的媒体能继续渲染。
- 页面刷新、服务重启、清空浏览器存储及换浏览器后，公开内容保持一致。
- API 失败时显示错误和重试入口，不回退到代码内置的过时正式内容。
- 数据库备份可以在全新环境恢复，恢复后的记录数、精选文章和关键内容哈希一致。

人工核对清单：

- 文章总数、ID、标题、日期、顺序与迁移前一致。
- 精选文章只有一篇，首页和归档页链接正确。
- 至少抽查一篇被编辑过的内置文章、一篇管理员新建文章和一篇含本地图片的文章。
- 已删除的内置文章没有重新出现。
- To-do 总数、顺序、日期和完成比例一致，月历落点正确。
- 普通访客全程不需要登录即可阅读；只有进入管理和执行写操作时才要求管理员登录。

### 12. 完成定义

只有同时满足以下条件，路线图第 2 项才可标记完成：

- `posts`、`todos` 和版本化数据库迁移已经上线。
- 旧浏览器的最终合并状态已通过版本化快照导入，并完成自动与人工核对。
- 页面公开读取和管理员写入都以数据库为唯一正式数据源。
- 四个内容相关 `localStorage` 键不再参与正式读写，主题等个人偏好仍正常保存。
- 普通访客无需登录即可阅读，但不能修改共享文章或 To-do 状态。
- 软删除、并发版本校验、错误处理和权限校验均已通过测试。
- 数据库、媒体兼容数据和迁移 JSON 都有可用备份，恢复流程已实际验证。
- 至少完成一次跨浏览器验证和一次服务重启验证，内容没有丢失或回退。

## 在服务端实现 `/api/steam/recent` 方案

### 1. 当前状态与目标

项目已经为 Steam 接入预留了大部分边界：

- `server/config.js` 已读取 `STEAM_API_KEY` 和 `STEAM_ID`，并默认使用 `76561199761105916`。
- `.env.example` 已声明这两个变量。
- `public/app.js` 已请求同源的 `GET /api/steam/recent`。
- 前端目前兼容 `{ "games": [...] }` 和 Steam 原始的 `{ "response": { "games": [...] } }`。
- 接口失败时会显示 `defaultGames` 演示内容。

当前缺少实际路由，所以请求会落入 `/api/*` 的 404 处理并触发前端演示回退。本阶段的目标是增加一个只在服务端访问 Steam 的公开只读接口：访客无需登录即可查看最近游戏，但浏览器永远接触不到 Steam Web API Key。

数据流如下：

```text
访客浏览器
    │ GET /api/steam/recent（无 Steam 参数、无需登录）
    ▼
Express 路由
    │ 读取/更新缓存
    ▼
Steam 服务层
    │ HTTPS + 服务端环境变量中的 Key 和固定 SteamID
    ▼
Steam IPlayerService/GetRecentlyPlayedGames
```

本站接口不是通用 Steam 代理。它只查询配置中的一个账号，不接受访客提供 `steamid`、`key`、上游 URL 或任意 `count`。

### 2. 官方接口与前置条件

普通 Steam Web API Key 使用公共主机：

```text
GET https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/
```

参数：

| 参数 | 来源 | 本项目值 | 说明 |
| --- | --- | --- | --- |
| `key` | `STEAM_API_KEY` | 不写入仓库 | Steam Web API Key |
| `steamid` | `STEAM_ID` | `76561199761105916` | 目标用户的 64 位 Steam ID |
| `count` | 服务端常量或受校验配置 | `3` | 只取页面需要的三款游戏 |
| `format` | 服务端常量 | `json` | 明确要求 JSON 响应 |

请求示意仅用于说明，真实日志和错误信息不能输出 `key`：

```text
https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=<secret>&steamid=76561199761105916&count=3&format=json
```

Steam 官方 Web API 总览说明，公共接口主机是 `api.steampowered.com`；`partner.steam-api.com` 需要发行商 Partner Key，普通个人 Web API Key 不应发往该主机。`IPlayerService` 属于 Service Interface，参数可以使用普通 GET 参数，也支持 `input_json`；本项目参数简单，使用 `URL` 和 `URLSearchParams` 生成普通 GET 请求即可。

上线前必须完成：

1. 在 Steam 官方 Web API Key 页面申请 Key，并遵守对应使用条款。
2. 将账号的相关游戏详情设置为可公开读取；如果资料或单个游戏被设为私密，Steam 可能不返回对应记录。
3. 把 Key 只写入部署环境的 `.env` 或密钥管理服务，不写进 README、`public/`、Git、构建产物或前端请求。
4. 若 Key 曾出现在浏览器、日志或 Git 历史中，先在 Steam 侧撤销/更换，再部署新 Key。

官方参考：

- [Steamworks Web API Overview](https://partner.steamgames.com/doc/webapi_overview)
- [IPlayerService / GetRecentlyPlayedGames](https://partner.steamgames.com/doc/webapi/iplayerservice)
- [Steam Web API Key](https://steamcommunity.com/dev/apikey)
- [Steam Private Games](https://help.steampowered.com/en/faqs/view/1150-C06F-4D62-4966)

### 3. 推荐代码结构

沿用现有 `server/auth` 和 `server/content` 的模块边界，新增：

```text
server/
├─ steam/
│  ├─ client.js       # 构造上游请求、超时、状态与 JSON 校验
│  ├─ service.js      # 字段映射、缓存、single-flight 和降级
│  ├─ repository.js   # SQLite 缓存读写
│  └─ routes.js       # GET /recent 与公开限流
├─ config.js
├─ db.js
└─ index.js
```

`server/index.js` 在通用 `/api/*` 404 处理之前挂载：

```js
app.use("/api/steam", steamRoutes);
```

路由层只负责 HTTP 输入输出；Steam Key、Steam ID、缓存和字段转换都放在服务层。这样测试可以注入假的上游 `fetch`，不会在自动化测试中消耗真实 Steam 请求或依赖外网。

为了测试应用路由，建议再把当前 `server/index.js` 拆成：

- `server/app.js`：创建并返回 Express app，不监听端口。
- `server/index.js`：调用 `app.listen`，注册关闭数据库与定时任务的逻辑。

### 4. 配置校验

在现有配置上增加并校验：

```dotenv
STEAM_API_KEY=
STEAM_ID=76561199761105916
STEAM_RECENT_COUNT=3
STEAM_REQUEST_TIMEOUT_MS=4000
STEAM_CACHE_TTL_SECONDS=900
STEAM_STALE_TTL_SECONDS=86400
```

约束：

- `STEAM_ID` 必须是十进制 64 位 ID 的字符串形式，不能先转成 JavaScript `Number`，否则大整数可能失去精度。
- `STEAM_RECENT_COUNT` 建议限制在 `1–10`，页面默认只展示 3 个。
- 请求超时建议限制在 `1000–10000ms`。
- 新鲜缓存时间建议为 15 分钟，过期缓存的最长兜底时间建议为 24 小时。
- `STEAM_API_KEY` 缺失时允许开发服务启动，但启动日志只提示“Steam 未配置”；接口返回安全的 `503`。生产部署检查应把 Key 缺失视为未完成配置。

不要提供可由请求参数覆盖的 `STEAM_API_BASE_URL`。测试通过依赖注入替换 `fetch`，避免生产配置被误改成任意地址而形成 SSRF 风险。

### 5. 上游请求实现

`client.js` 使用 Node.js 自带的 `fetch`、`URL` 和 `AbortController`：

1. 创建固定的 HTTPS URL，逐个设置 `key`、`steamid`、`count` 和 `format`。
2. 使用 `AbortController` 在配置时间到达后取消请求。
3. 发送 `Accept: application/json`，不自动重试写操作；本接口只有 GET，可由服务层进行一次受控重试。
4. 检查 HTTP 状态、响应类型和响应体大小，再解析 JSON。
5. 验证顶层 `response` 是对象；`response.games` 缺失时按空数组处理，存在时必须是数组。
6. 只读取页面需要的字段，忽略 Steam 以后新增的未知字段。

不能把完整请求 URL放入日志，因为 Key 位于查询参数中。捕获错误时只记录上游状态码、耗时、错误分类和请求 ID。

上游状态处理建议：

| 情况 | 内部分类 | 对本站接口的处理 |
| --- | --- | --- |
| `200` 且数据有效 | `success` | 规范化、写缓存并返回 |
| `200` 但没有 `games` | `empty` | 返回真实空列表，不显示虚构的最近游戏 |
| `401/403` | `credentials` | 记录配置错误，优先返回旧缓存；无缓存时返回 `503` |
| `429` | `rate_limited` | 不紧密重试，优先返回旧缓存 |
| `5xx` 或网络错误 | `upstream` | 最多一次短退避重试，之后使用旧缓存或返回 `502` |
| 请求超时 | `timeout` | 取消请求，使用旧缓存或返回 `504` |
| JSON 损坏/结构异常 | `invalid_response` | 不覆盖好缓存，使用旧缓存或返回 `502` |

如果 Steam 返回空列表，可能表示近段时间没有可公开的记录，也可能与隐私设置有关。公开响应使用中性文案，不向访客推断账号隐私状态。

### 6. 数据规范化

服务端不要把 Steam 原始响应直接转发。统一转换成本站稳定结构：

```json
{
  "games": [
    {
      "appid": 1145360,
      "name": "Hades",
      "detail": "2.3 小时 / 近两周",
      "image": "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header.jpg",
      "playtime2WeeksMinutes": 138,
      "playtimeForeverMinutes": 4200
    }
  ],
  "fetchedAt": "2026-08-28T10:00:00.000Z",
  "stale": false
}
```

映射规则：

- `appid` 必须是正整数。
- `name` 必须是非空字符串，并限制最大长度。
- `playtime_2weeks` 和 `playtime_forever` 以分钟读取，必须是非负有限整数；缺失时使用 `null`，不要伪造成 `0`。
- `detail` 仅在 `playtime_2weeks` 有效时显示一位小数小时；缺失时显示“最近玩过”。
- `image` 根据已验证的数字 `appid` 在单独函数中生成，不能使用上游返回的任意 URL。
- `GetRecentlyPlayedGames` 不提供本站当前演示卡片中的主观评分，所以真实数据不返回 `rating`，前端继续显示 `STEAM`。
- 最终结果再次截取配置数量，防止异常上游返回过多项目。

响应中不包含 Steam API Key、原始上游响应、服务器异常详情或不被页面使用的账号数据。

### 7. 缓存与请求合并

公开页面的每次访问都直接调用 Steam 没有必要，也会放大上游故障。项目已有 SQLite，可增加通用外部接口缓存迁移：

```sql
CREATE TABLE external_cache (
  cache_key    TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  fetched_at   TEXT NOT NULL,
  expires_at   TEXT NOT NULL,
  stale_until  TEXT NOT NULL
);
```

本接口使用固定键 `steam:recent:76561199761105916:3`。缓存算法：

1. 缓存在 `expires_at` 之前：直接返回，完全不请求 Steam。
2. 缓存已过新鲜期：发起一次上游刷新。
3. 同一 Node 进程内多个请求同时刷新时，共享一个 `inFlightPromise`，不能并发轰击 Steam。
4. 刷新成功：在事务中替换缓存并返回 `stale: false`。
5. 刷新失败但仍在 `stale_until` 内：返回旧缓存和 `stale: true`，不把短暂故障传给所有访客。
6. 刷新失败且没有可用缓存：返回统一错误，由前端进入明确的演示降级。
7. 无论空列表还是非空列表都应缓存；否则隐私状态或近期无游戏时会在每次访问重复请求 Steam。

数据库只保存规范化后的公开响应，不保存 Key 和完整原始响应。服务重启后仍可使用旧缓存。修改 Steam ID 或数量会自然使用新的缓存键，不会误用另一个配置的结果。

可为公开响应设置：

```text
Cache-Control: public, max-age=300, stale-while-revalidate=600
```

浏览器/CDN 缓存时间应短于服务端缓存，且不得对错误响应设置长期缓存。

### 8. 本站 API 契约

#### 成功且有数据

```http
GET /api/steam/recent
200 OK
Content-Type: application/json
```

返回第 6 节的规范化结构。该接口公开、只读，不要求管理员 Cookie 或 CSRF token。

#### 成功但没有公开记录

```json
{
  "games": [],
  "fetchedAt": "2026-08-28T10:00:00.000Z",
  "stale": false
}
```

仍返回 `200`。这是有效业务结果，不是服务器错误。

#### 使用过期缓存

返回 `200`、原有 `games` 和 `stale: true`。可附加 `Warning` 或调试响应头，但不把上游错误细节放进 JSON。

#### 未配置或无缓存故障

沿用项目统一错误结构：

```json
{
  "error": {
    "code": "STEAM_UNAVAILABLE",
    "message": "Steam 游戏数据暂时不可用"
  }
}
```

Key 缺失使用 `503`；上游网络/无效响应使用 `502`；纯超时可使用 `504`。对访客统一使用安全文案，具体分类只进入脱敏日志。

路由不接受查询参数。如果出现 `?steamid=...`、`?key=...` 或 `?count=...`，可以忽略全部参数；更严格的做法是返回 `400 UNSUPPORTED_QUERY`，便于发现错误调用。推荐返回 `400`。

### 9. 前端改造

当前 `loadSteamGames()` 需要从“只判断失败”调整为区分四种 UI 状态：

| 状态 | 页面行为 |
| --- | --- |
| 真实非空数据 | 渲染最近三款游戏 |
| 真实空列表 | 显示“最近没有可公开的游戏记录”，不显示演示游戏 |
| `stale: true` | 正常渲染旧数据，可低调显示更新时间 |
| 接口失败且无缓存 | 显示明确标注的演示卡片或“暂时无法加载”与重试按钮 |

具体修改：

- 前端只消费本站规范化的 `{ games, fetchedAt, stale }`，完成过渡后删除对 Steam 原始 `{ response: { games } }` 的兼容。
- 不能用 `if (games.length)` 静默跳过空结果；必须调用独立的 `renderGamesEmpty()`。
- `defaultGames` 如果继续使用，应在区域内标注“演示内容”，不能让访客误以为是真实 Steam 动态。
- 游戏封面加载失败时显示本地占位图或纯色卡片，不能影响其他游戏渲染。
- 使用 `textContent` 或现有转义函数输出所有上游文字。
- 请求失败时记录简洁的浏览器错误用于调试，但不在页面展示内部状态码或服务端细节。
- Steam 资料链接继续指向现有 `STEAM_PROFILE`，与接口失败互不影响。

### 10. 限流、安全与可观测性

- `/api/steam/recent` 是公开读取接口，不要求登录；单独设置宽松 IP 限流，例如每分钟 60 次，防止恶意绕过浏览器缓存反复请求。
- 无论访客提交什么内容，都只能查询配置中的固定 Steam ID。
- 只允许固定 Steam HTTPS 主机，不跟随到非预期域名；如保留自动重定向，应校验最终主机。
- Key 只存在于服务端内存和出站请求中；禁止记录出站完整 URL、请求头、环境变量或 Steam 原始错误页。
- 错误日志包含请求 ID、结果分类、上游状态、耗时、缓存命中/年龄和是否使用 stale，不包含 Key。
- 建议统计 `fresh_hit`、`refresh_success`、`stale_fallback`、`empty`、`credentials_error`、`timeout`，便于区分配置问题和 Steam 短时故障。
- `/api/health` 不应在每次健康检查时调用 Steam。可只报告 `steamConfigured: true/false`；是否能从 Steam 刷新应通过管理员诊断命令或指标观察。
- 配置错误时不要高频重复上游请求。凭据错误可设置较长的失败退避，同时继续使用已有 stale 缓存。

### 11. 实施顺序

#### 阶段 A：服务与测试边界

- 把 Express app 创建与端口监听拆开，便于路由测试。
- 增加 Steam 配置解析、范围校验和脱敏配置状态。
- 建立 `steam/client.js`，用假 `fetch` 完成上游状态与 JSON 校验测试。

#### 阶段 B：规范化与缓存

- 实现字段映射、时间格式化和封面 URL 生成。
- 新增 `external_cache` 版本化迁移、repository 和 single-flight。
- 验证成功、空列表、超时、凭据错误、损坏 JSON 和 stale 回退。

#### 阶段 C：路由与前端

- 挂载公开 `GET /api/steam/recent`，增加独立限流和统一错误响应。
- 修改 `loadSteamGames()`，明确处理真实、空、stale 和演示四种状态。
- 在本地无 Key、错误 Key与真实 Key 三种环境完成测试。

#### 阶段 D：部署

- 在部署平台设置 `STEAM_API_KEY`，确认 Key 没有进入仓库和静态资源。
- 确认 Steam 游戏详情公开设置符合站点展示预期。
- 首次访问后核对缓存记录、页面游戏名称、近两周分钟数和封面。
- 轮换一次测试 Key 或在测试环境模拟凭据失败，确认 stale/演示降级可用。

### 12. 测试与验收标准

自动化测试至少覆盖：

- Steam ID 始终以字符串传递，出站 URL 使用 HTTPS、固定主机和固定路径。
- 浏览器请求不能覆盖 Steam ID、Key、数量或上游地址。
- Key 缺失时服务可启动，接口返回脱敏 `503`，前端显示明确降级状态。
- 正常上游响应会裁剪、验证并映射成本站结构，且不返回 API Key 或原始响应。
- `playtime_2weeks` 缺失与数值 `0` 能正确区分，不出现 `NaN 小时`。
- 空 `games` 返回 `200` 并进入空状态，不显示伪造的最近游戏。
- 上游 `401/403/429/5xx`、超时、网络失败、非 JSON 和畸形字段均按契约处理。
- 新鲜缓存不请求 Steam；并发缓存未命中只产生一次上游请求。
- 刷新失败时使用有效 stale 缓存且标记 `stale: true`；坏响应不会覆盖好缓存。
- stale 超期且上游失败时返回错误，错误响应不会被长期缓存。
- 服务重启后 SQLite 缓存仍可读取；配置 Steam ID 或数量改变后不会误命中旧键。
- 公共接口无需登录，且在管理员登录与退出前后返回相同公开数据。
- 日志、错误响应、数据库和前端资源中均搜索不到真实 Steam API Key。
- 游戏封面失败、接口空数据和接口故障不会破坏首页其他模块。

人工验收：

- 使用 `76561199761105916` 返回不超过三款真实最近游戏。
- 页面显示的游戏名称、顺序和近两周游戏时间与 Steam 可公开信息一致。
- 普通访客无需登录即可查看。
- 暂时断开 Steam 上游后仍能显示带更新时间的缓存；清空缓存后则显示明确的演示或不可用状态。
- 将游戏设为私密或使用模拟空响应时，页面显示中性空状态，不猜测或公开隐私原因。

### 13. 完成定义

只有同时满足以下条件，路线图第 3 项才可标记完成：

- `/api/steam/recent` 已由 Express 服务端实现并使用固定 Steam ID `76561199761105916`。
- Steam API Key 只从服务端环境变量读取，在 Git、日志、数据库响应和浏览器资源中均不存在。
- 接口返回稳定的本站数据结构，并正确区分真实数据、真实空列表、stale 缓存和完全不可用。
- 缓存、single-flight、超时、失败退避和公开限流已生效。
- 前端不再依赖 Steam 原始响应，也不会把演示游戏冒充为真实动态。
- Steam 隐私设置、Key 申请/轮换、部署配置和故障排查步骤已记录并实际验证。
- 自动化测试与人工验收全部通过，Steam 故障不会影响文章、To-do 或管理台。
