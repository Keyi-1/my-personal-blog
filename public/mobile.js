(() => {
  const phone = matchMedia("(max-width: 760px)");
  const body = document.body;
  const nav = $("#phone-nav");
  const panel = $("#scene-panel");
  const details = $("#article-outline-details");
  const expand = $("#article-player-expand");
  const dark = () => body.classList.contains("dark");
  const current = () => location.hash.slice(1) || "home";
  const homeRoute = route => ["home", "admin", ""].includes(route);
  const dateLabel = date => date.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" });
  let selectedDay = "";
  let frame = 0;

  function updateWeather() {
    if (!phone.matches) return;
    $("#phone-date").textContent = dateLabel(new Date());
    const value = $("#weather-value").textContent;
    $("#phone-weather").textContent = /^-?\d/.test(value) ? value + " " + $("#weather-note").textContent.split(" · ")[0] : "";
  }

  function latest() {
    if (!phone.matches) return;
    const items = getAllPosts().slice(0, 3);
    $("#phone-latest").innerHTML = items.map(p => {
      const [, month, day] = p.publishedOn.split("-");
      return `<a href="#post/${encodeURIComponent(p.id)}">
        <time datetime="${escapeAttribute(p.publishedOn)}">${escapeHtml(day)}<small>${Number(month)} 月</small></time>
        <span><b>${escapeHtml(p.title)}</b><small>${escapeHtml(p.excerpt)}</small></span>
      </a>`;
    }).join("") || escapeHtml(postsError || (postsLoaded ? "还没有发布文章。" : "正在读取…"));
    updateFeatured();
  }

  function updateFeatured() {
    if (!phone.matches) return;
    const featured = selectedFeature();
    const link = $("#phone-featured");
    link.hidden = !featured || Boolean($("#archive-search").value.trim());
    if (featured) {
      link.href = "#post/" + encodeURIComponent(featured.id);
      link.querySelector("b").textContent = featured.title;
    }
  }

  function renderAgenda() {
    if (!phone.matches) return;
    const cells = $$("#calendar-grid [data-calendar-date]");
    const inMonth = cells.filter(cell => !cell.classList.contains("outside"));
    if (!inMonth.length) return;
    if (!inMonth.some(cell => cell.dataset.calendarDate === selectedDay)) {
      selectedDay = (inMonth.find(cell => cell.classList.contains("today")) || inMonth[0]).dataset.calendarDate;
    }
    for (const cell of cells) {
      const date = cell.dataset.calendarDate;
      let button = cell.querySelector(".phone-day");
      if (!button) {
        button = document.createElement("button");
        button.type = "button";
        button.className = "phone phone-day";
        button.setAttribute("aria-label", date);
        cell.append(button);
      }
      button.setAttribute("aria-pressed", date === selectedDay);
    }
    $("#phone-calendar-date").textContent = dateLabel(new Date(selectedDay + "T12:00:00"));
    const links = getAllPosts().filter(p => p.publishedOn === selectedDay).map(p =>
      `<a href="#post/${encodeURIComponent(p.id)}"><b>${escapeHtml(p.title)}</b><small>文章 ↗</small></a>`);
    const events = calendarEvents.filter(e => e.date === selectedDay).map(e => `<p>${escapeHtml(e.text)}</p>`);
    const tasks = todos.filter(t => t.dueDate === selectedDay).map(t =>
      `<p><span>${escapeHtml(t.text)}</span><small>${t.done ? "已完成" : "待办"}</small></p>`);
    $("#phone-agenda").innerHTML = "<h3>这一天</h3>" + ([...events, ...links, ...tasks].join("") || "<p>这一天还没有记录。</p>");
  }

  $("#calendar-grid").addEventListener("click", e => {
    if (!phone.matches || !e.target.closest(".phone-day")) return;
    const cell = e.target.closest("[data-calendar-date]");
    selectedDay = cell.dataset.calendarDate;
    if (cell.classList.contains("outside")) moveCalendar(selectedDay < toLocalISO(calendarCursor) ? -1 : 1);
    else renderAgenda();
  });
  $("#calendar-today").addEventListener("click", () => { selectedDay = ""; renderAgenda(); });
  document.addEventListener("keyi-calendar-render", renderAgenda);
  document.addEventListener("keyi-posts-render", latest);
  $("#archive-search").addEventListener("input", updateFeatured);
  $("#archive-reset").addEventListener("click", updateFeatured);

  function progress() {
    if (!phone.matches || $("#article-view").hidden || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const distance = document.documentElement.scrollHeight - innerHeight;
      const percent = distance > 0 ? Math.round(100 * Math.min(1, Math.max(0, scrollY / distance))) : 100;
      $("#phone-progress").textContent = percent + "%";
      $(".article-side-panels").style.setProperty("--read", percent + "%");
    });
  }
  window.addEventListener("scroll", progress, { passive: true });
  window.addEventListener("resize", progress);
  new ResizeObserver(progress).observe($("#article-view"));
  const closeMusic = () => { if (expand.getAttribute("aria-expanded") === "true") expand.click(); };
  function closeSheets() {
    details.open = false;
    closeMusic();
  }
  details.addEventListener("toggle", () => { if (phone.matches && details.open) closeMusic(); });
  expand.addEventListener("click", () => { if (phone.matches) details.open = false; });
  document.addEventListener("click", e => {
    if (phone.matches && !e.target.closest(".article-side-panels") && !$("#article-view").hidden) closeSheets();
  });
  document.addEventListener("keydown", e => { if (phone.matches && e.key === "Escape") closeSheets(); });
  const fonts = [16, 18, 20, 15];
  function fontSize(size) {
    $("#article-view").style.setProperty("--phone-font", size + "px");
    $("#phone-font").setAttribute("aria-label", "切换正文字号，当前 " + size + " 像素");
  }
  let font = Number(getStored("keyi-mobile-font", 16));
  fontSize(fonts.includes(font) ? font : 16);
  $("#phone-font").onclick = () => {
    font = fonts[(fonts.indexOf(font) + 1) % fonts.length];
    setStored("keyi-mobile-font", font);
    fontSize(font);
  };
  $("#phone-top").onclick = () => window.scrollTo({ top: 0, behavior: "instant" });
  $("[data-phone-theme]").onclick = () => $("#theme-toggle").click();

  function syncTheme() {
    $("#phone-place").textContent = dark() ? "月读 · 水岸" : "彩叶家";
  }
  new MutationObserver(syncTheme).observe(body, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(updateWeather).observe($("#status"), { childList: true, subtree: true });
  document.addEventListener("visibilitychange", updateWeather);
  setInterval(updateWeather, 60000);
  function coins() { $("#phone-coins").textContent = $("#coin-pocket").textContent; }
  new MutationObserver(coins).observe($("#coin-pocket"), { childList: true, subtree: true });
  coins();
  $("#phone-play").onclick = ArticleMusic.toggleHomeMusic;
  $$("[data-phone-explore]").forEach(button => button.onclick = () => {
    if (current() === "moon" && !dark()) $("#theme-toggle").click();
    $("#explore").click();
  });
  $("#phone-coins-game").onclick = () => { if (!dark()) $("#theme-toggle").click(); };
  $$("[data-phone-game]").forEach(button => button.onclick = () => $("#moon-play").click());
  const tabs = $("#phone-tracks");
  $("#music-room-console .article-song-side").before(tabs);
  [...tabs.children].forEach((btn, i) => btn.onclick = () => {
    for (const tab of tabs.children) tab.setAttribute("aria-pressed", tab === btn);
    $("#music").toggleAttribute("data-lyrics", i === 1);
  });

  function sync() {
    const route = current();
    body.toggleAttribute("data-phone", phone.matches && route !== "play");
    if (!phone.matches) {
      body.removeAttribute("data-phone-play");
      if (panel.contains(nav)) $("#home").before(nav);
      return;
    }
    if (route !== "music" && !homeRoute(route) && $("#phone-play").getAttribute("aria-pressed") === "true") ArticleMusic.closeMusicRoom();
    body.toggleAttribute("data-phone-play", route === "play");
    if (route === "play") { window.scrollTo(0, 0); return; }
    if (route === "posts") { location.replace("#articles"); return; }
    const inPanel = panel.open;
    if (inPanel && !panel.contains(nav)) panel.append(nav);
    if (!inPanel && panel.contains(nav)) $("#home").before(nav);
    $("#phone-home").hidden = ["more", "moon"].includes(route);
    $("#phone-more").hidden = route !== "more";
    $("#phone-moon").hidden = route !== "moon";
    const tab = homeRoute(route) ? "home" : route === "todo" ? "calendar" : ["articles", "music", "calendar"].includes(route) ? route : "more";
    nav.querySelectorAll("a").forEach(a => {
      if (a.hash === "#" + tab) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (!inPanel && !body.classList.contains("reading-view")) window.scrollTo({ top: 0, behavior: "instant" });
    if (route.startsWith("post/")) progress();
    syncTheme();
    latest();
    renderAgenda();
    updateWeather();
  }
  window.addEventListener("hashchange", sync);
  phone.addEventListener("change", () => {
    if (phone.matches) {
      closeSheets();
      ArticleMusic.updateMusicRoom();
    }
    else if (current() !== "music") ArticleMusic.closeMusicRoom();
    sync();
  });
  if (phone.matches) ArticleMusic.updateMusicRoom();
  sync();
})();
