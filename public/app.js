const STEAM_PROFILE = "https://steamcommunity.com/profiles/76561199761105916/";

function toLocalISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateWithOffset(days, from = new Date()) {
  const date = new Date(from);
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return toLocalISO(date);
}

const defaultPosts = [
  {
    id: "note-02",
    title: "Obsidian中的Markdown语法",
    date: "2026.08.15",
    excerpt: "学用Obsidian的时候写的，仅涉及常见Markdown语法，懒得学Ctrl+P其实也可以）",
    body: [
      '## 插入链接',
      '- 插入链接：```[[创建链接]] AND [显示名称](URL)```',
      '- 例如：[访问Obsidian官网](https://obsidian.md)  [访问代码随想录](https://programmercarl.com/algo/)',
      '- `[[时间复杂度分析|点击此处跳转到“时间复杂度分析”文章]]` 实现方式：```[[创建链接|显示名称]]```',
      '- 跳转到某一文章的某一标题实现方式：```[[文章#标题]]```',
      '- 嵌入某篇笔记完整内容实现方式：```![[文章名]]```  ```![[文章名#标题]]```  ```![[文章名^某句话]]```',
      '',
      '## 标题',
      '```几级标题就是几个#号```',
      '',
      '## 高亮',
      '- ==两个等号是高亮==：```==高亮==```',
      '',
      '## 加粗',
      '- **两个星号是加粗**：```**加粗**```',
      '- __两个下划线也是加粗__：```__加粗__```',
      '',
      '## 斜体',
      '- *一个星号是斜体*：```*斜体*```',
      '- _一个下划线也是斜体_：```_斜体_```',
      '',
      '## 划线',
      '- ~~两个波浪线是划线~~：```~~划线```',
      '',
      '## 列表',
      '- 无序列表```- ```',
      '- 有序列表```1. ```',
      '- [ ] 任务```- [ ] ```',
      '',
      '## 引用',
      '> this is something I said',
      '',
      '- ```> 引用内容```',
      '',
      '## 标注',
      '> [!abstract] 标题',
      '> 内容',
      '',
      '```',
      '> [!Note] 标题  //此外还有[!bug] [!danger] [!abstract] [!success]',
      '> 内容',
      '```',
      '',
      '- 一些不同的类别：',
      '  - note',
      '  - abstract, summary, tldr',
      '  - info, todo',
      '  - tip, hint, important',
      '  - success, check, done',
      '  - question, help, faq',
      '  - warning, caution, attention',
      '  - failure, fail, missing',
      '  - danger, error',
      '  - bug',
      '  - example',
      '  - quote, cite',
      '',
      '## 脚注',
      '- 这里需要一条脚注[^1]',
      '```',
      '这里需要一条脚注[^1]',
      '中间要空一行',
      '[^1]: 这是一条脚注。',
      '```',
      '',
      '[^1]: 这是一条脚注。',
      '- 这里也需要一条脚注^[another footnote here]',
      '```',
      '这里也需要一条脚注^[another footnote here]',
      '```',
      '',
      '- 通过脚注链接到笔记^[[[时间复杂度分析]]]',
      '```',
      '通过脚注链接到笔记^[[[时间复杂度分析]]]',
      '```',
      '',
      '## 图片',
      '![辉夜](assets/kaguyahug.jpg)',
      '- 直接拖动即可',
      '',
      '## 表格',
      '| head 1 | head2 | head 3 |',
      '| ------ | ----- | ------ |',
      '| 19     | 20    | 21     |',
      '| 你好   | 你好  | 你好   |',
      '',
      '在源码模式下输入',
      '```',
      '| head | head | head |  enter',
      '```',
      '',
      '## 代码',
      '```',
      '行内代码为`Here is code`',
      '```',
      '````',
      '多行代码为```Here is code```',
      '````',
      '',
      '```python',
      'print(r"This is a python code.")',
      '```'
    ].join("\n")
  },
  {
    id: "note-01",
    title: "写在20岁的暑假",
    date: "2026.08.26",
    excerpt: "关于20岁的失恋、1/4吊子的人生，以及喂给自己的鸡汤。",
    body: `19岁到20岁，我经历了人生的第一场恋爱与失恋。

大一上学期的寒假，很久没有打开一部没看过的电视剧的我，看完了一部15年前的台偶，名字叫做《我可能不会爱你》。剧中的Maggie在白板上罗列一条一条的条件，认定李大仁会是带给自己幸福的人。她为了更了解李大仁，拉着他玩所谓的“了解游戏”；为了和李大仁在一起，忍受甚至是讨好他的“女闺蜜”。

在Maggie眼中，只要足够努力，就可以避免感情的悲剧发生；如果悲剧真的发生，那一定是自己还不够努力。然而，李大仁只是抛下“感情不是条件论”便离开，Maggie一而再、再而三地主动，也没有换来他坚定地向她走来。

这是一套很可悲的叙事，任何事情都不可能只有“我”这个因素，因此也不应该由一个人来全盘包揽所有的“罪责”。然而在一年半之后，我自己也陷入了这个迷思。我一遍遍地为他撇清责任，而将自己归结成所有问题的根源。

当然，在条条框框之内，一段感情当然有怦然的瞬间。比如一个印象里冷冷的闷骚男竟然会说“虽然不能给你一个抱抱，但是你难过的时候，我可以给你抱一只猫猫”，比如竟然会为了不让人担心而写一个网站公开自己的电脑使用状态。精心挑选喜欢的礼物，赶来见面，陪着一起听校园歌手大赛让人感受到的幸福当然不是假的。那么多难过的夜晚，因为有他一条条信息的陪伴也变得温暖也不是假的。

所以，当我觉得不被重视的时候；当我怀疑他不再主动，甚至慢慢冷下来的时候；当我一次又一次地想，“怎么他从来不主动约我出来玩”的时候，我下意识地觉得一定是自己还不够努力。我尝试一遍遍向他走去，一遍遍试图让七零八落的自己继续维持“小太阳”的形象，但因为我可悲的不愿坦白的自尊心，又或许是过头的自信让我觉得自己的暗示已经足够直白，没有说出口的委屈积攒成滴落的泪水，变成了尖锐的冰锥，刺向了他，也刺向了自己。

**感谢忙碌的生活，不让人追究太难为的永恒。**

其实比起太阳，我更情愿做月亮。我比谁都知道自己有多讨厌主动，甚至因为觉得不能总是自己主动，而放弃了许多曾经很重要的关系。维系关系很累，拼命找话题也很累。我讨厌我很珍惜对方，而对方只把我看作人生很小很小的一部分，我希望我也会是对方很重要的人。所以我曾经问自己，为什么对其它人的交流少了，你会遗憾；和我的交流少了，你却似乎一点也不觉得重要？既然你觉得我无足轻重，那我为什么要这样珍视你？

也许问题不是谁更努力，只是我终于开始承认，当阳光照耀我，我再回之以辉光，或许才是不致耗尽自己的方式。

---

暑假，陆陆续续很多比赛的决赛都结束了，很多同学、朋友都拿到了国奖。羡慕别人的努力都获得了回报，羡慕他们的人生似乎都在熠熠发光，而我还总是困在情绪里失落。聪明的孩子们“努力了却还是觉得没收获“的挫败大多是因为竞赛，然而我就连课内的成绩都会有”我明明有努力读书为什么还考得这么烂“的情况，上学期失恋以后边哭边挣扎着复习得到的课内成绩也因为没心思学习落下了很多。

我的人生似乎很无聊很不成功，对过往人生的剖析上，过分重视情情爱爱，前任说”我没有办法把恋爱当成生活的全部“（~~但是我真的觉得自己没有这样要求过他啊喂~~）。思维上也没有什么深刻的见解，就连写出来的这篇随笔也被GPT锐评“用平庸的意象包装掩盖真心，本可以挖掘的地方却一笔带过不深刻”。人生目标和技术什么的，大多算是随波逐流的1/4吊子水平（~~也可能是0哎~~）也没什么像样的奖项和项目。总是因为害怕未知而不敢出发，静不下心来坚持，可能是我最大的问题。

GPT安慰我，*“但是哪怕今天真的很难过，也不会永远这么难过。”* 谢谢AI，我没有人承接的无病呻吟有了去处，没有实体的代码和权重或许能永远陪伴我。

19岁的时候，我第一次爱人；20岁的时候，我第一次失去一段感情。

20岁的暑假，我好像也终于开始明白，有些事情不是努力就一定有结果，有些失败并不意味着不够努力。

或许没关系，一切都来得及。可能我只是又一次一头扎进鸡汤里，但这一次喝饱饱地再出来吧。`
  }
];

const featuredPost = {
  id: "featured",
  title: "其实这篇还没想好写什么，嘿嘿",
  date: "2026.08.26",
  excerpt: "不知道写什么，就先放一张《孤独摇滚！》的截图好力",
  body: `印象里高中在漫游数学社的时候，社团里有放过《孤独摇滚！》。当时觉得这番可无聊了，高中女孩子的内心碎碎念有什么好看的。
  
  暑假看完MYGO以后突然觉得这种日常番有意思了，这种相互扶持、为了梦想突破自我的俗套剧情，竟然因为可爱用心甚至别致的人物刻画而变得有趣了起来。高中生平平淡淡的幸福也很珍贵啊。
  
  **真香**，高中的我好没品。`
};

const defaultGames = [
  { title: "Hades", detail: "逃离地狱的第 17 次尝试", rating: "9.4", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header.jpg" },
  { title: "Balatro", detail: "一局又一局的牌桌实验", rating: "8.8", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/2379780/header.jpg" },
  { title: "Hollow Knight", detail: "在圣巢继续漫游", rating: "9.1", image: "https://cdn.cloudflare.steamstatic.com/steam/apps/367520/header.jpg" }
];

const defaultTodos = [
  { id: 1, text: "完成个人网站第一版", dueDate: dateWithOffset(0), done: true },
  { id: 2, text: "写一篇关于最近游戏的文章", dueDate: dateWithOffset(3), done: false },
  { id: 3, text: "整理六月拍摄的照片", dueDate: dateWithOffset(6), done: false },
  { id: 4, text: "读完手边的书", dueDate: dateWithOffset(12), done: false }
];

const calendarEvents = [
  { date: "2026-09-20", text: "调休上班", kind: "workday" },
  { date: "2026-09-25", text: "中秋节休假", kind: "holiday" },
  { date: "2026-09-26", text: "中秋节休假", kind: "holiday" },
  { date: "2026-09-27", text: "中秋节休假", kind: "holiday" },
  { date: "2026-10-01", text: "国庆节休假", kind: "holiday" },
  { date: "2026-10-02", text: "国庆节休假", kind: "holiday" },
  { date: "2026-10-03", text: "国庆节休假", kind: "holiday" },
  { date: "2026-10-04", text: "国庆节休假", kind: "holiday" },
  { date: "2026-10-05", text: "国庆节休假", kind: "holiday" },
  { date: "2026-10-06", text: "国庆节休假", kind: "holiday" },
  { date: "2026-10-07", text: "国庆节休假", kind: "holiday" },
  { date: "2026-10-10", text: "调休上班", kind: "workday" }
];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let browserStorageAvailable = true;
const getStored = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    browserStorageAvailable = false;
    return fallback;
  }
};
const setStored = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    browserStorageAvailable = false;
    return false;
  }
};

let posts = [];
let todos = [];
let postsError = "";
let todosError = "";
let todosLoaded = false;
let postsLoaded = false;
const readerRequests = new Map();
let adminPosts = [];
const postDetails = new Map();
let calendarCursor = new Date();
calendarCursor.setDate(1);
calendarCursor.setHours(12, 0, 0, 0);
let calendarTracksCurrentMonth = true;
let calendarMemoryDate = "";
let observedDate = toLocalISO(new Date());
let editorMedia = {};
let editingPostId = null;
let editingTodo = null;
const pendingTodoChanges = new Set();
const authState = { authenticated: false, csrfToken: "", admin: null };

