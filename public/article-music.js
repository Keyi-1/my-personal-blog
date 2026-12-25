const ArticleMusic = (() => {
  const byId = (id) => document.getElementById(id);
  const providerHosts = {
    "QQ 音乐": ["y.qq.com", "i.y.qq.com", "i2.y.qq.com", "c.y.qq.com", "c6.y.qq.com"],
    "网易云音乐": ["music.163.com", "y.music.163.com", "163cn.tv"],
    "Apple Music": ["music.apple.com"]
  };
  const availability = {
    unavailable: "音源暂不可播",
    "qq-unavailable": "QQ 音乐未提供可播放音源",
    "service-error": "暂时无法连接音源",
    expired: "音源已失效或无法播放",
    preview: "试听",
    ready: "可播放"
  };

  function parseTrack(source, title = "", artist = "") {
    if (typeof source !== "string" || !source.trim() || source.length > 2048) throw new Error("请输入单曲分享链接或音频地址");
    const link = source.trim().match(/https?:\/\/[^\s<>"）】]+/i)?.[0] || source.trim();
    let url;
    try {
      url = new URL(link, location.href);
    } catch {
      throw new Error("链接格式有误");
    }
    const provider = Object.keys(providerHosts).find((name) => providerHosts[name].includes(url.hostname) && !url.port);
    const localPath = /^\/(?!\/)/.test(link) && url.origin === location.origin && /^https?:$/.test(url.protocol);
    const secureLink = /^https:\/\//i.test(link) || (provider && /^http:\/\//i.test(link));
    if (url.username || url.password || (!localPath && !secureLink)) throw new Error("请使用 HTTPS 链接或本站音频路径");
    if (provider) url.protocol = "https:";
    const fragment = new URLSearchParams(url.hash.slice(1));
    const legacyMid = fragment.get("type") === "song" ? fragment.get("mid") : null;
    let id;
    if (provider === "QQ 音乐") {
      id = url.searchParams.get("songmid") || legacyMid || url.pathname.match(/\/(?:songDetail|song)\/([A-Za-z0-9]+)(?:\.html)?\/?$/)?.[1] || url.searchParams.get("songid");
    } else if (provider === "网易云音乐") {
      id = url.searchParams.get("id") || url.hash.match(/[?&]id=(\d+)/)?.[1] || url.pathname.match(/\/song\/(\d+)\/?$/)?.[1];
    }
    const label = typeof title === "string" ? title.trim().slice(0, 120) : "";
    const artistLabel = typeof artist === "string" ? artist.trim().slice(0, 120) : "";
    let filename = url.pathname.split("/").pop()?.replace(/\.(mp3|ogg|wav|flac|m4a|aac|opus)$/i, "");
    try { filename = decodeURIComponent(filename); } catch { /* Keep the URL spelling. */ }
    return {
      key: id ? `${provider}:${id}` : url.href,
      source: localPath ? url.pathname + url.search : url.href,
      provider, title: label, artist: artistLabel,
      fallback: provider ? `${provider}单曲` : filename || "文章插曲",
      status: ""
    };
  }

  const trackTitle = (track) => track.title || track.fallback;
  const playIcons = '<i data-lucide="play"></i><i data-lucide="pause"></i>';

  function coverAddress(value) {
    if (typeof value !== "string" || !value.trim() || value.length > 2048) return "";
    try {
      const url = new URL(value, location.href);
      const local = value.startsWith("/") && !value.startsWith("//") && url.origin === location.origin;
      if (url.username || url.password || (!local && !value.startsWith("https://"))) return "";
      return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch { return ""; }
  }

  async function resolveTrack(track, signal) {
    if (!track.provider) return { status: "ready", url: track.source };
    const response = await fetch(`/api/article-song?url=${encodeURIComponent(track.source)}`, { signal });
    if (!response.ok) return { status: "service-error" };
    return response.json();
  }

  async function loadTrackInfo(track, changed) {
    if (!track?.provider || track.infoState) return;
    track.infoState = "loading";
    changed();
    try {
      const response = await fetch("/api/article-song-info?" + new URLSearchParams({ url: track.source }));
      if (!response.ok) throw new Error("Song information unavailable");
      const info = await response.json();
      track.title ||= info.title || "";
      track.artist ||= info.artist || "";
      track.cover ||= coverAddress(info.cover);
      track.lyrics ||= typeof info.lyrics === "string" ? info.lyrics.trim().slice(0, 12000) : "";
      track.duration ||= Number(info.duration) || 0;
      track.infoState = "ready";
    } catch {
      track.infoState = "unavailable";
    }
    changed();
  }

  function parseLrc(lyrics) {
    const offset = Number(lyrics.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1] || 0) / 1000;
    const timestamp = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
    const lines = lyrics.split(/\r?\n/).flatMap((line) => {
      const text = line.replace(timestamp, "").trim();
      if (!text) return [];
      return [...line.matchAll(timestamp)].map(([, minutes, seconds, fraction]) => ({
        time: Math.max(0, Number(minutes) * 60 + Number(seconds) + Number("0." + (fraction || "0")) + offset),
        text
      }));
    });
    return lines.sort((a, b) => a.time - b.time);
  }

  class Playlist {
    constructor(audio, changed) {
      this.audio = audio;
      this.changed = changed;
      this.reset();
      audio.addEventListener("playing", () => {
        clearTimeout(this.loadTimer);
        if (this.paused || !this.current) audio.pause();
        else this.setState("正在播放");
      });
      audio.addEventListener("loadedmetadata", () => {
        if (!this.current) return;
        const duration = this.current.duration;
        if (duration && audio.duration > 0 && audio.duration < duration - Math.max(4, duration * .08)) {
          this.current.status = "preview";
        }
        this.changed();
      });
      audio.addEventListener("ended", () => {
        if (this.current && audio.ended && !this.paused) this.finish("已播完");
      });
      audio.addEventListener("error", () => {
        if (this.current && audio.error) this.fail("expired");
      });
    }

    clearAudio() {
      this.request?.abort();
      this.request = null;
      clearTimeout(this.loadTimer);
      this.audio.pause();
      this.audio.removeAttribute("src");
      this.audio.load();
    }

    reset() {
      this.clearAudio();
      this.current = null;
      this.last = null;
      this.follow = false;
      this.paused = false;
      this.loading = false;
      this.queue = [];
      this.seen = new Set();
      this.state = "待播放";
    }

    setState(state) {
      this.state = state;
      this.changed();
    }

    encounter(track) {
      if (!this.follow || this.seen.has(track.key)) return;
      this.seen.add(track.key);
      if (this.current !== track && !["unavailable", "qq-unavailable", "expired", "service-error"].includes(track.status)) this.queue.push(track);
    }

    advance() {
      if (!this.current && this.follow && !this.paused && this.queue.length) this.start(this.queue.shift());
      else this.changed();
    }

    select(track) {
      if (this.current === track) {
        this.togglePlayback();
        return;
      }
      this.paused = false;
      this.seen.add(track.key);
      this.queue = this.queue.filter((item) => item !== track);
      this.start(track);
    }

    togglePlayback() {
      if (this.current && !this.paused) {
        this.pause();
        return;
      }
      this.paused = false;
      if (this.current) {
        if (!this.loading) this.play();
        else this.setState("正在加载");
      } else if (this.queue.length) {
        this.start(this.queue.shift());
      }
    }

    pause() {
      this.paused = true;
      this.audio.pause();
      if (this.current) this.setState("已暂停");
    }

    async start(track, usingBackup = false) {
      this.clearAudio();
      this.current = track;
      this.last = track;
      this.loading = true;
      track.status = "";
      track.usingBackup = usingBackup;
      const request = new AbortController();
      this.request = request;
      this.setState("正在加载");
      loadTrackInfo(track, this.changed);
      try {
        const result = await resolveTrack(usingBackup ? track.backup : track, request.signal);
        if (request !== this.request) return;
        track.title ||= result.title || "";
        track.artist ||= result.artist || "";
        track.cover ||= coverAddress(result.cover);
        track.duration = Number(result.duration) || track.duration || 0;
        if (track.provider === "QQ 音乐" && !usingBackup && /^\d{1,14}$/.test(String(result.qqSongId))) {
          track.qqSongId = String(result.qqSongId);
        }
        if (!result.url) {
          this.fail(result.status || "unavailable");
          return;
        }
        track.status = result.status;
        this.loading = false;
        this.audio.src = result.url;
        if (!this.paused) this.play();
        else this.changed();
      } catch {
        if (request === this.request) this.fail("service-error");
      }
    }

    play() {
      const request = this.request;
      this.setState("正在加载");
      clearTimeout(this.loadTimer);
      this.loadTimer = setTimeout(() => {
        if (request === this.request && !this.paused && this.audio.readyState < 3) this.fail("expired");
      }, 11_000);
      this.audio.play().catch((error) => {
        if (request !== this.request || this.paused || error.name === "AbortError") return;
        if (error.name === "NotAllowedError") {
          clearTimeout(this.loadTimer);
          this.paused = true;
          this.setState("请点击播放");
        } else this.fail("expired");
      });
    }

    fail(status) {
      if (this.current.backup && !this.current.usingBackup) {
        this.start(this.current, true);
        return;
      }
      this.current.status = status;
      this.finish(availability[status] || "音源暂不可播");
    }

    finish(state) {
      this.clearAudio();
      this.current = null;
      this.loading = false;
      this.state = this.paused ? "已暂停" : state;
      this.advance();
    }
  }

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function createMusicConsole(container, playlist, { select, toggle }) {
    const consoleView = byId("article-song-console-template").content.firstElementChild.cloneNode(true);
    container.prepend(consoleView);
    const controls = {
      art: consoleView.querySelector(".article-song-art img"),
      title: consoleView.querySelector(".article-song-copy strong"),
      artist: consoleView.querySelector(".article-song-copy small"),
      lyrics: consoleView.querySelector(".article-song-lyrics"),
      list: consoleView.querySelector(".article-song-list"),
      play: consoleView.querySelector(".article-song-play"),
      previous: consoleView.querySelector("[data-song-previous]"),
      next: consoleView.querySelector("[data-song-next]"),
      progress: consoleView.querySelector("[data-song-progress]"),
      elapsed: consoleView.querySelector("[data-song-elapsed]"),
      duration: consoleView.querySelector("[data-song-duration]"),
      volume: consoleView.querySelector("[data-song-volume]"),
      mute: consoleView.querySelector("[data-song-mute]")
    };
    const audio = playlist.audio;
    const shownTrack = () => playlist.current || playlist.last || songs[0];
    let songs = [];
    let songButtons = [];
    let lyricsTrack;
    let renderedLyrics;
    let lyricTimings = [];
    let activeLyric = -1;

    function renderLyrics(track) {
      const placeholder = track?.infoState === "loading" ? "正在载入歌词…" : "暂无歌词";
      const text = track?.lyrics || placeholder;
      if (lyricsTrack === track && renderedLyrics === text) return;
      lyricsTrack = track;
      renderedLyrics = text;
      const lines = track?.lyrics ? parseLrc(track.lyrics) : [];
      controls.lyrics.toggleAttribute("data-empty", !track?.lyrics);
      if (lines.length) {
        controls.lyrics.replaceChildren(...lines.map((line) => {
          const row = document.createElement("span");
          row.textContent = line.text;
          return row;
        }));
      } else controls.lyrics.textContent = text;
      lyricTimings = lines.map((line) => line.time);
      activeLyric = -1;
      controls.lyrics.scrollTop = 0;
    }

    function scrollToLyric(row, immediate) {
      if (consoleView.closest("[hidden]")) return;
      controls.lyrics.scrollTo({
        top: row ? row.offsetTop - (controls.lyrics.clientHeight - row.offsetHeight) / 2 : 0,
        behavior: immediate || reduceMotion.matches ? "instant" : "smooth"
      });
    }

    function syncLyrics(elapsed, immediate) {
      if (!lyricTimings.length) return;
      let start = 0;
      let end = lyricTimings.length;
      while (start < end) {
        const middle = Math.floor((start + end) / 2);
        if (lyricTimings[middle] <= elapsed) start = middle + 1;
        else end = middle;
      }
      const next = start - 1;
      if (next === activeLyric && !immediate) return;
      controls.lyrics.children[activeLyric]?.removeAttribute("aria-current");
      const row = controls.lyrics.children[next];
      row?.setAttribute("aria-current", "true");
      activeLyric = next;
      scrollToLyric(row, immediate);
    }

    function updateTime(immediate = false) {
      const seekable = playlist.current && audio.getAttribute("src") && Number.isFinite(audio.duration) && audio.duration > 0;
      const elapsed = seekable ? audio.currentTime : 0;
      const duration = seekable ? audio.duration : shownTrack()?.duration;
      controls.progress.disabled = !seekable;
      controls.progress.max = duration || 1;
      controls.progress.value = elapsed;
      controls.progress.style.setProperty("--range-fill", (duration ? elapsed / duration * 100 : 0) + "%");
      controls.elapsed.textContent = time(elapsed);
      controls.duration.textContent = time(duration);
      syncLyrics(seekable ? elapsed : -1, immediate);
    }

    function update() {
      const shown = shownTrack();
      const index = songs.indexOf(shown);
      controls.title.textContent = shown ? trackTitle(shown) : "";
      controls.artist.textContent = [shown?.artist || shown?.provider, shown?.status === "preview" && availability.preview].filter(Boolean).join(" · ");
      updateArtwork(controls.art, shown);
      updatePlayButton(controls.play, Boolean(playlist.current && !playlist.paused));
      controls.play.disabled = !shown;
      controls.previous.disabled = index < 1;
      controls.next.disabled = index < 0 || index >= songs.length - 1;
      renderLyrics(shown);
      songButtons.forEach((button, position) => {
        const track = songs[position];
        const title = trackTitle(track);
        if (button.textContent !== title) button.textContent = title;
        button.title = title;
        if (track === shown) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
      updateTime();
    }

    function setTracks(tracks) {
      songs = tracks;
      songButtons = [];
      controls.list.replaceChildren(...songs.map((track) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.addEventListener("click", () => select(track));
        item.append(button);
        songButtons.push(button);
        return item;
      }));
    }

    function step(direction) {
      const track = songs[songs.indexOf(shownTrack()) + direction];
      if (track) select(track);
    }

    controls.play.addEventListener("click", () => {
      if (!playlist.current && !playlist.queue.length && shownTrack()) select(shownTrack());
      else toggle();
    });
    controls.previous.addEventListener("click", () => step(-1));
    controls.next.addEventListener("click", () => step(1));
    controls.progress.addEventListener("input", () => {
      if (controls.progress.disabled) return;
      audio.currentTime = Number(controls.progress.value);
      updateTime(true);
    });
    controls.art.addEventListener("error", () => { controls.art.hidden = true; });
    controls.mute.addEventListener("click", () => {
      if (!audio.volume) audio.volume = .5;
      else audio.muted = !audio.muted;
    });
    controls.volume.addEventListener("input", () => {
      audio.volume = Number(controls.volume.value);
      audio.muted = false;
    });
    function updateVolume() {
      const muted = audio.muted || !audio.volume;
      const label = muted ? "恢复声音" : "静音";
      controls.volume.value = muted ? 0 : audio.volume;
      controls.volume.style.setProperty("--range-fill", (muted ? 0 : audio.volume * 100) + "%");
      controls.mute.dataset.muted = muted;
      controls.mute.setAttribute("aria-label", label);
      controls.mute.title = label;
    }
    audio.addEventListener("volumechange", updateVolume);
    updateVolume();
    ["timeupdate", "durationchange", "loadedmetadata"].forEach((event) => audio.addEventListener(event, () => updateTime()));
    audio.addEventListener("seeked", () => updateTime(true));

    return { setTracks, update, revealLyric: () => scrollToLyric(controls.lyrics.children[activeLyric], true) };
  }

  const view = byId("article-view");
  const content = byId("article-content");
  const panel = byId("article-player");
  const panelBody = byId("article-player-panel");
  const expand = byId("article-player-expand");
  const follow = byId("article-player-follow");
  const followQueue = byId("article-player-follow-queue");
  const wideLayout = matchMedia("(min-width: 1280px)");
  const previewAudio = new Audio();
  const tracksByCard = new WeakMap();
  const reader = new Playlist(byId("article-audio"), updateReader);
  const readerConsole = createMusicConsole(panelBody, reader, {
    select: selectReaderTrack,
    toggle() {
      closeQQPreview();
      stopPreview();
      reader.togglePlayback();
    }
  });
  const preview = new Playlist(previewAudio, () => updateCards(byId("markdown-preview"), preview));
  let observer;
  let frame = 0;
  let article = "";
  let qqPreview;
  let songs = [];

  function togglePanel(open) {
    panelBody.hidden = !open;
    expand.setAttribute("aria-expanded", open);
    if (open) readerConsole.revealLyric();
  }

  function updateArtwork(image, track) {
    const source = track?.cover || "";
    if (image.getAttribute("src") === (source || null)) return;
    image.hidden = !source;
    if (source) image.src = source;
    else image.removeAttribute("src");
  }

  function updatePlayButton(button, active, title = "") {
    const label = active ? "暂停" : "播放";
    button.dataset.playing = active;
    button.setAttribute("aria-label", title ? label + " " + title : label);
    button.title = label;
  }

  function updateCards(container, playlist) {
    container.querySelectorAll(".article-song-card").forEach((card) => {
      const track = tracksByCard.get(card);
      if (!track) return;
      const playing = playlist.current === track;
      if (playing) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
      card.querySelector("strong").textContent = trackTitle(track);
      updateArtwork(card.querySelector(".article-song-art img"), track);
      const source = track.usingBackup ? `备用音源 · ${track.backup.provider || "音频地址"}` : track.provider;
      card.querySelector("small").textContent = [track.artist, source, availability[track.status] || (playing && playlist.loading ? "正在获取音源" : "")].filter(Boolean).join(" · ") || "音频";
      const control = card.querySelector(".article-song-play");
      updatePlayButton(control, playing && !playlist.paused, trackTitle(track));
      const actions = card.querySelector(".article-song-qq-actions");
      const offerQQ = track.qqSongId && ["qq-unavailable", "unavailable", "expired", "preview", "service-error"].includes(track.status);
      actions.hidden = !offerQQ;
    });
  }

  function time(seconds) {
    const whole = Math.floor(Math.max(0, seconds || 0));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  function updateReader() {
    updateCards(content, reader);
    byId("article-player-state").textContent = reader.state;
    readerConsole.update();
    follow.setAttribute("aria-pressed", reader.follow);
    follow.textContent = reader.follow ? "关闭自动播放" : "开启自动播放";
    followQueue.hidden = !reader.follow && !reader.queue.length;
    byId("article-player-queue-title").textContent = `队列 · ${reader.queue.length}`;
    byId("article-player-queue").replaceChildren(...reader.queue.map((track) => {
      const item = document.createElement("li");
      item.textContent = trackTitle(track);
      return item;
    }));
  }

  function selectReaderTrack(track) {
    closeQQPreview();
    stopPreview();
    reader.select(track);
  }

  function qqPlayerUrl(songId) {
    return `https://i.y.qq.com/n2/m/outchain/player/index.html?songid=${songId}&songtype=0`;
  }

  function closeQQPreview() {
    if (!qqPreview) return;
    const { card, player } = qqPreview;
    player.remove();
    const button = card.querySelector(".article-song-qq-preview");
    button.setAttribute("aria-expanded", "false");
    button.textContent = "QQ 音乐试听";
    qqPreview = null;
  }

  function toggleQQPreview(card, track) {
    const alreadyOpen = qqPreview?.card === card;
    closeQQPreview();
    if (alreadyOpen) return;
    reader.pause();
    stopPreview();
    const player = document.createElement("iframe");
    player.className = "article-song-qq-player";
    player.title = `QQ 音乐试听 · ${trackTitle(track)}`;
    player.src = qqPlayerUrl(track.qqSongId);
    player.setAttribute("sandbox", "allow-scripts allow-same-origin");
    card.append(player);
    const button = card.querySelector(".article-song-qq-preview");
    button.setAttribute("aria-expanded", "true");
    button.textContent = "关闭试听";
    qqPreview = { card, player };
  }

  function renderCards(container) {
    const isPreview = container.id === "markdown-preview";
    if (isPreview) stopPreview();
    const playlist = isPreview ? preview : reader;
    const tracks = new Map();
    container.querySelectorAll("pre > code.language-song").forEach((code) => {
      let track;
      try {
        const { source, title, artist, backup, cover, lyrics } = JSON.parse(code.textContent);
        track = parseTrack(source, title, artist);
        if (tracks.has(track.key)) {
          track = tracks.get(track.key);
        } else {
          track.cover = coverAddress(cover);
          track.lyrics = typeof lyrics === "string" ? lyrics.trim().slice(0, 12000) : "";
          if (typeof backup === "string" && backup.trim()) {
            try {
              const secondSource = parseTrack(backup);
              if (secondSource.key !== track.key) track.backup = secondSource;
            } catch { /* Keep the primary card usable if imported Markdown has a bad fallback. */ }
          }
          tracks.set(track.key, track);
        }
      } catch { return; }
      const card = document.createElement("div");
      card.className = "article-song-card";
      card.innerHTML = `
        <span class="article-song-art" aria-hidden="true"><i data-lucide="music-2"></i><img alt="" decoding="async" referrerpolicy="no-referrer" hidden /></span>
        <span class="article-song-copy"><strong></strong><small></small></span>
        <button class="article-song-play" type="button">${playIcons}</button>
        <div class="article-song-qq-actions" hidden>
          <button class="article-song-qq-preview" type="button" aria-expanded="false">QQ 音乐试听</button>
        </div>`;
      tracksByCard.set(card, track);
      card.querySelector("img").addEventListener("error", (event) => { event.currentTarget.hidden = true; });
      card.querySelector(".article-song-play").addEventListener("click", () => {
        if (!isPreview) {
          selectReaderTrack(track);
          return;
        }
        closeQQPreview();
        if (reader.current && !reader.paused) reader.pause();
        playlist.select(track);
      });
      card.querySelector(".article-song-qq-preview").addEventListener("click", () => toggleQQPreview(card, track));
      code.parentElement.replaceWith(card);
    });
    updateCards(container, playlist);
  }

  function watchCards() {
    observer?.disconnect();
    if (!songs.length) return;
    observer = new IntersectionObserver((entries, activeObserver) => {
      if (observer !== activeObserver || !article) return;
      const ordered = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.time - b.time);
      ordered.forEach((entry) => {
        const track = tracksByCard.get(entry.target);
        if (!track) return;
        loadTrackInfo(track, updateReader);
        reader.encounter(track);
      });
      if (reader.follow && ordered.length) reader.advance();
    }, { threshold: .18 });
    content.querySelectorAll(".article-song-card").forEach((card) => observer.observe(card));
  }

  function leave() {
    if (!article) return;
    if (qqPreview && content.contains(qqPreview.card)) closeQQPreview();
    article = "";
    observer?.disconnect();
    reader.reset();
    songs = [];
    readerConsole.setTracks(songs);
    updateReader();
    content.removeAttribute("data-reading-fade");
    panel.hidden = true;
    togglePanel(false);
    followQueue.open = false;
  }

  function mount(id) {
    article = id;
    songs = [...new Set([...content.querySelectorAll(".article-song-card")].map((card) => tracksByCard.get(card)).filter(Boolean))];
    panel.hidden = !songs.length;
    readerConsole.setTracks(songs);
    togglePanel(wideLayout.matches);
    updateReader();
    loadTrackInfo(songs[0], updateReader);
    watchCards();
    scheduleFade();
  }

  function scheduleFade() {
    if (frame || view.hidden || matchMedia("(max-width: 760px)").matches) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (view.hidden) return;
      const height = innerHeight;
      const top = content.getBoundingClientRect().top;
      const fadeHeight = Math.min(innerWidth * .21 + 36, height * .51);
      const remaining = Math.max(0, document.documentElement.scrollHeight - scrollY - height - 2);
      const fade = Math.min(1, remaining / 240);
      content.style.setProperty("--reading-fade-height", `${fadeHeight}px`);
      content.style.setProperty("--reading-bottom", `${height - top}px`);
      content.style.setProperty("--reading-fade", fade);
      content.toggleAttribute("data-reading-fade", fade > 0);
    });
  }

  function stopPreview() {
    if (qqPreview?.card.closest("#markdown-preview") || (qqPreview && !qqPreview.card.isConnected)) closeQQPreview();
    if (!preview.current) return;
    preview.reset();
    preview.changed();
  }

  let musicRoomTracks = [];
  let roomRevision = 0;
  let emptyTitle = "正在读取歌单…";
  const chooser = byId("phone-choose");
  const queue = byId("phone-queue");
  const musicRoom = byId("music");
  const roomPlaylist = new Playlist(byId("music-room-audio"), updateMusicRoom);
  const roomConsole = createMusicConsole(byId("music-room-console"), roomPlaylist, {
    select: selectRoomTrack,
    toggle: () => roomPlaylist.togglePlayback()
  });

  function updateMusicRoom() {
    roomConsole.update();
    const track = roomPlaylist.current || roomPlaylist.last || musicRoomTracks[0];
    const title = track ? trackTitle(track) : emptyTitle;
    document.querySelector(".phone-track b").textContent = title;
    document.querySelector(".phone-track small").textContent = track?.artist || track?.provider || "";
    if (!track) byId("music-room-console").querySelector(".article-song-copy strong").textContent = title;
    byId("phone-play").disabled = !track;
    const art = document.querySelector(".phone-track img");
    const cover = track?.cover || "assets/music-thumb.webp";
    if (art.getAttribute("src") !== cover) art.src = cover;
    const current = musicRoomTracks.indexOf(track);
    queue.querySelector("[aria-current]")?.removeAttribute("aria-current");
    queue.children[current]?.setAttribute("aria-current", "true");
    const playing = Boolean(roomPlaylist.current && !roomPlaylist.paused);
    byId("phone-play").setAttribute("aria-pressed", playing);
    byId("phone-play").setAttribute("aria-label", playing ? "暂停音乐" : "播放音乐");
  }

  function toggleHomeMusic() {
    if (!musicRoomTracks.length) return;
    if (!roomPlaylist.current) {
      roomConsole.setTracks(musicRoomTracks);
      selectRoomTrack(roomPlaylist.last || musicRoomTracks[0]);
    } else roomPlaylist.togglePlayback();
  }

  function selectRoomTrack(track) {
    stopPreview();
    roomPlaylist.select(track);
  }

  function setRoomTracks(tracks) {
    roomRevision++;
    const old = new Map(musicRoomTracks.map(track => [track.id, track]));
    musicRoomTracks = tracks.map(({ id, source, title, artist }) => {
      const previous = old.get(id);
      return previous?.source === source ? previous : { ...parseTrack(source, title, artist), id };
    });
    const active = roomPlaylist.current || roomPlaylist.last;
    if (active && !musicRoomTracks.includes(active)) roomPlaylist.reset();
    emptyTitle = "歌单暂无歌曲";
    roomConsole.setTracks(musicRoomTracks);
    queue.replaceChildren(...musicRoomTracks.map(track => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = [trackTitle(track), track.artist].filter(Boolean).join(" · ");
      button.onclick = () => {
        queue.hidden = true;
        chooser.setAttribute("aria-expanded", "false");
        chooser.focus({ preventScroll: true });
        selectRoomTrack(track);
      };
      return button;
    }));
    if (!musicRoomTracks.length) queue.textContent = emptyTitle;
    updateMusicRoom();
    if (!musicRoom.hidden) loadTrackInfo(musicRoomTracks[0], updateMusicRoom);
  }

  chooser.onclick = () => {
    queue.hidden = !queue.hidden;
    chooser.setAttribute("aria-expanded", String(!queue.hidden));
    if (!queue.hidden) refreshRoomTracks();
  };

  function roomTrackInput(fields) {
    const { source, title, artist } = parseTrack(fields.get("source"), fields.get("title"), fields.get("artist"));
    if (!source.startsWith("https://")) throw new Error("请使用单曲分享链接或 HTTPS 音频直链。");
    if (!title) throw new Error("请填写歌名。");
    const video = fields.get("video").trim();
    let videoId = video;
    if (video && URL.canParse(video)) {
      const url = new URL(video);
      if (url.hostname === "youtu.be") videoId = url.pathname.slice(1);
      else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)) {
        videoId = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
      }
    }
    if (video && !/^[\w-]{11}$/.test(videoId || "")) throw new Error("请填写有效的 YouTube 链接或 11 位视频 ID，也可以留空。");
    return { source, title, artist, videoId };
  }

  async function refreshRoomTracks() {
    const revision = ++roomRevision;
    try {
      const response = await fetch("/api/music-room");
      if (!response.ok) throw new Error("歌单加载失败");
      const { tracks } = await response.json();
      if (revision === roomRevision) setRoomTracks(tracks);
    } catch (error) {
      if (revision !== roomRevision || musicRoomTracks.length) return;
      emptyTitle = "歌单暂时无法加载";
      queue.textContent = emptyTitle;
      updateMusicRoom();
    }
  }

  function openMusicRoom() {
    updateMusicRoom();
    window.lucide?.createIcons();
    refreshRoomTracks();
  }

  const phoneLayout = matchMedia("(max-width: 760px)");
  phoneLayout.addEventListener("change", () => { if (phoneLayout.matches) refreshRoomTracks(); });
  if (phoneLayout.matches) refreshRoomTracks();

  function closeMusicRoom() {
    roomPlaylist.reset();
    updateMusicRoom();
  }

  expand.addEventListener("click", () => togglePanel(panelBody.hidden));
  wideLayout.addEventListener("change", () => { if (article) togglePanel(wideLayout.matches); });
  follow.addEventListener("click", () => {
    reader.follow = !reader.follow;
    if (reader.follow) stopPreview();
    watchCards();
    reader.advance();
  });
  window.addEventListener("scroll", scheduleFade, { passive: true });
  window.addEventListener("resize", scheduleFade);
  new ResizeObserver(scheduleFade).observe(content);
  window.addEventListener("pagehide", () => {
    closeQQPreview();
    if (reader.current && !reader.paused) reader.togglePlayback();
    stopPreview();
    if (!musicRoom.hidden) closeMusicRoom();
  });

  const editor = byId("markdown-input");
  const dialog = byId("article-song-dialog");
  const form = byId("article-song-form");
  const error = byId("article-song-error");
  let selection;
  byId("insert-article-song").addEventListener("click", () => {
    selection = [editor.selectionStart, editor.selectionEnd];
    error.textContent = "";
    form.reset();
    dialog.showModal();
  });
  byId("cancel-article-song").addEventListener("click", () => dialog.close());
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = new FormData(form);
    try {
      const main = parseTrack(fields.get("source"), fields.get("title"), fields.get("artist"));
      const backupInput = fields.get("backup").trim();
      const backup = backupInput ? parseTrack(backupInput) : null;
      if (backup?.key === main.key) throw new Error("请填写不同的备用音源");
      const coverInput = fields.get("cover").trim();
      const cover = coverAddress(coverInput);
      if (coverInput && !cover) throw new Error("封面请使用 HTTPS 图片地址或本站路径");
      const lyrics = fields.get("lyrics").trim();
      const { source, title, artist } = main;
      const song = JSON.stringify({ source, title, artist, ...(backup && { backup: backup.source }), ...(cover && { cover: coverInput }), ...(lyrics && { lyrics }) });
      editor.setRangeText("\n\n```song\n" + song + "\n```\n\n", ...selection, "end");
      dialog.close();
      editor.focus();
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    } catch (problem) {
      error.textContent = problem.message;
    }
  });

  return { renderCards, leave, mount, stopPreview, openMusicRoom, closeMusicRoom, roomTrackInput, setRoomTracks, toggleHomeMusic, updateMusicRoom };
})();
