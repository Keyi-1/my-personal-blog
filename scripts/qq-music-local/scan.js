const labels = {
  idle: '等待生成二维码', checking: '正在检查会话…', waiting: '等待扫码', scanned: '已扫码，请在手机上确认',
  connected: '已连接，登录会话已加密保存', expired: '已过期，可重新扫码', error: '连接失败'
};
const status = document.getElementById('status');
const qr = document.getElementById('qr');
const button = document.getElementById('scan');

async function readStatus(route = '/status', method = 'GET') {
  const data = await fetch(route, { method }).then(response => response.json());
  status.textContent = [labels[data.state], data.failure].filter(Boolean).join('。');
  qr.hidden = !data.image;
  if (data.image && qr.src !== data.image) qr.src = data.image;
  if (!data.image) qr.removeAttribute('src');
  return data.state;
}

async function scan() {
  button.disabled = true;
  status.textContent = '正在生成二维码…';
  try { await readStatus('/scan', 'POST'); }
  catch { status.textContent = '本地服务无法生成二维码'; }
  finally { button.disabled = false; }
}

button.addEventListener('click', scan);
readStatus().then(state => { if (state === 'idle') return scan(); }).catch(() => { status.textContent = '本地服务暂不可用'; });
setInterval(() => {
  if (!button.disabled) readStatus().catch(() => { status.textContent = '本地服务暂不可用'; });
}, 1600);