function setAuthState(next) {
  const wasAuthenticated = authState.authenticated;
  Object.assign(authState, next);
  if (wasAuthenticated !== authState.authenticated) document.dispatchEvent(new Event("keyi-auth-change"));
}

async function apiFetch(path, options = {}) {
  const headers = { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) };
  if (authState.csrfToken) headers["X-CSRF-Token"] = authState.csrfToken;
  const response = await fetch(path, { credentials: "same-origin", ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && path !== "/api/auth/login") {
      setAuthState({ authenticated: false, csrfToken: "", admin: null });
      closeModals();
    }
    throw new Error(data.error?.message || "请求失败");
  }
  return data;
}

async function refreshAuth() {
  try { setAuthState(await apiFetch("/api/auth/session")); if (authState.admin) $("#manager-identity").textContent = `已登录：${authState.admin.username}`; } catch { setAuthState({ authenticated: false, csrfToken: "", admin: null }); }
}

async function fetchContentList(key) {
  const data = await apiFetch(`/api/${key}`);
  if (!Array.isArray(data[key])) throw new Error("内容接口没有返回有效数据，请检查网站后端");
  return data[key];
}

function contentError(error) {
  if (error instanceof TypeError) return "无法连接网站后端，请确认服务正在运行，再刷新页面。";
  return `内容暂时无法加载：${error.message}。`;
}

function contentNotice(message) {
  return `<p class="empty-state">${escapeHtml(message)}</p>`;
}

async function loadList(key) {
  if (location.protocol === "file:") {
    return { items: [], error: "当前是文件预览。请在项目目录运行 npm start，再用终端显示的本地网址打开网站。" };
  }
  try { return { items: await fetchContentList(key), error: "" }; }
  catch (error) { return { items: [], error: contentError(error) }; }
}

function loadContent() {
  return Promise.all([
    loadList("posts").then(({ items, error }) => {
      posts = items;
      postsError = error;
      postsLoaded = true;
      renderPosts();
      renderArchive();
      renderCalendar();
      if (readerRoute && !renderedReaderPost && getPost(readerRoute)) {
        $("#article-title").textContent = getPost(readerRoute).title;
      }
    }),
    loadList("todos").then(({ items, error }) => {
      todos = items;
      todosError = error;
      todosLoaded = true;
      renderTodos();
    })
  ]);
}

async function loadAdminPosts() {
  if (!authState.authenticated) return;
  try { adminPosts = (await apiFetch("/api/admin/posts")).posts || []; renderManagerPosts(); } catch (error) { if (authState.authenticated) $("#editor-status").textContent = error.message; }
}

function openLogin() {
  $("#login-modal").hidden = false;
  $("#login-status").textContent = "";
  ($("#login-username").value ? $("#login-password") : $("#login-username")).focus();
}

function getAllPosts() { return [...posts].sort((a, b) => String(b.publishedOn).localeCompare(String(a.publishedOn)) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0)); }

function renderIcons() {
  if (window.lucide) window.lucide.createIcons();
}

const calloutTypes = {
  note: { label: "Note", icon: "sticky-note" },
  abstract: { label: "Abstract", icon: "file-text" },
  info: { label: "Info", icon: "info" },
  todo: { label: "Todo", icon: "circle-check" },
  tip: { label: "Tip", icon: "lightbulb" },
  success: { label: "Success", icon: "circle-check-big" },
  question: { label: "Question", icon: "circle-help" },
  warning: { label: "Warning", icon: "triangle-alert" },
  failure: { label: "Failure", icon: "circle-x" },
  danger: { label: "Danger", icon: "octagon-alert" },
  bug: { label: "Bug", icon: "bug" },
  example: { label: "Example", icon: "flask-conical" },
  quote: { label: "Quote", icon: "quote" }
};

const calloutAliases = {
  summary: "abstract", tldr: "abstract", hint: "tip", important: "tip", check: "success", done: "success",
  help: "question", faq: "question", caution: "warning", attention: "warning", fail: "failure", missing: "failure",
  error: "danger", cite: "quote"
};

function escapeText(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function normalizeMarkdownLinkSyntax(markdown) {
  const protectedSegments = [];
  const protect = (match) => {
    protectedSegments.push(match);
    return `\u0000MD_PROTECTED_${protectedSegments.length - 1}\u0000`;
  };

  // Do not rewrite links inside fenced or inline code, where the source text is literal.
  let source = markdown.replace(/(`{3,}[\s\S]*?`{3,}|`[^`\n]+`)/g, protect);
  source = source.replace(/\[([^\]\n]+)\]\\\(([^)\n]+)\\?\)/g, "[$1]($2)");
  source = source.replace(/!\[\[([^\]\n]+)\]\]|\[\[([^\]\n]+)\]\]/g, (match, imageTarget, linkTarget) => {
    if (imageTarget) return match;
    const [targetAndHeading, customLabel] = linkTarget.split("|");
    const [target, heading] = targetAndHeading.split("#");
    const post = findPostByTarget(target);
    if (!post) return match;
    const label = (customLabel || target).trim().replace(/[\\[\]]/g, "\\$&");
    const href = `#post/${encodeURIComponent(post.id)}${heading ? `?heading=${encodeURIComponent(heading.trim())}` : ""}`;
    return `[${label}](${href})`;
  });

  return source.replace(/\u0000MD_PROTECTED_(\d+)\u0000/g, (_, index) => protectedSegments[Number(index)]);
}

