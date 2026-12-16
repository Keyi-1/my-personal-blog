(() => {
  const room = $("#home");
  const previewWeather = new URLSearchParams(location.search).get("room-weather");
  const preview = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
    ["clear", "cloudy", "rain"].includes(previewWeather) ? previewWeather : null;
  room.dataset.weather = preview || "clear";
  const locationValue = $("#location-value");
  const locationNote = $("#location-note");
  const weatherValue = $("#weather-value");
  const weatherNote = $("#weather-note");
  const weatherSource = $("#weather-source");
  const descriptions = {
    0: "晴朗", 1: "大致晴朗", 2: "局部多云", 3: "阴天", 45: "雾", 48: "雾",
    51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨", 56: "冻毛毛雨", 57: "冻毛毛雨",
    61: "小雨", 63: "中雨", 65: "大雨", 66: "冻雨", 67: "冻雨",
    71: "小雪", 73: "中雪", 75: "大雪", 77: "雪粒", 80: "阵雨", 81: "阵雨",
    82: "强阵雨", 85: "阵雪", 86: "阵雪", 95: "雷雨", 96: "雷雨伴冰雹", 99: "雷雨伴冰雹"
  };
  let weatherLoading = false;
  let solar;
  function updateSky() {
    const now = new Date();
    const seconds = now.getTime() / 1000;
    const fallback = (now.getHours() * 60 + now.getMinutes()) * 60;
    const daylight = solar
      ? Math.min(seconds - solar.sunrise, solar.sunset - seconds)
      : Math.min(fallback - 6 * 3600, 18 * 3600 - fallback);
    const night = Math.max(0, Math.min(1, .5 - daylight / 3600));
    const dusk = Math.max(0, 1 - Math.abs(daylight) / 2700);
    room.toggleAttribute("data-after-sunset", daylight <= 0);
    room.style.setProperty("--night", night.toFixed(3));
    room.style.setProperty("--dusk", dusk.toFixed(3));
  }
  updateSky();
  setInterval(updateSky, 60000);
  document.addEventListener("visibilitychange", updateSky);

  function weatherScene(code) {
    if (!Number.isInteger(code) || code < 2) return "clear";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) return "rain";
    return "cloudy";
  }

  function renderWeather({ location, current, stale = false }, message = "") {
    if (!message) {
      solar = Number.isFinite(current?.sunrise) && Number.isFinite(current?.sunset)
        && current.sunrise < current.sunset ? current : null;
      updateSky();
    }
    if (!preview && (current || (!location && !message))) room.dataset.weather = weatherScene(current?.code);
    locationValue.textContent = location || (message ? "暂不可用" : "尚未设置");
    locationNote.textContent = current ? `风速 ${Math.round(current.windSpeed)} km/h` : "";
    weatherValue.textContent = current ? `${Math.round(current.temperature)}°C` : "--°";
    weatherNote.textContent = current
      ? [descriptions[current.code] || "天气数据已更新", `湿度 ${Math.round(current.humidity)}%`, stale ? "上次更新" : ""].filter(Boolean).join(" · ")
      : message || (location ? "天气暂时不可用" : "站主设置地点后显示");
    weatherSource.hidden = !current;
  }

  async function refreshWeather() {
    if ((room.hidden && location.hash !== "#status") || weatherLoading || document.hidden) return;
    if (location.protocol === "file:") {
      renderWeather({}, "启动网站服务后可查看");
      return;
    }
    weatherLoading = true;
    try {
      const data = await apiFetch("/api/weather");
      if (!Object.hasOwn(data, "location")) throw new Error("Weather endpoint unavailable");
      renderWeather(data);
    } catch {
      renderWeather({}, "天气暂时无法加载");
    } finally {
      weatherLoading = false;
    }
  }

  const settingsUrl = "/api/weather/settings";
  const weatherTab = $("[data-manager-tab='weather']");
  const form = $("#weather-settings-form");
  const labelInput = $("#weather-location-label");
  const renameButton = $("#save-weather-label");
  const clearButton = $("#clear-weather-settings");
  const settingsMessage = $("#weather-settings-message");
  let settingsBusy = false;
  let sessionRevision = 0;

  function setSettingsBusy(busy) {
    settingsBusy = busy;
    for (const control of form.elements) control.disabled = busy;
  }

  function showSettings(location) {
    labelInput.value = location || "";
    renameButton.hidden = clearButton.hidden = !location;
  }

  async function runSettingsAction(action, waiting, success) {
    if (!authState.authenticated || settingsBusy) return;
    const revision = sessionRevision;
    const stillAuthorized = () => authState.authenticated && revision === sessionRevision;
    setSettingsBusy(true);
    settingsMessage.textContent = waiting;
    try {
      const data = await action(stillAuthorized);
      if (!stillAuthorized()) return;
      if (!data || !Object.hasOwn(data, "location")) throw new Error("天气设置暂不可用");
      showSettings(data.location);
      settingsMessage.textContent = success || (data.location ? "已保存天气地点。" : "尚未设置天气地点。");
    } catch (error) {
      if (stillAuthorized()) settingsMessage.textContent = error instanceof TypeError ? "无法连接网站服务，请稍后再试。" : error.message;
    } finally {
      if (revision === sessionRevision) setSettingsBusy(false);
    }
  }

  function locateOnce() {
    if (!window.isSecureContext || !navigator.geolocation) {
      throw new Error("当前页面无法使用定位，请通过 HTTPS 或本机地址打开网站。");
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(({ coords }) => {
        resolve({ latitude: Number(coords.latitude.toFixed(1)), longitude: Number(coords.longitude.toFixed(1)) });
      }, (error) => {
        reject(new Error(error.code === 1 ? "浏览器未允许定位。允许后可以再点一次。" : "暂时无法定位，请稍后再试。"));
      }, { enableHighAccuracy: false, timeout: 10_000, maximumAge: 0 });
    });
  }

  function putSettings(body) {
    return apiFetch(settingsUrl, { method: "PUT", body: JSON.stringify(body) });
  }

  const getLabel = () => labelInput.value.trim() || "站主所在地";
  const loadSettings = () => runSettingsAction(() => apiFetch(settingsUrl), "正在读取设置…");
  weatherTab.addEventListener("click", loadSettings);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const label = getLabel();
    runSettingsAction(async (stillAuthorized) => {
      const coordinates = await locateOnce();
      if (stillAuthorized()) return putSettings({ label, ...coordinates });
    }, "正在获取大致位置…", "已保存天气地点，以后打开网站时会直接使用它。");
  });
  renameButton.addEventListener("click", () => {
    runSettingsAction(() => putSettings({ label: getLabel() }), "正在保存名称…", "已保存地点名称。");
  });
  clearButton.addEventListener("click", () => {
    runSettingsAction(() => apiFetch(settingsUrl, { method: "DELETE" }), "正在关闭天气…", "已停止显示天气。");
  });
  document.addEventListener("keyi-auth-change", () => {
    if (authState.authenticated) {
      if (weatherTab.classList.contains("active")) loadSettings();
    } else {
      sessionRevision += 1;
      setSettingsBusy(false);
      showSettings(null);
      settingsMessage.textContent = "";
    }
  });

  window.addEventListener("hashchange", refreshWeather);
  document.addEventListener("visibilitychange", refreshWeather);
  setInterval(refreshWeather, 15 * 60 * 1000);
  refreshWeather();
})();
