import express from "express";
import { db } from "../db.js";
import { validateWeatherSettings } from "./validation.js";
import { requireAdmin, requireCsrf, sameOrigin } from "../auth/middleware.js";

const router = express.Router();
const guard = [requireAdmin, requireCsrf, sameOrigin];
const readSettings = db.prepare("SELECT label, latitude, longitude FROM weather_settings WHERE id = 1");
const saveSettings = db.prepare(`INSERT INTO weather_settings (id, label, latitude, longitude) VALUES (1, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET label = excluded.label, latitude = excluded.latitude, longitude = excluded.longitude`);
const clearSettings = db.prepare("DELETE FROM weather_settings WHERE id = 1");
const refreshInterval = 15 * 60 * 1000;
const maxWeatherAge = 2 * 60 * 60 * 1000;
let weatherCache;

async function getOpenMeteo(baseUrl, parameters) {
  const url = new URL(baseUrl);
  url.search = new URLSearchParams(parameters).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(4500), redirect: "error" });
  if (!response.ok) throw new Error("Open-Meteo request failed");
  return response.json();
}

async function fetchWeather({ latitude, longitude }) {
  const data = await getOpenMeteo("https://api.open-meteo.com/v1/forecast", {
    latitude,
    longitude,
    daily: "sunrise,sunset",
    forecast_days: 1,
    timezone: "auto",
    timeformat: "unixtime",
    current: "temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m"
  });
  const { temperature_2m: temperature, weather_code: code, relative_humidity_2m: humidity, wind_speed_10m: windSpeed } = data.current || {};
  if (![temperature, code, humidity, windSpeed].every(Number.isFinite)) throw new Error("Invalid current weather");
  const sunrise = data.daily?.sunrise?.[0];
  const sunset = data.daily?.sunset?.[0];
  return { temperature, code, humidity, windSpeed, sunrise, sunset };
}

async function currentWeather(settings) {
  const key = `${settings.latitude},${settings.longitude}`;
  if (weatherCache?.key !== key) weatherCache = { key, pending: null, refreshAfter: 0, fetchedAt: 0, current: null };
  const entry = weatherCache;
  if (!entry.pending && Date.now() >= entry.refreshAfter) {
    entry.pending = fetchWeather(settings).then((current) => {
      entry.current = current;
      entry.fetchedAt = Date.now();
      entry.refreshAfter = entry.fetchedAt + refreshInterval;
    }).catch(() => {
      entry.refreshAfter = Date.now() + 60_000;
    }).finally(() => { entry.pending = null; });
  }
  await entry.pending;
  const age = Date.now() - entry.fetchedAt;
  return { current: age < maxWeatherAge ? entry.current : null, stale: Boolean(entry.current && age >= refreshInterval && age < maxWeatherAge) };
}

router.get("/", async (_req, res, next) => {
  try {
    const settings = readSettings.get();
    res.set("Cache-Control", "no-store");
    if (!settings) return res.json({ location: null, current: null });
    const weather = await currentWeather(settings);
    // A setting can change while a weather lookup is pending.
    const latest = readSettings.get();
    if (!latest) return res.json({ location: null, current: null });
    if (latest.latitude !== settings.latitude || latest.longitude !== settings.longitude) {
      return res.json({ location: latest.label, current: null });
    }
    res.json({ location: latest.label, ...weather });
  } catch (error) {
    next(error);
  }
});

router.get("/settings", guard, (_req, res) => {
  res.set("Cache-Control", "no-store").json({ location: readSettings.get()?.label ?? null });
});

router.put("/settings", guard, (req, res) => {
  const { label } = req.body || {};
  if (typeof label !== "string" || !label.trim() || label.trim().length > 60) {
    return res.status(400).json({ error: { message: "请填写 60 个字符以内的公开地点名称" } });
  }
  let { latitude, longitude } = req.body;
  if (latitude === undefined && longitude === undefined) {
    const settings = readSettings.get();
    if (!settings) return res.status(400).json({ error: { message: "请先设置天气地点" } });
    ({ latitude, longitude } = settings);
  }
  let settings;
  try {
    settings = validateWeatherSettings({ label, latitude, longitude });
  } catch (error) {
    return res.status(400).json({ error: { code: error.code, message: error.message } });
  }
  // Store only an approximate point. Public responses omit it entirely.
  saveSettings.run(settings.label, settings.latitude, settings.longitude);
  res.json({ location: settings.label });
});

router.delete("/settings", guard, (_req, res) => {
  clearSettings.run();
  weatherCache = undefined;
  res.json({ location: null });
});

export default router;