function findPostByTarget(target) {
  const normalizedTarget = String(target || "").trim().replace(/\.md$/i, "");
  return getAllPosts().find((post) => post.id === normalizedTarget || post.title === normalizedTarget);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function normalizeMediaKey(value) {
  const rawValue = String(value || "");
  let decodedValue = rawValue;
  try { decodedValue = decodeURIComponent(rawValue); } catch { /* Keep filenames containing a literal percent sign usable. */ }
  return decodedValue.replaceAll("\\", "/").replace(/^\.\//, "").trim();
}

function mediaLookup(media, value) {
  const key = normalizeMediaKey(value);
  const basename = key.split("/").pop();
  return [key, key.toLowerCase(), basename, basename.toLowerCase()]
    .filter((name) => Object.hasOwn(media, name)).map((name) => media[name]).find((url) => typeof url === "string");
}

function resolveMarkdownMedia(markdown, media = {}) {
  if (!Object.keys(media).length) return markdown;
  const protectedSegments = [];
  const protect = (match) => {
    protectedSegments.push(match);
    return `\u0000MEDIA_PROTECTED_${protectedSegments.length - 1}\u0000`;
  };
  let source = markdown.replace(/(`{3,}[\s\S]*?`{3,}|`[^`\n]+`)/g, protect);
  source = source.replace(/!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (match, rawPath, rawSize) => {
    const key = normalizeMediaKey(rawPath);
    if (!mediaLookup(media, key)) return match;
    const size = /^\d+(?:\.\d+)?(?:px)?$/i.test(String(rawSize || "").trim()) ? String(rawSize).trim().replace(/px$/i, "") : "";
    return `![${key}](media:${encodeURIComponent(key)}${size ? `?width=${size}` : ""})`;
  });
  source = source.replace(/!\[([^\]]*)\]\((?!media:)([^)\n]+)\)/g, (match, alt, rawPath) => {
    const path = rawPath.trim().replace(/^<|>$/g, "");
    const key = normalizeMediaKey(path);
    return mediaLookup(media, key) ? `![${alt}](media:${encodeURIComponent(key)})` : match;
  });
  return source.replace(/\u0000MEDIA_PROTECTED_(\d+)\u0000/g, (_, index) => protectedSegments[Number(index)]);
}

function mediaMarkdownToHtml(markdown, media = {}) {
  if (!Object.keys(media).length) return markdown;
  return markdown.replace(/!\[([^\]]*)\]\(media:([^)?\s]+)(?:\?width=(\d+(?:\.\d+)?))?\)/g, (match, alt, encodedKey, width) => {
    const key = normalizeMediaKey(encodedKey);
    const dataUrl = mediaLookup(media, key);
    if (!dataUrl) return match;
    return `<img src="${escapeAttribute(dataUrl)}" alt="${escapeAttribute(alt)}"${width ? ` width="${width}"` : ""} />`;
  });
}

const markdownMathDelimiters = [
  { left: "$$", right: "$$", display: true },
  { left: "\\[", right: "\\]", display: true },
  { left: "\\(", right: "\\)", display: false },
  { left: "$", right: "$", display: false }
];
let mathMarkdownParser;

function readMarkdownMath(source, displayOnly = false) {
  const delimiter = markdownMathDelimiters.find(({ left }) => source.startsWith(left));
  if (!delimiter || (displayOnly && !delimiter.display)) return;
  const { left, right, display } = delimiter;
  let braces = 0;
  for (let end = left.length; end < source.length; end++) {
    const character = source[end];
    if (!display && (character === "\n" || character === "\r")) return;
    if (braces <= 0 && source.startsWith(right, end)) {
      if (left === "$" && source[end + 1] === "$") return;
      if (source.slice(left.length, end).trim()) return source.slice(0, end + right.length);
      return;
    }
    if (character === "\\") end++;
    else if (character === "{") braces++;
    else if (character === "}") braces--;
  }
}

function bilibiliVideo(input) {
  let source = input.trim().replace(/\\([<>()])/g, "$1");
  const image = source.match(/^!\[[^\]]*\]\((.*)\)$/);
  if (image) source = image[1].trim();
  const embed = source.match(/^<iframe\b[^>]*?\ssrc\s*=\s*(["'])([^"'<>]+)\1[^>]*>\s*<\/iframe>$/i);
  if (embed) source = embed[2];
  if (!/^(?:https?:)?\/\/(?:player|www)\.bilibili\.com\//i.test(source)) return;
  let url;
  try { url = new URL(source.replaceAll("&amp;", "&"), "https://www.bilibili.com"); }
  catch { return; }
  const player = url.hostname === "player.bilibili.com" && url.pathname === "/player.html";
  const id = player ? url.searchParams.get("bvid")
    : url.hostname === "www.bilibili.com" && url.pathname.match(/^\/video\/(BV[A-Za-z0-9]{10})\/?$/)?.[1];
  if (!/^BV[A-Za-z0-9]{10}$/.test(id)) return;
  const digits = key => {
    const value = url.searchParams.get(key);
    return /^[1-9]\d{0,19}$/.test(value) ? value : "";
  };
  const p = digits("p") || "1";
  const params = new URLSearchParams({ isOutside: "true", bvid: id, p, autoplay: "0" });
  for (const key of ["aid", "cid"]) if (player && digits(key)) params.set(key, digits(key));
  return {
    src: "https://player.bilibili.com/player.html?" + params,
    href: "https://www.bilibili.com/video/" + id + "/?p=" + p
  };
}

function renderBilibiliVideos(container) {
  // Rebuild only known player URLs after sanitization. Never copy pasted HTML attributes.
  for (const block of container.querySelectorAll("div.bilibili-video")) {
    const video = bilibiliVideo(block.textContent);
    if (!video) continue;
    const frame = document.createElement("iframe");
    frame.title = "哔哩哔哩视频";
    frame.loading = "lazy";
    frame.allowFullscreen = true;
    frame.allow = "picture-in-picture; fullscreen";
    frame.src = video.src;
    const link = document.createElement("a");
    link.href = video.href;
    link.textContent = "在哔哩哔哩观看 ↗";
    block.replaceChildren(frame, link);
  }
}

function createMathMarkdownParser(Marked) {
  return new Marked({
    extensions: [{
      name: "bilibiliVideo",
      level: "block",
      start(source) {
        return source.search(/^(?:!\[|<iframe\b|(?:https?:)?\/\/(?:player|www)\.bilibili\.com\/)/im);
      },
      tokenizer(source) {
        const raw = source.match(/^ {0,3}(?:!\[|<iframe\b|(?:https?:)?\/\/(?:player|www)\.bilibili\.com\/)[^\n]*(?:\n|$)/i)?.[0];
        if (!raw) return;
        const video = bilibiliVideo(raw);
        if (video) return { type: "bilibiliVideo", raw, src: video.src };
      },
      renderer({ src }) {
        return '<div class="bilibili-video">' + escapeText(src) + '</div>\n';
      }
    }, {
      name: "markdownMathBlock",
      level: "block",
      tokenizer(source) {
        const formula = readMarkdownMath(source, true);
        if (!formula) return;
        const spacing = source.slice(formula.length).match(/^[ \t]*(?:\r?\n|$)/);
        if (spacing) return { type: "markdownMathBlock", raw: formula + spacing[0], formula };
      },
      renderer({ formula }) {
        return `<div class="markdown-math">${escapeText(formula)}</div>\n`;
      }
    }, {
      name: "markdownMathInline",
      level: "inline",
      start(source) {
        return source.search(/\$|\\[[(]/);
      },
      tokenizer(source) {
        const formula = readMarkdownMath(source);
        if (formula) return { type: "markdownMathInline", raw: formula };
      },
      renderer({ raw }) {
        return `<span class="markdown-math">${escapeText(raw)}</span>`;
      }
    }]
  });
}

function markdownToHtml(markdown, media = {}) {
  if (!markdown.trim()) return "<p class=\"empty-state\">开始写下第一行文字吧。</p>";
  const { marked, DOMPurify } = window;
  if (marked?.parse && DOMPurify?.isSupported && typeof DOMPurify.sanitize === "function") {
    try {
      const source = normalizeMarkdownLinkSyntax(mediaMarkdownToHtml(markdown, media));
      // Keep TeX together through Markdown parsing so KaTeX receives its original characters.
      if (!mathMarkdownParser && marked.Marked) mathMarkdownParser = createMathMarkdownParser(marked.Marked);
      const html = (mathMarkdownParser || marked).parse(source, { breaks: true, gfm: true, async: false });
      return DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true }, SANITIZE_NAMED_PROPS: true, ALLOW_DATA_ATTR: false,
        FORBID_TAGS: ["form", "style"], FORBID_ATTR: ["style", "autofocus", "autoplay"]
      });
    } catch { /* Fall back to escaped source if either local library cannot render. */ }
  }
  return `<p>${escapeText(markdown).replaceAll("\n", "<br>")}</p>`;
}

function slugifyHeading(text) {
  return String(text).trim().toLowerCase().replace(/[^\p{L}\p{N}\u4e00-\u9fff -]/gu, "").replace(/[\s-]+/g, "-") || "section";
}

function enhanceMarkdownLinks(container) {
  const usedHeadingIds = new Set();
  container.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
    const baseId = heading.id || slugifyHeading(heading.textContent);
    let id = baseId;
    let suffix = 2;
    while (usedHeadingIds.has(id)) id = `${baseId}-${suffix++}`;
    usedHeadingIds.add(id);
    heading.id = id;
  });

  container.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href") || "";
    if (/^https?:\/\//i.test(href)) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.classList.add("external-link");
    }
  });
}

const readerLibraries = new Map();
function loadReaderLibrary(name) {
  if (!readerLibraries.has(name)) {
    const script = document.createElement("script");
    script.src = `vendor/web/${name}.min.js`;
    const ready = new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () => {
        readerLibraries.delete(name);
        script.remove();
        reject(new Error(`无法加载 ${name}`));
      };
    });
    readerLibraries.set(name, ready);
    document.head.append(script);
  }
  return readerLibraries.get(name);
}

async function renderMath(container) {
  const text = container.textContent;
  if (!markdownMathDelimiters.some(({ left }) => text.includes(left))) return;
  const first = container.firstChild;
  if (!window.renderMathInElement) {
    try {
      await loadReaderLibrary("katex");
      await loadReaderLibrary("auto-render");
    } catch { return; }
    if (container.firstChild !== first || !window.renderMathInElement) return;
  }
  window.renderMathInElement(container, {
    delimiters: markdownMathDelimiters,
    throwOnError: false,
    trust: false
  });
}

function enhanceObsidianCallouts(container) {
  container.querySelectorAll("blockquote").forEach((blockquote) => {
    const firstParagraph = blockquote.firstElementChild;
    if (!firstParagraph || firstParagraph.tagName !== "P") return;
    const markerText = firstParagraph.firstChild;
    if (markerText?.nodeType !== Node.TEXT_NODE) return;
    const marker = markerText.textContent.match(/^\s*\[!([a-z]+(?:-[a-z]+)*)\]([+-])?(?:[^\S\n]+([^\n]+))?/i);
    if (!marker) return;

    const [, rawType, foldState, customTitle] = marker;
    const normalizedType = rawType.toLowerCase();
    const type = calloutTypes[normalizedType] ? normalizedType : (calloutAliases[normalizedType] || "note");
    const config = calloutTypes[type];
    const callout = document.createElement(foldState ? "details" : "aside");
    callout.className = "callout";
    callout.dataset.callout = type;
    if (foldState === "+") callout.open = true;

    const title = document.createElement(foldState ? "summary" : "div");
    title.className = "callout-title";
    const icon = document.createElement("span");
    icon.className = "callout-icon";
    icon.innerHTML = `<i data-lucide="${config.icon}"></i>`;
    const titleText = document.createElement("span");
    titleText.textContent = customTitle?.trim() || config.label;
    title.append(icon, titleText);

    markerText.textContent = markerText.textContent.slice(marker[0].length).trimStart();
    if (!markerText.textContent) {
      const next = markerText.nextSibling;
      if (next?.nodeName === "BR") next.remove();
      markerText.remove();
    }
    if (!firstParagraph.textContent.trim() && !firstParagraph.children.length) firstParagraph.remove();

    const content = document.createElement("div");
    content.className = "callout-content";
    while (blockquote.firstChild) content.append(blockquote.firstChild);
    callout.append(title, content);
    blockquote.replaceWith(callout);
  });
}

async function copyCode(button, code) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(code.textContent);
    } else {
      const textarea = document.createElement("textarea");
      textarea.value = code.textContent;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.append(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
    button.innerHTML = '<i data-lucide="check"></i>';
    button.setAttribute("aria-label", "已复制代码");
    button.title = "已复制";
    renderIcons();
    window.setTimeout(() => {
      button.innerHTML = '<i data-lucide="copy"></i>';
      button.setAttribute("aria-label", "复制代码");
      button.title = "复制代码";
      renderIcons();
    }, 1800);
  } catch {
    button.setAttribute("aria-label", "复制失败");
    button.title = "复制失败";
  }
}

function enhanceCodeBlocks(container) {
  container.querySelectorAll("pre code").forEach((code) => {
    const declaredLanguage = [...code.classList].find((className) => className.startsWith("language-"))?.slice(9);
    const language = declaredLanguage || "text";
    if (declaredLanguage && declaredLanguage !== "text" && !code.dataset.highlighted) {
      loadReaderLibrary("highlight").then(() => {
        if (code.isConnected) window.hljs.highlightElement(code);
      }).catch(() => { /* Keep the original code readable offline. */ });
    }
    const pre = code.closest("pre");
    if (!pre || pre.parentElement.classList.contains("code-block")) return;
    const block = document.createElement("div");
    block.className = "code-block";
    const toolbar = document.createElement("div");
    toolbar.className = "code-toolbar";
    toolbar.innerHTML = `<span>${escapeText(language)}</span><button class="code-copy" type="button" aria-label="复制代码" title="复制代码"><i data-lucide="copy"></i></button>`;
    pre.before(block);
    block.append(toolbar, pre);
    toolbar.querySelector(".code-copy").addEventListener("click", () => copyCode(toolbar.querySelector(".code-copy"), code));
  });
  renderIcons();
}

function renderMarkdown(container, markdown, media = {}) {
  const template = document.createElement("template");
  template.innerHTML = markdownToHtml(markdown, media);
  template.content.querySelectorAll("img").forEach(image => {
    image.loading = "lazy";
    image.decoding = "async";
  });
  container.replaceChildren(template.content);
  renderBilibiliVideos(container);
  ArticleMusic.renderCards(container);
  enhanceMarkdownLinks(container);
  enhanceObsidianCallouts(container);
  renderMath(container);
  enhanceCodeBlocks(container);
}

function readingTimeLabel(post) {
  return `${post.readingMinutes ?? "—"} MIN READ`;
}

function getPost(id) {
  return postDetails.get(id) || getAllPosts().find((post) => post.id === id);
}

function selectedFeature() {
  const ordered = getAllPosts();
  return ordered.find(post => post.featured) || ordered[0];
}

function renderPosts() {
  document.dispatchEvent(new Event("keyi-posts-render"));
  const feature = selectedFeature();
  const card = $(".featured-post");
  card.hidden = !feature;
  if (feature) {
    card.querySelector("h3").textContent = feature.title;
    card.querySelector("p").textContent = feature.excerpt;
    card.querySelector(".post-meta").textContent = "精选 · " + feature.publishedOn + " · " + readingTimeLabel(feature);
    card.querySelectorAll("a").forEach(link => link.href = "#post/" + encodeURIComponent(feature.id));
  }
  if (postsError) {
    $("#post-list").innerHTML = contentNotice(postsError);
    return;
  }
  const latestPosts = getAllPosts().filter(post => post.id !== feature?.id).slice(0, 3);
  $("#post-list").innerHTML = latestPosts.map((post) => `<article class="post-item"><div class="post-meta"><span>${escapeHtml(post.publishedOn)}</span><span>${readingTimeLabel(post)}</span></div><h3>${escapeHtml(post.title)}</h3><p>${escapeHtml(post.excerpt)}</p><a class="text-button" href="#post/${encodeURIComponent(post.id)}">阅读全文 <i data-lucide="arrow-up-right"></i></a></article>`).join("");
  renderIcons();
}

const archiveSearch = $("#archive-search");
const archiveSort = $("#archive-sort");
let archiveScroll = 0;
let archiveRows = [];

function filterArchive() {
  const terms = archiveSearch.value.trim().toLowerCase().split(/\s+/);
  let count = 0;
  for (const { row, text } of archiveRows) {
    row.hidden = !terms.every(term => text.includes(term));
    if (!row.hidden) row.querySelector(".archive-number").textContent = String(++count).padStart(2, "0");
  }
  $("#archive-count").textContent = count === archiveRows.length ? `${count} 篇记录` : `${count} / ${archiveRows.length} 篇记录`;
  $("#archive-empty").hidden = count > 0 || !archiveRows.length;
}

archiveSearch.addEventListener("input", filterArchive);
archiveSort.addEventListener("change", renderArchive);
$("#archive-reset").onclick = () => {
  archiveSearch.value = "";
  filterArchive();
  archiveSearch.focus();
};

function renderArchive() {
  if ($("#archive-view").hidden) return;
  $(".archive-tools").hidden = !!postsError || !posts.length;
  $("#archive-empty").hidden = true;
  if (postsError) {
    $("#archive-count").textContent = "";
    $("#archive-list").innerHTML = contentNotice(postsError);
    return;
  }
  const allPosts = getAllPosts();
  if (archiveSort.value === "old") allPosts.reverse();
  $("#archive-list").innerHTML = allPosts.map((post, index) => `<article class="archive-item"><span class="archive-number">${String(index + 1).padStart(2, "0")}</span><div class="archive-copy"><div class="post-meta"><span>${escapeHtml(post.publishedOn)}</span><span>${readingTimeLabel(post)}</span></div><h2><a href="#post/${encodeURIComponent(post.id)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt)}</p></div><a class="icon-button small" href="#post/${encodeURIComponent(post.id)}" aria-label="阅读 ${escapeAttribute(post.title)}" title="阅读文章"><i data-lucide="arrow-up-right"></i></a></article>`).join("");
  archiveRows = $$(".archive-item").map((row, i) => {
    const { title, excerpt, publishedOn } = allPosts[i];
    return { row, text: [title, excerpt, publishedOn].join(" ").toLowerCase() };
  });
  filterArchive();
  if (!allPosts.length) $("#archive-list").innerHTML = contentNotice(postsLoaded ? "还没有发布文章。" : "正在加载文章…");
  renderIcons();
}

function renderGames(games) {
  $("#games-list").innerHTML = games.map((game) => `<article class="game-card"><div class="game-art"><span aria-hidden="true">${escapeHtml(game.title)}</span></div><div><h3>${escapeHtml(game.title)}</h3><p>${escapeHtml(game.detail)}</p><div class="game-rating"><span>${game.rating ? `★ ${escapeHtml(String(game.rating))}` : "STEAM"}</span><span>RECENTLY PLAYED</span></div></div></article>`).join("");
  $$("#games-list .game-art").forEach((art, index) => loadSteamCover(art, games[index]));
}

function tryCover(url) {
  return new Promise(resolve => {
    const image = new Image();
    image.alt = "";
    image.referrerPolicy = "no-referrer";
    const timer = setTimeout(() => finish(null), 5000);
    function finish(result) {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      if (!result) image.removeAttribute("src");
      resolve(result);
    }
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = url;
  });
}

async function loadSteamCover(art, game) {
  if (art.dataset.loading) return;
  art.dataset.loading = "true";
  const attempted = new Set();
  async function showCover({ image, imageFallback }) {
    const candidates = [image, imageFallback];
    if (image?.startsWith("https://shared.akamai.steamstatic.com/")) {
      candidates.push(image.replace("shared.akamai.steamstatic.com", "shared.cloudflare.steamstatic.com"));
    }
    for (const url of candidates) {
      if (!art.isConnected) return true;
      if (!url || attempted.has(url)) continue;
      attempted.add(url);
      const loaded = await tryCover(url);
      if (loaded) {
        art.replaceChildren(loaded);
        return true;
      }
    }
    return false;
  }
  try {
    if (await showCover(game) || !game.appid) return;
    // Older cached lists may only contain the legacy, unhashed URL.
    const response = await fetch(`/api/steam/image/${encodeURIComponent(game.appid)}`, { signal: AbortSignal.timeout(10000) });
    if (response.ok) await showCover(await response.json());
  } catch {
    // Keep the title visible and retry when the panel reopens.
  } finally {
    delete art.dataset.loading;
  }
}

let gamesLoading = false;
let gamesValidUntil = 0;
let recentGames = [];
async function loadSteamGames() {
  if (gamesLoading) return;
  if (Date.now() < gamesValidUntil) {
    $$("#games-list .game-art").forEach((art, i) => {
      if (!art.querySelector("img")) loadSteamCover(art, recentGames[i]);
    });
    return;
  }
  gamesLoading = true;
  const status = $("#games-status");
  status.textContent = "正在加载最近的游戏记录…";
  try {
    const response = await fetch("/api/steam/recent", {
      headers: { Accept: "application/json" }, signal: AbortSignal.timeout(22000)
    });
    if (!response.ok) throw new Error("Steam endpoint unavailable");
    const payload = await response.json();
    if (!Array.isArray(payload.games)) throw new Error("Invalid game list");
    const games = payload.games.map(game => ({
      appid: game.appid, title: game.name, detail: game.detail || "最近玩过",
      image: game.image, imageFallback: game.imageFallback
    }));
    status.textContent = payload.stale ? "缓存数据 · Steam 暂时不可用" : "";
    if (games.length) renderGames(games);
    else $("#games-list").innerHTML = '<p class="games-status">最近没有可公开的游戏记录</p>';
    recentGames = games;
    gamesValidUntil = Date.now() + (payload.stale ? 10000 : 300000);
  } catch (error) {
    console.warn("Steam games unavailable", error?.message || error);
    status.textContent = recentGames.length ? "最近一次加载的记录 · Steam 暂时不可用" : "演示内容 · Steam 数据暂时无法加载";
    if (!recentGames.length) renderGames(defaultGames);
  } finally {
    gamesLoading = false;
  }
}

function getWeeklyStatus(items, now) {
  const today = toLocalISO(now);
  const lastDay = dateWithOffset(6, now);
  // The calendar already shows due dates from these same to-do records.
  const pending = items.filter((item) => !item.done);
  const dueSoon = pending.filter((item) => item.dueDate >= today && item.dueDate <= lastDay).length;
  const overdue = pending.filter((item) => item.dueDate && item.dueDate < today).length;
  const details = [`待办 ${pending.length} 项`, `7 天内到期 ${dueSoon} 项`];
  if (overdue) details.push(`已逾期 ${overdue} 项`);

  const month = now.getMonth() + 1;
  let message = "手头有点事，慢慢来";
  if (!pending.length) message = "最近比较闲，或许正在享受生活";
  else if (month === 6 || month === 12) message = "严苛的期末月几乎要了我的命";
  else if (pending.length >= 5 || dueSoon >= 3 || overdue >= 2) message = "已忙晕😵‍💫";
  else if (overdue) message = "DDL 不要追杀我😖";
  else if (pending.length >= 3 || dueSoon >= 2) message = "事情有点多...赶due中";

  return { message, summary: details.join(" · ") };
}

function renderWeeklyStatus(now = new Date()) {
  if (!todosLoaded) return;
  const status = $("#weekly-status");
  const summary = $("#weekly-status-summary");
  if (todosError) {
    status.textContent = "暂时读不到待办";
    summary.textContent = "打开日程可以查看加载提示。";
    return;
  }
  const current = getWeeklyStatus(todos, now);
  status.textContent = current.message;
  summary.textContent = current.summary;
}

async function completeTodo(id, done) {
  if (!authState.authenticated || pendingTodoChanges.has(id)) return;
  const item = todos.find((todo) => String(todo.id) === id);
  if (!item) return;
  pendingTodoChanges.add(id);
  renderTodos();
  try {
    const { todo } = await apiFetch(`/api/todos/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ done, version: item.version })
    });
    Object.assign(item, todo);
    if (editingTodo?.id === id && editingTodo.version === item.version - 1) {
      editingTodo.version = item.version;
    }
  } catch (error) {
    alert(error.message);
  } finally {
    pendingTodoChanges.delete(id);
    renderTodos();
  }
}

function setTodoDraft(item = null) {
  editingTodo = item ? { id: String(item.id), version: item.version } : null;
  $("#todo-input").value = item?.text || "";
  $("#todo-date").value = item?.dueDate || toLocalISO(new Date());
  $("#save-todo").textContent = item ? "保存修改" : "添加";
  $("#cancel-todo-edit").hidden = !item;
}

function renderTodos() {
  const completed = todos.filter((todo) => todo.done).length;
  const percentage = todos.length ? Math.round(completed / todos.length * 100) : 0;
  $("#todo-progress-value").textContent = `${percentage}%`;
  $("#todo-progress-bar").style.width = `${percentage}%`;
  $("#add-todo").hidden = !authState.authenticated;
  $("#todo-list").innerHTML = todosError ? contentNotice(todosError) : todos.map((todo) => {
    const id = String(todo.id);
    const control = authState.authenticated && !pendingTodoChanges.has(id) ? `data-todo-id="${escapeAttribute(id)}"` : "disabled";
    return `<label class="todo-row ${todo.done ? "done" : ""}"><input type="checkbox" ${control} ${todo.done ? "checked" : ""} /><span>${escapeHtml(todo.text)}</span><time>${formatDueDate(todo.dueDate)}</time></label>`;
  }).join("");
  $("#manager-todo-list").innerHTML = authState.authenticated ? todos.map((todo) => {
    const id = escapeAttribute(todo.id);
    const title = escapeAttribute(todo.text);
    return `<div class="manager-todo-item">
      <div class="manager-todo-copy"><span>${escapeHtml(todo.text)}</span><time>截止 ${formatDueDate(todo.dueDate, true)}</time></div>
      <div class="manager-todo-actions">
        <button class="icon-button small" type="button" data-edit-todo="${id}" aria-label="编辑 ${title}"><i data-lucide="pencil"></i></button>
        <button class="delete-button" type="button" data-delete-todo="${id}" aria-label="删除 ${title}"><i data-lucide="trash-2"></i></button>
      </div>
    </div>`;
  }).join("") : "";
  renderCalendar();
  renderWeeklyStatus();
  renderIcons();
}

function escapeHtml(value) { const div = document.createElement("div"); div.textContent = value; return div.innerHTML; }
function escapeAttribute(value) { return escapeHtml(String(value)).replaceAll('"', "&quot;").replaceAll("'", "&#39;"); }

function formatDueDate(isoDate, includeYear = false) {
  if (!isoDate) return "未设置";
  const [year, month, day] = isoDate.split("-");
  return includeYear ? `${year}.${month}.${day}` : `${month}.${day}`;
}

function renderCalendarPostcard() {
  const postcard = $("#calendar-postcard");
  const memories = getAllPosts().filter((post) => post.publishedOn === calendarMemoryDate);
  postcard.hidden = !memories.length;
  postcard.innerHTML = memories.length ? `<time datetime="${calendarMemoryDate}">${formatDueDate(calendarMemoryDate, true)} · 来自这一天的明信片</time>${memories.map((post) => `<a href="#post/${encodeURIComponent(post.id)}">${escapeHtml(post.title)}</a>${post.excerpt ? `<p>${escapeHtml(post.excerpt)}</p>` : ""}`).join("")}` : "";
}

function renderCalendar() {
  const grid = $("#calendar-grid");
  if (!grid) return;
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  const firstDay = new Date(year, month, 1, 12);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const today = toLocalISO(new Date());
  const memoryDates = new Set(posts.map((post) => post.publishedOn));
  $("#calendar-month").textContent = `${year}年 ${month + 1}月`;
  grid.innerHTML = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, 1 - mondayOffset + index, 12);
    const isoDate = toLocalISO(date);
    const dayTodos = todos.filter((todo) => todo.dueDate === isoDate);
    const dayEvents = calendarEvents.filter((event) => event.date === isoDate);
    const scheduleItems = [...dayEvents.map((event) => ({ text: event.text, kind: event.kind })), ...dayTodos.map((todo) => ({ text: todo.text, todo }))];
    const tooltipItems = scheduleItems.map((item) => {
      const text = escapeHtml(item.text);
      if (!item.todo) return `<span class="calendar-tooltip-event ${item.kind}-event">${text}</span>`;
      const classes = `calendar-tooltip-todo ${item.todo.done ? "done" : ""}`;
      const title = escapeAttribute(item.text);
      const id = String(item.todo.id);
      if (!authState.authenticated || pendingTodoChanges.has(id)) {
        return `<span class="${classes}" title="${title}">${text}</span>`;
      }
      return `<button class="${classes}" type="button" data-calendar-todo-id="${escapeAttribute(id)}" title="${title}">${text}</button>`;
    }).join("");
    const classes = ["calendar-day", date.getMonth() !== month ? "outside" : "", isoDate === today ? "today" : "", scheduleItems.length ? "has-schedule" : "", dayEvents.some((event) => event.kind === "holiday") ? "holiday-day" : "", dayEvents.some((event) => event.kind === "workday") ? "workday-day" : ""].filter(Boolean).join(" ");
    const dotClass = dayEvents.some((event) => event.kind === "holiday") ? "holiday-dot" : dayEvents.some((event) => event.kind === "workday") ? "workday-dot" : "";
    const memory = date.getMonth() === month && memoryDates.has(isoDate)
      ? `<button class="calendar-memory" type="button" data-calendar-memory="${isoDate}" aria-label="${month + 1}月${date.getDate()}日的明信片" aria-expanded="${calendarMemoryDate === isoDate}" aria-controls="calendar-postcard"><span aria-hidden="true">☾</span></button>`
      : "";
    return `<div class="${classes}" data-calendar-date="${isoDate}"><span class="calendar-date">${date.getDate()}</span>${scheduleItems.length ? `<i class="calendar-dot ${dotClass}" aria-hidden="true"></i><div class="calendar-tooltip" role="tooltip">${tooltipItems}</div>` : ""}${memory}</div>`;
  }).join("");
  renderCalendarPostcard();
  document.dispatchEvent(new Event("keyi-calendar-render"));
  renderIcons();
}

function moveCalendar(monthDelta) {
  calendarMemoryDate = "";
  calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + monthDelta, 1, 12);
  calendarTracksCurrentMonth = false;
  renderCalendar();
}

function resetCalendarToCurrentMonth() {
  calendarMemoryDate = "";
  calendarCursor = new Date();
  calendarCursor.setDate(1);
  calendarCursor.setHours(12, 0, 0, 0);
  calendarTracksCurrentMonth = true;
  renderCalendar();
}

let readerRoute = "";
let renderedReaderPost;

const articleOutline = (() => {
  const content = $("#article-content");
  const outline = $("#article-outline");
  const details = $("#article-outline-details");
  const list = $("#article-outline-list");
  const desktop = matchMedia("(min-width: 1280px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let entries = [];
  let active;
  let bottomTarget;
  let frame = 0;

  function revealActiveLink() {
    if (!active || !details.open) return;
    const bounds = list.getBoundingClientRect();
    const item = active.link.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top - 4;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom + 4;
  }

  function setActive(entry) {
    if (entry === active) return;
    active?.link.removeAttribute("aria-current");
    active = entry;
    active?.link.setAttribute("aria-current", "location");
    revealActiveLink();
  }

  function updateActive() {
    const line = Math.min(145, innerHeight * .23);
    let nearest;
    let lastInView;
    for (const entry of entries) {
      if (!entry.heading.getClientRects().length) continue;
      const top = entry.heading.getBoundingClientRect().top;
      if (top <= line) nearest = entry;
      if (top < innerHeight) lastInView = entry;
    }
    const atBottom = scrollY > 0 && document.documentElement.scrollHeight - scrollY - innerHeight <= 2;
    if (atBottom) {
      const targetTop = bottomTarget?.heading.getBoundingClientRect().top;
      setActive(targetTop >= 0 && targetTop < innerHeight ? bottomTarget : lastInView);
    } else setActive(nearest);
  }

  function schedule() {
    if (frame || !entries.length) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      updateActive();
    });
  }

  function jump(headingId) {
    const escaped = CSS.escape(headingId);
    const heading = content.querySelector(`#${escaped}`) || content.querySelector(`#${CSS.escape(slugifyHeading(headingId))}`);
    if (!heading) return;
    let fold = heading.closest("details:not([open])");
    while (fold) {
      fold.open = true;
      fold = fold.parentElement.closest("details:not([open])");
    }
    bottomTarget = entries.find((entry) => entry.heading === heading);
    setActive(bottomTarget);
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
    schedule();
  }

  function clear() {
    entries = [];
    active = undefined;
    bottomTarget = undefined;
    list.replaceChildren();
    list.scrollTop = 0;
    details.open = false;
    outline.hidden = true;
  }

  function mount(id) {
    clear();
    const parents = [{ level: 0, list }];
    for (const heading of content.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
      const title = heading.textContent.trim();
      if (!title || heading.closest("blockquote, .callout")) continue;
      const level = Number(heading.tagName[1]);
      while (parents.at(-1).level >= level) parents.pop();
      const parent = parents.at(-1);
      if (!parent.list) {
        parent.list = document.createElement("ol");
        parent.item.append(parent.list);
      }
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = "#post/" + encodeURIComponent(id) + "?" + new URLSearchParams({ heading: heading.id });
      link.textContent = title;
      link.addEventListener("click", (event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (!desktop.matches) details.open = false;
        if (link.hash === location.hash) {
          event.preventDefault();
          jump(heading.id);
        }
      });
      item.append(link);
      parent.list.append(item);
      parents.push({ level, item });
      entries.push({ heading, link });
    }
    outline.hidden = !entries.length;
    details.open = desktop.matches && entries.length > 0;
    schedule();
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  new ResizeObserver(schedule).observe(content);
  desktop.addEventListener("change", () => { if (entries.length) details.open = desktop.matches; });
  details.addEventListener("toggle", revealActiveLink);
  return { mount, clear, jump };
})();

function fetchReaderPost(id) {
  if (!readerRequests.has(id)) {
    const request = apiFetch(`/api/posts/${encodeURIComponent(id)}?media=links`, { priority: "high" })
      .then(({ post }) => {
        if (!post || typeof post.body !== "string") throw new Error("文章数据不完整");
        postDetails.set(id, post);
        return post;
      })
      .finally(() => readerRequests.delete(id));
    readerRequests.set(id, request);
  }
  return readerRequests.get(id);
}

async function openReader(id, headingTarget = "") {
  let post = getPost(id);
  if (typeof post?.body !== "string") {
    $("#article-title").textContent = post?.title || "";
    $("#article-meta").textContent = "正在加载正文…";
    $("#article-content").replaceChildren();
    try {
      post = await fetchReaderPost(id);
    } catch {
      if (readerRoute !== id || renderedReaderPost) return;
      $("#article-meta").textContent = "正文加载失败，请检查网络后重试。";
      const retry = document.createElement("button");
      retry.className = "text-button";
      retry.textContent = "重新加载";
      retry.onclick = () => openReader(id, headingTarget);
      $("#article-content").replaceChildren(retry);
      return;
    }
  }
  if (readerRoute !== id) return;
  if (renderedReaderPost !== post) {
    renderedReaderPost = post;
    $("#article-title").textContent = post.title;
    $("#article-meta").textContent = `${post.publishedOn} · ${readingTimeLabel(post)}`;
    renderMarkdown($("#article-content"), post.body, post.media || {});
    ArticleMusic.mount(id);
    articleOutline.mount(id);
  }
  if (headingTarget) {
    const requestedRoute = window.location.hash;
    window.requestAnimationFrame(() => {
      if (readerRoute === id && window.location.hash === requestedRoute) articleOutline.jump(headingTarget);
    });
  }
}

function renderManagerPosts() {
  const list = $("#manager-post-list");
  if (!list) return;
  const allPosts = adminPosts.length ? adminPosts : getAllPosts();
  list.innerHTML = allPosts.length ? allPosts.map((post) => `<article class="manager-post-item"><div><strong>${escapeHtml(post.title)}</strong><span>${escapeHtml(post.publishedOn)} · ${escapeHtml(post.excerpt || "无简介")}</span></div><div class="manager-post-actions"><button class="text-button" type="button" data-edit-post="${escapeAttribute(post.id)}"><i data-lucide="pencil"></i>编辑</button><button class="delete-button" type="button" data-delete-post="${escapeAttribute(post.id)}" aria-label="删除 ${escapeAttribute(post.title)}"><i data-lucide="trash-2"></i></button></div></article>`).join("") : '<p class="empty-state">还没有已保存的文章。</p>';
  list.querySelectorAll("[data-edit-post]").forEach((button, index) => {
    button.addEventListener("click", () => startEditingPost(button.dataset.editPost));
    const post = allPosts[index];
    if (post.deletedAt || post.status !== "published") return;
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "text-button";
    pick.disabled = post.featured;
    pick.textContent = post.featured ? "已精选" : "设为精选";
    pick.onclick = async () => {
      pick.disabled = true;
      try {
        const result = await apiFetch("/api/admin/posts/" + encodeURIComponent(post.id) + "/featured", { method: "PUT" });
        posts = result.posts;
        postDetails.clear();
        renderPosts();
        renderArchive();
        await loadAdminPosts();
      } catch (error) {
        pick.disabled = false;
        alert(error.message);
      }
    };
    button.before(pick);
  });
  list.querySelectorAll("[data-delete-post]").forEach((button) => button.addEventListener("click", () => deletePost(button.dataset.deletePost)));
  renderIcons();
}

async function startEditingPost(id) {
  // The reader's media links are not the original data URLs required on save.
  let post = adminPosts.find(item => item.id === id);
  if (!post?.body) { try { post = (await apiFetch(`/api/posts/${encodeURIComponent(id)}`)).post; postDetails.set(id, post); } catch (error) { alert(error.message); return; } }
  if (!post) return;
  editingPostId = post.id;
  $("#post-title-input").value = post.title;
  $("#post-excerpt-input").value = post.excerpt || "";
  $("#markdown-input").value = post.body || "";
  editorMedia = { ...(post.media || {}) };
  $("#editor-status").textContent = `正在编辑：${post.title}`;
  $("[data-manager-tab='editor']").click();
  updatePreview();
  $("#post-title-input").focus();
}

async function deletePost(id) {
  const post = getPost(id);
  if (!post || !window.confirm(`确定删除文章“${post.title}”吗？`)) return;
  try { await apiFetch(`/api/posts/${encodeURIComponent(id)}`, { method: "DELETE", body: JSON.stringify({ version: post.version }) }); posts = posts.filter((item) => item.id !== id); adminPosts = adminPosts.filter((item) => item.id !== id); postDetails.delete(id); } catch (error) { alert(error.message); return; }
  if (editingPostId === id) $("#clear-editor").click();
  renderPosts();
  renderArchive();
  renderCalendar();
  renderManagerPosts();
}

async function openManager() {
  if (!authState.authenticated) return openLogin();
  $("#manager-modal").hidden = false;
  await loadAdminPosts();
  renderManagerPosts();
  if (!$("#manager-modal").hidden) {
    $($("#manager-todo").classList.contains("active") ? "#todo-input" : "#post-title-input").focus();
  }
}
function closeModals() {
  ArticleMusic.stopPreview();
  $("#article-song-dialog").close();
  $("#manager-modal").hidden = true;
  $("#login-modal").hidden = true;
  $("#login-password").value = "";
  if (location.hash === "#admin") history.replaceState(history.state, "", "#home");
}

function syncManagerRoute() {
  if (location.hash === "#admin") {
    if ($("#manager-modal").hidden && $("#login-modal").hidden) openManager();
  } else if (!$("#manager-modal").hidden || !$("#login-modal").hidden) {
    closeModals();
  }
}

function renderRoute() {
  const route = window.location.hash.slice(1);
  if (route === "games") loadSteamGames();
  const [postRoute, query = ""] = route.split("?");
  let postId = "";
  if (postRoute.startsWith("post/")) {
    try { postId = decodeURIComponent(postRoute.slice(5)); } catch { /* Ignore malformed routes. */ }
  }
  const showingArticle = Boolean(postId);
  if (!$("#archive-view").hidden && showingArticle) archiveScroll = window.scrollY;
  if (!showingArticle && route !== "articles") archiveScroll = 0;
  const nextReader = showingArticle ? postId : "";
  if (nextReader !== readerRoute) {
    ArticleMusic.leave();
    articleOutline.clear();
    readerRoute = nextReader;
    renderedReaderPost = undefined;
    $("#article-content").replaceChildren();
  }
  const showingArchive = route === "articles";
  document.body.classList.toggle("reading-view", showingArticle || showingArchive);
  $("#home").hidden = showingArticle || showingArchive;
  $("#archive-view").hidden = !showingArchive;
  $("#article-view").hidden = !showingArticle;
  if (showingArchive) renderArchive();
  const headingTarget = showingArticle ? new URLSearchParams(query).get("heading") : "";
  if (showingArticle) openReader(postId, headingTarget);
  if (showingArchive || (showingArticle && !headingTarget)) {
    window.scrollTo({ top: showingArchive ? archiveScroll : 0, behavior: "instant" });
  }
}

function updatePreview() { renderMarkdown($("#markdown-preview"), $("#markdown-input").value, editorMedia); }

async function savePost() {
  const title = $("#post-title-input").value.trim() || "未命名文章";
  const body = $("#markdown-input").value.trim() || "暂时还没有正文。";
  const excerpt = $("#post-excerpt-input").value.trim() || body.replace(/[#>*`$\\]/g, "").replace(/\s+/g, " ").slice(0, 68);
  const isEditing = Boolean(editingPostId);
  const previousPost = isEditing ? adminPosts.find(item => item.id === editingPostId) || getPost(editingPostId) : null;
  const payload = { title, publishedOn: previousPost?.publishedOn || new Date().toISOString().slice(0, 10), excerpt, body, media: editorMedia, status: previousPost?.status || "published", featured: previousPost?.featured || false, sortOrder: previousPost?.sortOrder || 0, ...(previousPost ? { version: previousPost.version } : {}) };
  let savedPost;
  try { savedPost = (await apiFetch(isEditing ? `/api/posts/${encodeURIComponent(previousPost.id)}` : "/api/posts", { method: isEditing ? "PUT" : "POST", body: JSON.stringify(payload) })).post; } catch (error) { $("#editor-status").textContent = error.message; return; }
  postDetails.set(savedPost.id, savedPost);
  if (isEditing) { posts = posts.map((post) => post.id === savedPost.id ? { ...post, ...savedPost } : post); adminPosts = adminPosts.map((post) => post.id === savedPost.id ? savedPost : post); } else { posts = [savedPost, ...posts]; adminPosts = [savedPost, ...adminPosts]; }
  renderPosts();
  renderArchive();
  renderCalendar();
  renderManagerPosts();
  $("#editor-status").textContent = `已保存到数据库 · ${readingTimeLabel(savedPost)}`;
  $("#post-title-input").value = "";
  $("#post-excerpt-input").value = "";
  $("#markdown-input").value = "";
  editorMedia = {};
  editingPostId = null;
  updatePreview();
}

function downloadPostBackup() {
  const title = $("#post-title-input").value.trim() || "未命名文章";
  const body = $("#markdown-input").value.trim();
  const file = new Blob([`# ${title}\n\n${body}\n`], { type: "text/markdown;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `${title.replace(/[\\/:*?\"<>|]/g, "-").slice(0, 80) || "article"}.md`;
  link.click();
  URL.revokeObjectURL(link.href);
  $("#editor-status").textContent = "已下载 Markdown 备份";
}

function buildLegacySnapshot() {
  const hasLegacyPosts = localStorage.getItem("keyi-posts") !== null || localStorage.getItem("keyi-post-overrides") !== null || localStorage.getItem("keyi-deleted-posts") !== null;
  const hasLegacyTodos = localStorage.getItem("keyi-todos") !== null;
  if (!hasLegacyPosts && !hasLegacyTodos) throw new Error("当前浏览器没有发现旧版内容缓存");
  const legacyOverrides = getStored("keyi-post-overrides", {});
  const legacyDeleted = new Set(getStored("keyi-deleted-posts", []));
  const storedPosts = getStored("keyi-posts", defaultPosts);
  const builtInIds = new Set(defaultPosts.map((post) => post.id));
  const legacyPosts = [featuredPost, ...storedPosts.filter((post) => !builtInIds.has(post.id)), ...defaultPosts].map((post, index) => ({ ...post, ...legacyOverrides[post.id], id: String(post.id), publishedOn: String(post.publishedOn || post.date || "").replaceAll(".", "-"), featured: post.id === featuredPost.id, sortOrder: index })).filter((post) => !legacyDeleted.has(post.id));
  const legacyTodos = getStored("keyi-todos", defaultTodos).map((todo, index) => ({ id: String(todo.id), text: todo.text, dueDate: todo.dueDate || dateWithOffset(todo.due === "TODAY" ? 0 : todo.due === "THIS WEEK" ? 4 + index : 12 + index), done: Boolean(todo.done), sortOrder: index }));
  return { schemaVersion: 1, exportedAt: new Date().toISOString(), posts: legacyPosts, todos: legacyTodos };
}

async function importLegacyContent() {
  if (!window.confirm("将把旧版浏览器缓存（若存在）或项目内置内容导入空数据库。数据库已有内容时不会覆盖，是否继续？")) return;
  try { const snapshot = buildLegacySnapshot(); const result = await apiFetch("/api/admin/content-import", { method: "POST", body: JSON.stringify({ snapshot }) }); if (!result.imported && result.alreadyImported) { $("#editor-status").textContent = "这份内容已经导入过"; return; } $("#editor-status").textContent = `已恢复 ${result.posts} 篇文章和 ${result.todos} 条 To-do；日程已重新关联`; await loadContent(); await loadAdminPosts(); } catch (error) { $("#editor-status").textContent = error.message; }
}

function initTheme() {
  const toggle = $("#theme-toggle");
  const entry = $("#moon-entry");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  function applyTheme(dark) {
    document.body.classList.toggle("dark", dark);
    $("#theme-label").textContent = dark ? "回到彩叶家" : "进入月读";
    toggle.setAttribute("aria-label", dark ? "回到彩叶家（白天模式）" : "进入月读（夜间模式）");
  }
  function selectTheme(dark) {
    applyTheme(dark);
    setStored("keyi-theme", dark ? "dark" : "light");
  }

  applyTheme(getStored("keyi-theme", "light") === "dark");
  toggle.addEventListener("click", () => {
    if (!entry.hidden) return;
    const dark = !document.body.classList.contains("dark");
    if (reducedMotion.matches || document.body.classList.contains("reading-view") || matchMedia("(max-width: 760px)").matches) {
      selectTheme(dark);
      return;
    }
    entry.hidden = false;
    toggle.setAttribute("aria-busy", "true");
    setTimeout(() => selectTheme(dark), 520);
    setTimeout(() => {
      entry.hidden = true;
      toggle.removeAttribute("aria-busy");
    }, 940);
  });
}

function initFixedWindowDrops() {
  const canvas = $("#window-drop-overlay");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  if (!context) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const drops = [];
  let width = 1;
  let height = 1;
  let frame = 0;
  const random = (min, max) => min + Math.random() * (max - min);
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drops.length = 0;
    const count = reducedMotion ? 42 : 86;
    for (let i = 0; i < count; i++) drops.push({ x: random(0, width), y: random(-height, height), size: random(7, 22), speed: random(65, 190), trail: random(16, 42), alpha: random(.18, .48) });
  };
  const draw = (time) => {
    const dt = Math.min(.034, (time - (draw.last || time)) / 1000);
    draw.last = time;
    context.clearRect(0, 0, width, height);
    for (const drop of drops) {
      drop.y += drop.speed * dt;
      if (drop.y - drop.size > height) { drop.y = -drop.size - random(8, 80); drop.x = random(0, width); }
      const radius = drop.size * .42;
      const trail = drop.trail + drop.size * .6;
      const gradient = context.createLinearGradient(drop.x, drop.y - trail, drop.x, drop.y + radius);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(.72, `rgba(226,240,245,${drop.alpha * .32})`);
      gradient.addColorStop(1, `rgba(255,255,255,${drop.alpha})`);
      context.fillStyle = gradient;
      context.beginPath();
      context.ellipse(drop.x, drop.y - trail * .38, radius * .28, trail * .5, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = `rgba(245,252,255,${drop.alpha})`;
      context.beginPath();
      context.ellipse(drop.x, drop.y, radius * .72, radius, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = `rgba(255,255,255,${drop.alpha * .9})`;
      context.beginPath();
      context.ellipse(drop.x - radius * .24, drop.y - radius * .28, radius * .18, radius * .35, -.25, 0, Math.PI * 2);
      context.fill();
    }
    frame = requestAnimationFrame(draw);
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });
  frame = requestAnimationFrame(draw);
}

async function initOfficialWindowRain(scene, canvas, reducedMotion) {
  const resize = () => {
    const rect = scene.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);
    const width = Math.max(1, Math.round(rect.width * pixelRatio));
    const height = Math.max(1, Math.round(rect.height * pixelRatio));
    canvas.width = width;
    canvas.height = height;
    return { width, height };
  };
  const size = resize();
  const raindropFx = new window.RaindropFX({
    canvas,
    background: "assets/copy3.png",
    width: size.width,
    height: size.height,
    spawnInterval: reducedMotion ? [0.18, 0.3] : [0.08, 0.16],
    spawnSize: [42, 110],
    spawnLimit: reducedMotion ? 360 : 850,
    slipRate: reducedMotion ? 0.08 : 0.22,
    motionInterval: [0.12, 0.4],
    xShifting: [0, 0.08],
    colliderSize: 1,
    trailDropDensity: 0.2,
    trailDropSize: [0.3, 0.5],
    trailDistance: [20, 34],
    trailSpread: 0.58,
    initialSpread: 0.52,
    shrinkRate: 0.01,
    velocitySpread: 0.3,
    evaporate: 10,
    gravity: reducedMotion ? 800 : 1800,
    backgroundBlurSteps: 3,
    backgroundWrapMode: "clamp",
    mist: true,
    mistColor: [0.78, 0.84, 0.86, 0.13],
    mistTime: 30,
    mistBlurStep: 3,
    dropletsPerSeconds: reducedMotion ? 130 : 320,
    dropletSize: [10, 28],
    smoothRaindrop: [0.96, 0.99],
    refractBase: 0.4,
    refractScale: 0.58,
    raindropCompose: "smoother",
    raindropLightPos: [-1, 1, 2, 0],
    raindropDiffuseLight: [0.16, 0.18, 0.2],
    raindropShadowOffset: 0.55,
    raindropEraserSize: [0.93, 1],
    raindropSpecularLight: [0, 0, 0],
    raindropSpecularShininess: 256,
    raindropLightBump: 0.8
  });
  await raindropFx.start();
  scene.classList.add("official-rain");
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const nextSize = resize();
      raindropFx.resize(nextSize.width, nextSize.height);
      raindropFx.simulator.resize();
    }, 180);
  }, { passive: true });
}

async function initWindowRain() {
  const scene = $("#window-scene");
  const canvas = $("#window-rain-canvas");
  const dropCanvas = $("#window-drop-canvas");
  if (!scene || !canvas || !dropCanvas) return;

  const supportsWebGL2 = Boolean(document.createElement("canvas").getContext("webgl2"));
  if (!supportsWebGL2 || typeof window.RaindropFX !== "function") {
    initFixedWindowDrops();
    initFallbackWindowRain();
    return;
  }

  try {
    await initOfficialWindowRain(scene, canvas, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return;
  } catch (error) {
    console.warn("RaindropFX unavailable; using the canvas fallback.", error);
    scene.classList.remove("official-rain");
    initFixedWindowDrops();
    initFallbackWindowRain();
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const backgroundCanvas = document.createElement("canvas");
  const backgroundContext = backgroundCanvas.getContext("2d");
  const transparentCanvas = document.createElement("canvas");
  transparentCanvas.width = 2;
  transparentCanvas.height = 2;
  transparentCanvas.getContext("2d").clearRect(0, 0, 2, 2);
  const backgroundImage = new Image();
  let rainFx = null;
  let dropFx = null;
  let resizeTimer = 0;

  const drawCover = (targetX, targetWidth, targetHeight) => {
    const scale = Math.max(targetWidth / backgroundImage.naturalWidth, targetHeight / backgroundImage.naturalHeight);
    const sourceWidth = targetWidth / scale;
    const sourceHeight = targetHeight / scale;
    const sourceX = (backgroundImage.naturalWidth - sourceWidth) / 2;
    const sourceY = (backgroundImage.naturalHeight - sourceHeight) / 2;
    backgroundContext.drawImage(backgroundImage, sourceX, sourceY, sourceWidth, sourceHeight, targetX, 0, targetWidth, targetHeight);
  };

  const renderBackgroundTiles = () => {
    const rect = scene.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1);
    const tileWidth = Math.max(1, Math.round(rect.width * pixelRatio));
    const height = Math.max(1, Math.round(rect.height * pixelRatio));
    backgroundCanvas.width = tileWidth * 2;
    backgroundCanvas.height = height;
    backgroundContext.clearRect(0, 0, backgroundCanvas.width, height);
    drawCover(0, tileWidth, height);
    drawCover(tileWidth, tileWidth, height);
    return { width: tileWidth * 2, height, pixelRatio };
  };

  const loadBackground = new Promise((resolve, reject) => {
    backgroundImage.onload = resolve;
    backgroundImage.onerror = reject;
    backgroundImage.src = "assets/copy3.png";
  });

  try {
    await loadBackground;
    const size = renderBackgroundTiles();
    canvas.width = size.width;
    canvas.height = size.height;
    const dropWidth = Math.max(1, Math.round(scene.clientWidth * size.pixelRatio));
    const dropHeight = Math.max(1, Math.round(scene.clientHeight * size.pixelRatio));
    dropCanvas.width = dropWidth;
    dropCanvas.height = dropHeight;

    rainFx = new window.RaindropFX({
      canvas,
      background: backgroundCanvas,
      width: size.width,
      height: size.height,
      spawnInterval: reducedMotion ? [0.22, 0.34] : [0.1, 0.16],
      spawnSize: [1, 2],
      spawnLimit: 1,
      slipRate: reducedMotion ? 0.08 : 0.34,
      motionInterval: [0.12, 0.4],
      xShifting: [0, 0.07],
      colliderSize: 1,
      trailDropDensity: 0.2,
      trailDropSize: [0.3, 0.5],
      trailDistance: [20, 34],
      trailSpread: 0.58,
      initialSpread: 0.52,
      shrinkRate: 0.01,
      velocitySpread: 0.3,
      evaporate: 12,
      gravity: (reducedMotion ? 700 : 2200) * size.pixelRatio,
      backgroundBlurSteps: 2,
      backgroundWrapMode: "clamp",
      mist: false,
      mistColor: [0.78, 0.84, 0.86, 0],
      mistTime: 0,
      mistBlurStep: 2,
      dropletsPerSeconds: 1,
      dropletSize: [1, 2],
      smoothRaindrop: [0.96, 0.99],
      refractBase: 0.42,
      refractScale: 0.62,
      raindropCompose: "smoother",
      raindropLightPos: [-1, 1, 2, 0],
      raindropDiffuseLight: [0.13, 0.15, 0.17],
      raindropShadowOffset: 0.48,
      raindropEraserSize: [0.93, 1],
      raindropSpecularLight: [0, 0, 0],
      raindropSpecularShininess: 256,
      raindropLightBump: 0.72
    });
    dropFx = new window.RaindropFX({
      canvas: dropCanvas,
      background: transparentCanvas,
      width: dropWidth,
      height: dropHeight,
      spawnInterval: reducedMotion ? [0.22, 0.34] : [0.1, 0.16],
      spawnSize: [48 * size.pixelRatio, 96 * size.pixelRatio],
      spawnLimit: reducedMotion ? 320 : 900,
      slipRate: reducedMotion ? 0.08 : 0.34,
      motionInterval: [0.12, 0.4],
      xShifting: [0, 0.07],
      colliderSize: 1,
      trailDropDensity: 0.2,
      trailDropSize: [0.3, 0.5],
      trailDistance: [20, 34],
      trailSpread: 0.58,
      initialSpread: 0.52,
      shrinkRate: 0.01,
      velocitySpread: 0.3,
      evaporate: 12,
      gravity: (reducedMotion ? 700 : 2200) * size.pixelRatio,
      backgroundBlurSteps: 1,
      backgroundWrapMode: "clamp",
      mist: false,
      dropletsPerSeconds: reducedMotion ? 100 : 280,
      dropletSize: [9 * size.pixelRatio, 25 * size.pixelRatio],
      smoothRaindrop: [0.96, 0.99],
      refractBase: 0.42,
      refractScale: 0.62,
      raindropCompose: "smoother",
      raindropLightPos: [-1, 1, 2, 0],
      raindropDiffuseLight: [0.13, 0.15, 0.17],
      raindropShadowOffset: 0.48,
      raindropEraserSize: [0.93, 1],
      raindropSpecularLight: [0, 0, 0],
      raindropSpecularShininess: 256,
      raindropLightBump: 0.72
    });

    await Promise.all([rainFx.start(), dropFx.start()]);
    scene.classList.add("webgl-rain");

    const resize = async () => {
      const nextSize = renderBackgroundTiles();
      rainFx.resize(nextSize.width, nextSize.height);
      rainFx.simulator.resize();
      const nextDropWidth = Math.max(1, Math.round(scene.clientWidth * nextSize.pixelRatio));
      const nextDropHeight = Math.max(1, Math.round(scene.clientHeight * nextSize.pixelRatio));
      dropCanvas.width = nextDropWidth;
      dropCanvas.height = nextDropHeight;
      dropFx.resize(nextDropWidth, nextDropHeight);
      dropFx.simulator.resize();
      await Promise.all([rainFx.setBackground(backgroundCanvas), dropFx.setBackground(transparentCanvas)]);
    };
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => { resize().catch(() => {}); }, 180);
    }, { passive: true });
  } catch (error) {
    console.warn("RaindropFX unavailable; using the canvas fallback.", error);
    rainFx?.destroy();
    dropFx?.destroy();
    scene.classList.remove("webgl-rain");
    const fallbackCanvas = canvas.cloneNode(false);
    canvas.replaceWith(fallbackCanvas);
    dropCanvas.replaceWith(dropCanvas.cloneNode(false));
    initFallbackWindowRain();
  }
}

function initFallbackWindowRain() {
  const canvas = $("#window-rain-canvas");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  if (!context) return;
  const drops = [];
  const mistPatches = [
    [0.12, 0.24, 0.28],
    [0.72, 0.2, 0.24],
    [0.46, 0.76, 0.34],
    [0.9, 0.7, 0.22]
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motionScale = reducedMotion ? 0.35 : 1;
  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let lastTime = performance.now();

  const random = (min, max) => min + Math.random() * (max - min);
  const createDrop = (initial = false, large = Math.random() > 0.88) => {
    const radius = large ? random(5, 14) : random(0.8, 2.5);
    return {
      x: random(0, width),
      y: initial ? random(0, height) : random(-height * 0.2, -radius),
      radius,
      large,
      stretch: large ? random(1.1, 1.7) : random(1, 1.35),
      vx: random(-1.5, 1.5),
      vy: (large ? random(34, 78) : random(4, 14)) * motionScale,
      slipRate: random(0.08, 0.36),
      phase: random(0, Math.PI * 2),
      trail: [],
      trailTimer: 0
    };
  };
  const seedDrops = () => {
    drops.length = 0;
    for (let index = 0; index < 132; index += 1) drops.push(createDrop(true));
  };
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    if (!drops.length) seedDrops();
  };
  const respawn = (drop) => {
    const next = createDrop(false, drop.large);
    Object.assign(drop, next);
  };
  const update = (delta, time) => {
    drops.forEach((drop) => {
      if (drop.large) {
        drop.vy += 7 * delta * motionScale;
        drop.vx += Math.sin(time * 0.001 + drop.phase) * drop.slipRate * delta * 5;
        drop.trailTimer += delta;
        if (drop.trailTimer > 0.08) {
          drop.trailTimer = 0;
          drop.trail.unshift({ x: drop.x, y: drop.y, size: drop.radius * random(.1, .2) });
          if (drop.trail.length > 7) drop.trail.pop();
        }
      }
      drop.x += drop.vx * delta;
      drop.y += drop.vy * delta;
      if (drop.y - drop.radius > height || drop.x < -40 || drop.x > width + 40) respawn(drop);
    });
  };
  const drawMist = () => {
    context.save();
    context.globalCompositeOperation = "screen";
    mistPatches.forEach(([x, y, size]) => {
      const radius = Math.max(width, height) * size;
      const gradient = context.createRadialGradient(width * x, height * y, 0, width * x, height * y, radius);
      gradient.addColorStop(0, "rgba(255,255,255,.12)");
      gradient.addColorStop(0.48, "rgba(229,240,243,.045)");
      gradient.addColorStop(1, "rgba(229,240,243,0)");
      context.fillStyle = gradient;
      context.fillRect(width * x - radius, height * y - radius, radius * 2, radius * 2);
    });
    context.restore();
  };
  const drawDropShape = (x, y, radius, stretch, large) => {
    const halfWidth = radius * (large ? .42 : .56);
    const halfHeight = radius * stretch;
    const top = y - halfHeight;
    const bottom = y + halfHeight;
    context.beginPath();
    context.moveTo(x, top);
    context.bezierCurveTo(x + halfWidth * .76, top + halfHeight * .22, x + halfWidth, y - halfHeight * .08, x + halfWidth, y + halfHeight * .32);
    context.bezierCurveTo(x + halfWidth, bottom - halfHeight * .12, x + halfWidth * .46, bottom, x, bottom);
    context.bezierCurveTo(x - halfWidth * .46, bottom, x - halfWidth, bottom - halfHeight * .12, x - halfWidth, y + halfHeight * .32);
    context.bezierCurveTo(x - halfWidth, y - halfHeight * .08, x - halfWidth * .76, top + halfHeight * .22, x, top);
    context.closePath();
  };
  const drawTinyTrail = (drop) => {
    if (!drop.large || drop.trail.length < 2) return;
    context.save();
    context.globalCompositeOperation = "screen";
    drop.trail.forEach((point, index) => {
      const fade = 1 - index / drop.trail.length;
      const size = point.size * fade;
      if (size < .35) return;
      const gradient = context.createRadialGradient(point.x - size * .35, point.y - size * .45, .1, point.x, point.y, size * 1.8);
      gradient.addColorStop(0, `rgba(255,255,255,${.42 * fade})`);
      gradient.addColorStop(.45, `rgba(175,205,212,${.18 * fade})`);
      gradient.addColorStop(1, "rgba(116,151,161,0)");
      context.fillStyle = gradient;
      context.beginPath();
      context.ellipse(point.x, point.y, size * .7, size, 0, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();
  };
  const drawDrop = (drop) => {
    const radius = drop.radius;
    drawTinyTrail(drop);
    if (drop.large) {
      context.save();
      context.beginPath();
      context.moveTo(drop.x, drop.y - radius * drop.stretch * 1.25);
      context.lineTo(drop.x, drop.y - radius * drop.stretch * .84);
      context.strokeStyle = "rgba(55,91,102,.16)";
      context.lineWidth = Math.max(.45, radius * .06);
      context.lineCap = "round";
      context.stroke();
      context.restore();
    }
    const gradient = context.createLinearGradient(drop.x - radius, drop.y - radius * drop.stretch, drop.x + radius, drop.y + radius * drop.stretch);
    gradient.addColorStop(0, drop.large ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.26)");
    gradient.addColorStop(.26, drop.large ? "rgba(206,231,236,.12)" : "rgba(217,235,238,.13)");
    gradient.addColorStop(.7, drop.large ? "rgba(88,128,140,.15)" : "rgba(102,141,151,.11)");
    gradient.addColorStop(1, "rgba(43,76,87,.03)");
    context.save();
    context.fillStyle = gradient;
    context.shadowColor = "rgba(31,65,77,.22)";
    context.shadowBlur = drop.large ? 3 : 1.5;
    drawDropShape(drop.x, drop.y, radius, drop.stretch, drop.large);
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = drop.large ? "rgba(42,78,89,.28)" : "rgba(73,111,121,.18)";
    context.lineWidth = drop.large ? .8 : .5;
    drawDropShape(drop.x, drop.y, radius, drop.stretch, drop.large);
    context.stroke();
    context.globalCompositeOperation = "screen";
    context.fillStyle = drop.large ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.36)";
    context.beginPath();
    context.ellipse(drop.x - radius * .22, drop.y - radius * drop.stretch * .44, Math.max(.35, radius * .11), Math.max(.7, radius * drop.stretch * .24), -.35, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };
  const draw = () => {
    context.clearRect(0, 0, width, height);
    drawMist();
    drops.forEach(drawDrop);
  };
  const frame = (time) => {
    const delta = Math.min(0.04, Math.max(0, (time - lastTime) / 1000));
    lastTime = time;
    if (!document.hidden) {
      update(delta, time);
      draw();
    }
    requestAnimationFrame(frame);
  };
  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);
}

$("#close-manager").addEventListener("click", closeModals);
$("#close-login").addEventListener("click", closeModals);
$$('.modal-backdrop').forEach((modal) => modal.addEventListener("click", (event) => { if (event.target === event.currentTarget) closeModals(); }));
$("#logout-button").addEventListener("click", async () => { try { await apiFetch("/api/auth/logout", { method: "POST" }); } finally { setAuthState({ authenticated: false, csrfToken: "", admin: null }); closeModals(); } });
$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = $("#login-status");
  status.textContent = "登录中…";
  try {
    const data = await apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify({
      username: $("#login-username").value, password: $("#login-password").value
    }) });
    setAuthState(data);
    $("#manager-identity").textContent = `已登录：${authState.admin.username}`;
    $("#login-password").value = "";
    $("#login-modal").hidden = true;
    syncManagerRoute();
  } catch (error) { status.textContent = error.message; }
});
$("#markdown-input").addEventListener("input", updatePreview);
$("#save-post").addEventListener("click", savePost);
$("#download-post").addEventListener("click", downloadPostBackup);
$("#import-legacy-content").addEventListener("click", importLegacyContent);
$("#clear-editor").addEventListener("click", () => { $("#post-title-input").value = ""; $("#post-excerpt-input").value = ""; $("#markdown-input").value = ""; editorMedia = {}; editingPostId = null; $("#editor-status").textContent = "本地预览模式"; updatePreview(); });
$("#markdown-upload").addEventListener("change", async (event) => {
  const files = [...event.target.files];
  const markdownFile = files.find((file) => /\.markdown?$|\.md$/i.test(file.name));
  if (!markdownFile) return;
  const imageFiles = files.filter((file) => file.type.startsWith("image/"));
  const imageEntries = await Promise.all(imageFiles.map(async (file) => [file.name, await readFileAsDataUrl(file)]));
  editorMedia = Object.fromEntries(imageEntries);
  $("#markdown-input").value = resolveMarkdownMedia(await markdownFile.text(), editorMedia);
  $("#post-title-input").value = markdownFile.name.replace(/\.markdown?$|\.md$/i, "");
  updatePreview();
  $("#editor-status").textContent = imageFiles.length ? `已导入 Markdown 和 ${imageFiles.length} 张图片` : "已导入 Markdown；未选择配套图片";
  event.target.value = "";
});
$("#image-upload").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const key = file.name;
  editorMedia[key] = await readFileAsDataUrl(file);
  const input = $("#markdown-input");
  const insertion = `![${file.name}](media:${encodeURIComponent(key)})`;
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  input.value = `${input.value.slice(0, start)}${insertion}${input.value.slice(end)}`;
  input.focus();
  input.setSelectionRange(start + insertion.length, start + insertion.length);
  updatePreview();
  event.target.value = "";
});
document.addEventListener("keyi-auth-change", () => {
  if (!authState.authenticated) setTodoDraft();
  renderTodos();
});
$("#todo-list").addEventListener("change", (event) => {
  const input = event.target.closest("[data-todo-id]");
  if (input) completeTodo(input.dataset.todoId, input.checked);
});
$("#todo-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#save-todo");
  const draft = editingTodo;
  const text = $("#todo-input").value.trim();
  if (!authState.authenticated || button.disabled || !text || pendingTodoChanges.has(draft?.id)) return;

  const dueDate = $("#todo-date").value || toLocalISO(new Date());
  button.disabled = true;
  if (draft) pendingTodoChanges.add(draft.id);
  renderTodos();
  try {
    if (draft) {
      const { todo } = await apiFetch(`/api/todos/${encodeURIComponent(draft.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ text, dueDate, version: draft.version })
      });
      todos = todos.map((item) => String(item.id) === draft.id ? todo : item);
    } else {
      const { todo } = await apiFetch("/api/todos", {
        method: "POST",
        body: JSON.stringify({ text, dueDate, done: false, sortOrder: todos.length })
      });
      todos.push(todo);
    }
    if (editingTodo === draft) setTodoDraft();
  } catch (error) {
    alert(error.message);
  } finally {
    button.disabled = false;
    if (draft) pendingTodoChanges.delete(draft.id);
    renderTodos();
  }
});
$("#cancel-todo-edit").addEventListener("click", () => setTodoDraft());
$("#manager-todo-list").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-edit-todo], [data-delete-todo]");
  if (!button || !authState.authenticated) return;
  const id = button.dataset.editTodo || button.dataset.deleteTodo;
  const item = todos.find((todo) => String(todo.id) === id);
  if (!item || pendingTodoChanges.has(id)) return;
  if (button.hasAttribute("data-edit-todo")) {
    setTodoDraft(item);
    $("#todo-input").focus();
    return;
  }
  if (!window.confirm(`确定删除清单“${item.text}”吗？`)) return;
  pendingTodoChanges.add(id);
  try {
    await apiFetch(`/api/todos/${encodeURIComponent(id)}`, {
      method: "DELETE",
      body: JSON.stringify({ version: item.version })
    });
    todos = todos.filter((todo) => String(todo.id) !== id);
    if (editingTodo?.id === id) setTodoDraft();
  } catch (error) {
    alert(error.message);
  } finally {
    pendingTodoChanges.delete(id);
    renderTodos();
  }
});
$("#add-todo").addEventListener("click", () => {
  if (!authState.authenticated) return;
  setTodoDraft();
  $("#scene-panel").close();
  window.location.hash = "admin";
  $("[data-manager-tab='todo']").click();
});
$("#calendar-prev").addEventListener("click", () => moveCalendar(-1));
$("#calendar-next").addEventListener("click", () => moveCalendar(1));
$("#calendar-today").addEventListener("click", resetCalendarToCurrentMonth);
$("#calendar-grid").addEventListener("click", (event) => {
  const todoButton = event.target.closest("[data-calendar-todo-id]");
  if (todoButton) {
    const id = todoButton.dataset.calendarTodoId;
    const item = todos.find((todo) => String(todo.id) === id);
    if (item) completeTodo(id, !item.done);
    return;
  }
  const button = event.target.closest("[data-calendar-memory]");
  if (!button) return;
  calendarMemoryDate = calendarMemoryDate === button.dataset.calendarMemory ? "" : button.dataset.calendarMemory;
  $$("[data-calendar-memory]").forEach((item) => item.setAttribute("aria-expanded", item.dataset.calendarMemory === calendarMemoryDate));
  renderCalendarPostcard();
});
const roomForm = $("#room-track-form");
const roomStatus = $("#room-track-status");
const roomList = $("#room-track-list");
const newestButton = $("#tracks-newest");

function renderRoomAdmin(tracks) {
  roomList.replaceChildren();
  if (!tracks.length) roomList.textContent = "歌单还没有歌曲。";
  tracks.forEach(({ id, title, artist, source }, index) => {
    const row = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = (index + 1) + ". " + [title, artist].filter(Boolean).join(" · ");
    row.append(label);
    for (const [direction, text, disabled] of [["up", "上移", index === 0], ["down", "下移", index === tracks.length - 1], ["delete", "删除", false]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.disabled = disabled;
      button.setAttribute("aria-label", text + "《" + title + "》");
      button.onclick = () => {
        if (direction !== "delete") syncRoomAdmin("PATCH", { id, source, direction });
        else if (confirm("从首页歌单删除《" + title + "》？文章配乐不受影响。")) syncRoomAdmin("DELETE", { source }, "/" + id);
      };
      row.append(button);
    }
    roomList.append(row);
  });
}

async function syncRoomAdmin(method = "GET", data, suffix = "") {
  if (newestButton.disabled) return;
  const submit = roomForm.querySelector("button");
  submit.disabled = newestButton.disabled = roomList.inert = true;
  roomStatus.textContent = "正在更新歌单…";
  try {
    const { tracks } = await apiFetch(method === "GET" ? "/api/music-room" : "/api/admin/music-room" + suffix, { method, body: JSON.stringify(data) });
    renderRoomAdmin(tracks);
    ArticleMusic.setRoomTracks(tracks);
    if (method === "POST") roomForm.reset();
    roomStatus.textContent = method === "GET" ? "" : "歌单已更新。";
  } catch (error) {
    roomStatus.textContent = error.message;
  } finally {
    submit.disabled = newestButton.disabled = roomList.inert = false;
  }
}

newestButton.onclick = () => {
  if (confirm("按添加时间从新到旧排列，覆盖手动排序？")) syncRoomAdmin("PATCH", { direction: "newest" });
};
roomForm.addEventListener("submit", event => {
  event.preventDefault();
  try {
    syncRoomAdmin("POST", ArticleMusic.roomTrackInput(new FormData(roomForm)));
  } catch (error) {
    roomStatus.textContent = error.message;
  }
});

const qqMusicPanel = $("#manager-music");
const qqMusicStatus = $("#qq-music-connection");
const qqMusicQr = $("#qq-music-qr");
const qqMusicScan = $("#qq-music-scan");
let qqMusicPoll;
let qqMusicChecking = false;

async function checkQQMusic(startScan = false) {
  clearTimeout(qqMusicPoll);
  if (!authState.authenticated || $("#manager-modal").hidden || !qqMusicPanel.classList.contains("active") || qqMusicChecking) return;
  qqMusicChecking = true;
  qqMusicScan.disabled = true;
  if (startScan) qqMusicStatus.textContent = "正在生成二维码…";
  try {
    const { state, image } = startScan
      ? await apiFetch("/api/admin/qq-music/scan", { method: "POST" })
      : await apiFetch("/api/admin/qq-music");
    if (!authState.authenticated || $("#manager-modal").hidden) return;
    const labels = {
      idle: "未连接", checking: "正在检查连接…", connected: "已连接", expired: "已过期",
      waiting: "请用手机 QQ 音乐扫码", scanned: "请在手机上确认",
      offline: "本地取源服务未连接", error: "连接失败，请重新扫码"
    };
    qqMusicStatus.textContent = labels[state] || labels.error;
    qqMusicQr.hidden = !image;
    if (image) qqMusicQr.src = image;
    else qqMusicQr.removeAttribute("src");
    if (["waiting", "scanned", "checking"].includes(state)) qqMusicPoll = setTimeout(checkQQMusic, 1800);
  } catch {
    qqMusicStatus.textContent = "无法读取连接状态";
  } finally {
    qqMusicChecking = false;
    qqMusicScan.disabled = false;
  }
}

qqMusicScan.addEventListener("click", () => checkQQMusic(true));
document.addEventListener("keyi-auth-change", () => {
  if (authState.authenticated) return;
  clearTimeout(qqMusicPoll);
  qqMusicQr.hidden = true;
  qqMusicQr.removeAttribute("src");
});
$$(".manager-tab").forEach((tab) => tab.addEventListener("click", () => {
  $$(".manager-tab").forEach((item) => item.classList.toggle("active", item === tab));
  $$(".manager-view").forEach((view) => view.classList.toggle("active", view.id === `manager-${tab.dataset.managerTab}`));
  if (tab.dataset.managerTab === "tracks") syncRoomAdmin();
  if (tab.dataset.managerTab === "music") checkQQMusic();
}));
window.addEventListener("hashchange", renderRoute);

$("#todo-date").value = toLocalISO(new Date());
initTheme();
renderRoute();
loadContent();
if (location.protocol !== "file:") refreshAuth().finally(() => {
  window.addEventListener("hashchange", syncManagerRoute);
  syncManagerRoute();
});
updatePreview(); renderIcons();
const roomClock = $("#room-clock-time");
const roomClockButton = $("#clock-toggle");
const segmentLabels = "abcdefg";
const digitSegments = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
const clockDigits = $$(".clock-digit").map((digit) => Array.from(segmentLabels, (label) => {
  const segment = document.createElement("i");
  segment.className = `segment-${label}`;
  digit.append(segment);
  return segment;
}));

function updateHomeTime() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const time = `${hours}:${minutes}`;
  if (roomClock.dateTime !== time) {
    roomClock.dateTime = time;
    roomClock.setAttribute("aria-label", `当前时间 ${time}`);
    roomClockButton.setAttribute("aria-label", `查看时钟，当前时间 ${time}`);
    const digits = hours + minutes;
    clockDigits.forEach((segments, index) => segments.forEach((segment, position) => {
      segment.classList.toggle("on", digitSegments[digits[index]].includes(segmentLabels[position]));
    }));
  }
  const today = toLocalISO(now);
  if (today !== observedDate) {
    const monthChanged = today.slice(0, 7) !== observedDate.slice(0, 7);
    observedDate = today;
    renderWeeklyStatus(now);
    if (monthChanged && calendarTracksCurrentMonth) resetCalendarToCurrentMonth();
    else renderCalendar();
  }
}
updateHomeTime();
setInterval(updateHomeTime, 1000);
