const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');

const host = '127.0.0.1';
const port = 3217;
const origin = `http://${host}:${port}`;
const stateDir = path.resolve(__dirname, '../../data/qq-music-local');
const loadQQPackage = createRequire(path.join(stateDir, 'package.json'));
const keyFile = path.join(stateDir, 'local-key');
const tokenFile = path.join(stateDir, 'local-session.enc');
if (!fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(32), { flag: 'wx', mode: 0o600 });
const secret = fs.readFileSync(keyFile);
process.env.NODE_ENV = 'test'; // Load the vendor's Koa app without its default all-interface listener.
process.env.QQ_SESSION_SECRET = secret.toString('hex');
process.env.QQ_AUTH_SESSION_PATH = path.join(stateDir, 'provider-sessions.enc');
process.env.QQ_AUTH_STATE_PATH = path.join(stateDir, 'device.json');
process.env.LOG_LEVEL = 'silent';
const provider = loadQQPackage('@yakult-green-tea/qq-music-api').default.callback();
const internalKey = crypto.randomBytes(32).toString('hex');
const bridgeProof = crypto.createHmac('sha256', secret).update('keyi-qq-music-bridge-v1').digest();

function readSession() {
  if (!fs.existsSync(tokenFile)) return '';
  const stored = fs.readFileSync(tokenFile);
  const cipher = crypto.createDecipheriv('aes-256-gcm', secret, stored.subarray(0, 12));
  cipher.setAuthTag(stored.subarray(12, 28));
  return Buffer.concat([cipher.update(stored.subarray(28)), cipher.final()]).toString();
}

function saveSession(token) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', secret, nonce);
  const data = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const staged = `${tokenFile}.tmp`;
  fs.writeFileSync(staged, Buffer.concat([nonce, cipher.getAuthTag(), data]), { mode: 0o600 });
  fs.renameSync(staged, tokenFile);
}

async function callProvider(endpoint, token) {
  const headers = { 'x-local-forward': internalKey };
  if (token) headers['x-qq-session'] = token;
  const response = await fetch(`${origin}${endpoint}`, { headers, signal: AbortSignal.timeout(18_000) });
  return { status: response.status, body: await response.json() };
}

let session = readSession();
let pending;
let state = session ? 'checking' : 'idle';
let failure = '';
let scanTask;
let pollTask;

async function startScan() {
  if (pending) return;
  failure = '';
  const { body: started } = await callProvider('/login/qr/key?channel=qqmusic');
  if (started.code !== 200 || !started.data?.unikey) throw new Error(started.data?.failureReason || started.message || '二维码标识生成失败');
  const key = encodeURIComponent(started.data.unikey);
  const { body: generated } = await callProvider(`/login/qr/create?key=${key}`);
  const image = generated.data?.qrimg;
  if (generated.code !== 200 || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image || '')) throw new Error('未收到可显示的二维码');
  pending = { key, image };
  state = 'waiting';
}

async function pollScan() {
  if (!pending) return;
  const { body } = await callProvider(`/login/qr/check?key=${pending.key}`);
  switch (body.code) {
    case 801: state = 'waiting'; break;
    case 802: state = 'scanned'; break;
    case 803: {
      const token = [body.cookie, body.data?.cookie].find((value) => typeof value === 'string')?.match(/(?:^|;\s*)qqmusic_session=([^;\s]+)/)?.[1];
      if (!token) throw new Error('扫码已确认，但服务未返回会话');
      saveSession(token);
      session = token;
      pending = undefined;
      state = 'connected';
      break;
    }
    default:
      pending = undefined;
      state = 'expired';
      failure = body.data?.failureHint || body.data?.failureReason || '';
  }
}

function reportError(error) {
  state = 'error';
  failure = error.message;
}

function status(response) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify({ state, failure, image: pending?.image }));
}

async function servePlayback(mid, request, response) {
  const proof = request.headers['x-keyi-qq-bridge'];
  if (typeof proof !== 'string' || !/^[a-f0-9]{64}$/.test(proof) ||
      !crypto.timingSafeEqual(Buffer.from(proof, 'hex'), bridgeProof)) {
    response.writeHead(403).end();
    return;
  }
  if (!session) {
    response.writeHead(401).end();
    return;
  }
  try {
    const endpoint = `/getMusicPlay/${mid}?quality=128`;
    for (const [source, resultStatus] of [[endpoint, 'ready'], [`${endpoint}&preview=1`, 'preview']]) {
      const result = await callProvider(source, session);
      if (result.status === 401) {
        if (!pending) state = 'expired';
        response.writeHead(401).end();
        return;
      }
      const item = result.body.data?.playUrl?.[mid];
      if (!item?.url) continue;
      const media = new URL(item.url);
      if (!['http:', 'https:'].includes(media.protocol) || media.username || media.password || media.port || !media.hostname.endsWith('.qq.com')) continue;
      media.protocol = 'https:';
      const status = item.source?.kind === 'preview' || item.trial?.durationMs ? 'preview' : resultStatus;
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.end(JSON.stringify({ status, url: media.href }));
      return;
    }
    response.writeHead(404).end();
  } catch {
    response.writeHead(502).end();
  }
}

const server = http.createServer(async (request, response) => {
  if (request.headers.host !== `${host}:${port}` || (request.headers.origin && request.headers.origin !== origin)) {
    response.writeHead(403).end();
    return;
  }
  if (request.headers['x-local-forward'] === internalKey) {
    return provider(request, response);
  }
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'self'; frame-ancestors 'none'");
  const track = /^\/playback\/([A-Za-z0-9]{12,20})$/.exec(request.url);
  if (request.method === 'GET' && track) {
    await servePlayback(track[1], request, response);
    return;
  }
  const assets = { '/': ['scan.html', 'text/html'], '/scan.js': ['scan.js', 'text/javascript'], '/scan.css': ['scan.css', 'text/css'] };
  if (request.method === 'GET' && Object.hasOwn(assets, request.url)) {
    const [file, mime] = assets[request.url];
    response.setHeader('Content-Type', `${mime}; charset=utf-8`);
    response.end(fs.readFileSync(path.join(__dirname, file)));
  } else if (request.method === 'POST' && request.url === '/scan' && request.headers.origin === origin) {
    scanTask ||= startScan().catch(reportError).finally(() => { scanTask = undefined; });
    await scanTask;
    status(response);
  } else if (request.method === 'GET' && request.url === '/status') {
    status(response);
  } else {
    response.writeHead(404).end();
  }
});

server.listen(port, host, async () => {
  console.log(`QQ Music local test: ${origin}/`);
  if (session) {
    try {
      const result = await callProvider('/login/status', session);
      state = result.status === 200 && result.body.data?.profile ? 'connected' : 'expired';
    } catch (error) { reportError(error); }
  }
});
setInterval(() => {
  if (!pending || pollTask) return;
  pollTask = pollScan().catch((error) => {
    pending = undefined;
    reportError(error);
  }).finally(() => { pollTask = undefined; });
}, 1600).unref();
