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

    function photoCard(photo, editing) {
      const item = document.createElement("li");
      item.className = "room-album-photo";
      const link = document.createElement("a");
      link.href = `${endpoint}/${encodeURIComponent(photo.id)}`;
      link.target = "_blank";
      link.rel = "noopener";
      const image = document.createElement("img");
      image.src = link.href;
      image.alt = photo.caption || "查看相册照片";
      image.loading = "lazy";
      link.append(image);
      item.append(link);
      if (photo.caption) {
        const caption = document.createElement("p");
        caption.textContent = photo.caption;
        item.append(caption);
      }
      if (editing) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "text-button";
        remove.textContent = "移除照片";
        remove.addEventListener("click", () => {
          if (!authState.authenticated || busy || !window.confirm("确定从纪念相册移除这张照片吗？")) return;
          run(async () => {
            await apiFetch(link.pathname, { method: "DELETE" });
            content.photos = content.photos.filter((item) => item.id !== photo.id);
            status.textContent = "照片已移除。";
          });
        });
        item.append(remove);
      }
      return item;
    }

    function render() {
      if (!authState.authenticated) {
        form.hidden = true;
        form.reset();
      }
      edit.hidden = !authState.authenticated || !content || !form.hidden;
      if (!content) return;
      if (album) {
        list.replaceChildren(...content.photos.map((photo) => photoCard(photo, !form.hidden)));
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
      }
    }

    function syncRoute() {
      if (location.hash !== `#${section.id}`) {
        form.hidden = true;
        form.reset();
        render();
        return;
      }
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
      form.hidden = false;
      status.textContent = "";
      const field = form.elements.namedItem(album ? "photo" : "titles");
      if (!album) field.value = content.titles.join("\n");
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
        status.textContent = album ? "正在上传…" : "正在保存…";
        if (album) {
          const image = await prepareAlbumPhoto(fields.get("photo"));
          const { photo } = await apiFetch(endpoint, { method: "POST", body: JSON.stringify({ image, caption: fields.get("caption") }) });
          content.photos.unshift(photo);
        } else {
          const titles = fields.get("titles").split(/\r?\n/).map((title) => title.trim()).filter(Boolean);
          content = await apiFetch(endpoint, { method: "PUT", body: JSON.stringify({ titles, version: content.version }) });
          form.hidden = true;
        }
        form.reset();
        status.textContent = album ? "照片已上传。" : "清单已保存。";
      });
    });

    document.addEventListener("keyi-auth-change", render);
    window.addEventListener("hashchange", syncRoute);
    syncRoute();
  }

  document.querySelectorAll(".room-collection-panel").forEach(bindCollection);
})();
