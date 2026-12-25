(() => {
  async function prepareAlbumPhoto(file) {
    if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new Error("请选择 JPG、PNG 或 WebP 照片。");
    }
    if (file.size > 20 * 1024 * 1024) throw new Error("原始照片不能超过 20 MB。");
    const bitmap = await createImageBitmap(file).catch(() => { throw new Error("无法读取这张照片，请换一张再试。"); });
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    // Re-encode pixels so the public photo doesn't include camera metadata.
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", .88));
    if (!blob) throw new Error("无法处理这张照片，请换一张再试。");
    return readFileAsDataUrl(blob);
  }

  function bindCollection(section) {
    const album = section.id === "album";
    const endpoint = album ? "/api/room/album" : `/api/room/recommendations/${section.id}`;
    const list = section.querySelector("[data-collection-list]");
    const edit = section.querySelector("[data-collection-edit]");
    const form = section.querySelector("form");
    const submit = form.querySelector("[type=submit]");
    const cancel = form.querySelector("[data-collection-cancel]");
    const status = section.querySelector("[role=status]");
    let content;
    let busy = false;

    let index = 0;
    let editingId = null;
    const view = section.querySelector(".album-view");
    const modify = section.querySelector("[data-photo-edit]");
    const remove = section.querySelector("[data-photo-remove]");

    function placePhoto(photo) {
      const photos = content.photos.filter(item => item.id !== photo.id);
      photos.push(photo);
      photos.sort((a, b) => (b.month || "").localeCompare(a.month || "") || b.id - a.id);
      content.photos = photos;
      index = photos.indexOf(photo);
    }

    function photoCard(photo, i) {
      const item = document.createElement("li");
      item.dataset.frame = String(i + 1);
      const image = document.createElement("img");
      image.alt = photo.caption || "第 " + (i + 1) + " 张照片";
      image.loading = "lazy";
      image.draggable = false;
      image.src = endpoint + "/" + photo.id;
      image.addEventListener("click", () => {
        if (i !== index) move(i);
      });
      item.append(image);
      return item;
    }

    function select(i) {
      index = i;
      const photo = content.photos[i];
      const [year, month] = photo.month?.split("-") || [];
      view.querySelector(".album-date").textContent = month ? year + " 年 " + month + " 月" : "第 " + (i + 1) + " 帧";
      view.querySelector(".album-place").hidden = !photo.location;
      view.querySelector(".album-place span").textContent = photo.location || "";
      view.querySelector(".album-caption").textContent = photo.caption;
      view.querySelector(".album-count").textContent = (i + 1) + " / " + content.photos.length;
      const [prev, next] = view.querySelectorAll("button");
      prev.disabled = i === 0;
      next.disabled = i === content.photos.length - 1;
      view.querySelector(".album-hint").hidden = content.photos.length === 1;
      list.querySelector("[aria-current]")?.removeAttribute("aria-current");
      list.children[i].setAttribute("aria-current", "true");
      const strip = view.querySelector("#phone-photos");
      strip.querySelector("[aria-current]")?.removeAttribute("aria-current");
      const selected = strip.children[i];
      selected.setAttribute("aria-current", "true");
      if (strip.clientWidth) strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
    }

    function move(i, smooth = true) {
      if (!content?.photos.length || !list.clientWidth) return;
      const target = Math.max(0, Math.min(i, list.children.length - 1));
      const item = list.children[target];
      const animate = smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      list.scrollTo({
        left: item.offsetLeft + (item.offsetWidth - list.clientWidth) / 2,
        behavior: animate ? "smooth" : "instant"
      });
      if (!animate && target !== index) select(target);
    }

    function openEditor(photo) {
      if (busy || !authState.authenticated) return;
      editingId = photo?.id ?? null;
      form.hidden = false;
      edit.hidden = modify.hidden = true;
      status.textContent = "";
      form.reset();
      const file = form.elements.photo;
      file.disabled = file.parentElement.hidden = Boolean(photo);
      remove.hidden = !photo;
      form.querySelector("[data-photo-mode]").textContent = photo ? "编辑第 " + (index + 1) + " 帧" : "添加照片";
      submit.textContent = photo ? "保存资料" : "上传照片";
      for (const name of ["month", "location", "caption"]) form.elements[name].value = photo?.[name] || "";
      (photo ? form.elements.month : file).focus();
      form.scrollIntoView({ block: "nearest" });
    }

    if (album) {
      const [prev, next] = view.querySelectorAll("button");
      prev.onclick = () => move(index - 1);
      next.onclick = () => move(index + 1);
      list.addEventListener("scroll", () => {
        if (!list.clientWidth || list.children.length < 2) return;
        const step = list.children[1].offsetLeft - list.children[0].offsetLeft;
        const i = Math.max(0, Math.min(list.children.length - 1, Math.round(list.scrollLeft / step)));
        if (index !== i) select(i);
      });
      new ResizeObserver(() => move(index, false)).observe(list);
      let distance = 0, last = 0, cooldown = 0;
      view.addEventListener("wheel", event => {
        if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)
            || !form.hidden || list.children.length < 2) return;
        const now = performance.now();
        const direction = Math.sign(event.deltaY);
        if (!list.children[index + direction] && now > cooldown) return;
        event.preventDefault();
        if (now - last > 160 || Math.sign(distance) !== direction) distance = 0;
        last = now;
        if (now < cooldown) return;
        distance += event.deltaY * (event.deltaMode ? 20 : 1);
        if (Math.abs(distance) < 32) return;
        distance = 0;
        cooldown = now + 320;
        move(index + direction);
      }, { passive: false });
      section.closest("dialog").addEventListener("keydown", event => {
        if (section.hidden || !form.hidden || event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        if (list.contains(document.activeElement)) list.focus({ preventScroll: true });
        move(index + (event.key === "ArrowLeft" ? -1 : 1));
      });
      modify.onclick = () => openEditor(content.photos[index]);
      remove.onclick = () => {
        if (busy || !authState.authenticated || !editingId || !confirm("确定移除正在编辑的照片吗？")) return;
        const id = editingId;
        run(async () => {
          await apiFetch(endpoint + "/" + id, { method: "DELETE" });
          content.photos = content.photos.filter(photo => photo.id !== id);
          form.hidden = true;
          status.textContent = "照片已移除。";
        });
      };
    }

    function render() {
      if (!authState.authenticated) {
        form.hidden = true;
        form.reset();
      }
      edit.hidden = !authState.authenticated || !content || !form.hidden;
      if (!content) return;
      if (album) {
        view.hidden = !content.photos.length;
        modify.hidden = edit.hidden || view.hidden;
        list.replaceChildren(...content.photos.map(photoCard));
        view.querySelector("#phone-photos").replaceChildren(...Array.from(list.children, (frame, i) => {
          const button = document.createElement("button");
          button.type = "button";
          button.append(frame.firstChild.cloneNode());
          button.onclick = () => move(i);
          return button;
        }));
        if (!view.hidden) {
          select(Math.min(index, content.photos.length - 1));
          move(index, false);
        }
      } else {
        list.replaceChildren(...content.titles.map((title) => {
          const item = document.createElement("li");
          item.textContent = title;
          return item;
        }));
      }
      if (!list.children.length && !status.textContent) {
        status.textContent = album ? "相册里还没有照片。" : "清单里还没有条目。";
      }
    }

    async function run(task) {
      if (busy) return;
      busy = submit.disabled = edit.disabled = true;
      try {
        await task();
      } catch (error) {
        status.textContent = error instanceof TypeError ? "无法连接网站后端，请稍后再试。" : error.message;
      } finally {
        busy = submit.disabled = edit.disabled = false;
        render();
        if (album && !section.hidden && form.hidden) section.closest(".scene-panel-content").scrollTop = 0;
      }
    }

    function syncRoute() {
      if (location.hash !== `#${section.id}`) {
        form.hidden = true;
        form.reset();
        render();
        return;
      }
      index = 0;
      if (location.protocol === "file:") {
        status.textContent = "请启动本地网站服务后，再从浏览器访问这个窗口。";
        return;
      }
      run(async () => {
        status.textContent = "正在加载…";
        const result = await apiFetch(endpoint);
        if (!Array.isArray(album ? result.photos : result.titles)) throw new Error("内容暂时无法加载，请确认网站后端已更新。");
        content = result;
        status.textContent = "";
      });
    }

    edit.addEventListener("click", () => {
      if (!authState.authenticated || !content || busy) return;
      if (album) return openEditor();
      form.hidden = false;
      status.textContent = "";
      const field = form.elements.titles;
      field.value = content.titles.join("\n");
      render();
      field.focus();
    });
    cancel.addEventListener("click", () => {
      form.hidden = true;
      form.reset();
      status.textContent = "";
      render();
      edit.focus();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!authState.authenticated || !content) return;
      const fields = new FormData(form);
      run(async () => {
        status.textContent = "正在保存…";
        if (album) {
          const details = { caption: fields.get("caption"), month: fields.get("month"), location: fields.get("location") };
          if (editingId) {
            const { photo } = await apiFetch(endpoint + "/" + editingId, { method: "PUT", body: JSON.stringify(details) });
            placePhoto(photo);
          } else {
            const image = await prepareAlbumPhoto(fields.get("photo"));
            const { photo } = await apiFetch(endpoint, { method: "POST", body: JSON.stringify({ image, ...details }) });
            placePhoto(photo);
          }
          form.hidden = true;
        } else {
          const titles = fields.get("titles").split(/\r?\n/).map((title) => title.trim()).filter(Boolean);
          content = await apiFetch(endpoint, { method: "PUT", body: JSON.stringify({ titles, version: content.version }) });
          form.hidden = true;
        }
        form.reset();
        status.textContent = album ? "照片已保存。" : "清单已保存。";
      });
    });

    document.addEventListener("keyi-auth-change", render);
    window.addEventListener("hashchange", syncRoute);
    syncRoute();
  }

  document.querySelectorAll(".room-collection-panel").forEach(bindCollection);
})();
