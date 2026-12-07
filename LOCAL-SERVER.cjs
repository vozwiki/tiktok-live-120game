const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createVoiceWorker } = require('./connector/giong-doc.cjs');
const { createTikTokBridge } = require('./connector/tiktok.cjs');

const port = Number(process.env.PORT || 8901);
const host = process.env.HOST || '127.0.0.1';
const bundle = process.env.PROJECT_DOWNLOAD;
const bridge = createTikTokBridge();
const voice = createVoiceWorker(process.env.VIENEU_PYTHON);
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav'
};

function sendFile(filename, response, contentType) {
  const file = fs.createReadStream(filename);
  file.once('error', () => {
    if (response.headersSent) response.destroy();
    else response.writeHead(404).end('Không tìm thấy tệp');
  });
  file.once('open', () => {
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache' });
    file.pipe(response);
  });
  response.on('close', () => file.destroy());
}

async function configureLive(request, response) {
  try {
    const origin = new URL(request.headers.origin);
    if (origin.host !== request.headers.host || !['http:', 'https:'].includes(origin.protocol)) {
      return response.writeHead(403).end();
    }
  } catch {
    return response.writeHead(403).end();
  }
  try {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 256) return response.writeHead(413).end();
    }
    const { username } = JSON.parse(body);
    if (typeof username !== 'string' || !bridge.configure(username)) return response.writeHead(400).end();
    response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
      .end(JSON.stringify(bridge.status()));
  } catch {
    if (!response.destroyed) response.writeHead(400).end();
  }
}

const server = http.createServer((request, response) => {
  if (request.url === '/api/live/config' && request.method === 'POST') return configureLive(request, response);
  if (request.url === '/api/giong-doc' && request.method === 'POST') return voice.handle(request, response);
  if (request.method !== 'GET' && request.method !== 'HEAD') return response.writeHead(405).end();
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
  catch { return response.writeHead(400).end('Yêu cầu không hợp lệ'); }
  if (pathname === '/api/live/status') {
    return response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'
    }).end(JSON.stringify(bridge.status()));
  }
  if (pathname === '/api/live/events') {
    return request.method === 'GET' ? bridge.subscribe(response) : response.writeHead(405).end();
  }
  if (pathname === '/tai-start-local.bat' && bundle) {
    response.setHeader('Content-Disposition', 'attachment; filename="START-LOCAL.bat"');
    return sendFile(path.join(__dirname, 'START-LOCAL.bat'), response, 'application/octet-stream');
  }
  if (pathname === '/tai-du-an.zip' && bundle && fs.existsSync(bundle)) {
    response.setHeader('Content-Length', fs.statSync(bundle).size);
    response.setHeader('Content-Disposition', 'attachment; filename="TikTok-LIVE-Games-VI-VieNeu.zip"');
    return sendFile(bundle, response, 'application/zip');
  }

  // Expose only application assets and documentation.
  if (pathname !== '/' && pathname !== '/index.html' && pathname !== '/phat-truc-tiep.html' && pathname !== '/README.md' &&
      !/^\/(?:engine|games|docs|previews|voices)\//.test(pathname)) {
    return response.writeHead(404).end('Không tìm thấy trang');
  }
  if (pathname.split('/').some(part => part.startsWith('.')) || /[\\\0]/.test(pathname)) {
    return response.writeHead(404).end('Không tìm thấy trang');
  }
  const filename = path.join(__dirname, pathname.endsWith('/') ? pathname + 'index.html' : pathname);
  const contentType = types[path.extname(filename).toLowerCase()];
  if (!contentType) return response.writeHead(404).end('Không tìm thấy tệp');
  if (pathname.startsWith('/games/') && contentType.startsWith('text/html')) {
    // Games load only local scripts. Some original scene effects compile
    // their own static expressions, so retain eval for those effects.
    response.setHeader('Content-Security-Policy', "script-src 'self' 'unsafe-eval'; object-src 'none'; base-uri 'none'; form-action 'none'");
  }
  sendFile(filename, response, contentType);
});
server.listen(port, host, () => {
  const url = 'http://' + host + ':' + server.address().port + '/';
  console.log('TikTok LIVE Games đang chạy tại ' + url);
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    const browser = spawn('explorer.exe', [url], { stdio: 'ignore', windowsHide: true });
    browser.on('error', () => console.log('Mở địa chỉ trên trong trình duyệt.'));
    browser.unref();
  }
  bridge.start();
});
server.on('error', error => {
  bridge.stop();
  console.error('Không thể khởi động máy chủ (' + error.code + ').');
  process.exitCode = 1;
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => { voice.stop(); bridge.stop(); server.close(); });
}
