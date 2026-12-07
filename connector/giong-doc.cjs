const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const path = require('node:path');

function createVoiceWorker(python) {
  let process;
  let pending;
  function close() {
    process?.kill();
    process = undefined;
  }
  function finish(code, body) {
    if (!pending) return;
    const { response, timeout } = pending;
    pending = undefined;
    clearTimeout(timeout);
    if (response.destroyed) return;
    response.writeHead(code, {
      'Content-Type': code === 200 ? 'audio/wav' : 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store'
    }).end(body);
  }
  function start() {
    const worker = spawn(python, ['-u', path.join(__dirname, 'giong-doc.py')], {
      stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true
    });
    process = worker;
    createInterface({ input: worker.stdout }).on('line', line => {
      if (process !== worker) return;
      try {
        const result = JSON.parse(line);
        if (result.wav) finish(200, Buffer.from(result.wav, 'base64'));
        else if (result.error) finish(500, 'Giọng đọc chưa dựng được câu này.');
      } catch {
        // Một số phiên bản VieNeu ghi thông báo tải mô hình ra đầu ra chuẩn.
      }
    });
    const failed = () => {
      if (process !== worker) return;
      process = undefined;
      finish(503, 'Chưa khởi động được VieNeu.');
    };
    worker.on('error', failed);
    worker.on('exit', failed);
    worker.stdin.on('error', failed);
  }

  async function handle(request, response) {
    if (!python) return response.writeHead(204).end();
    try {
      if (new URL(request.headers.origin).host !== request.headers.host) return response.writeHead(403).end();
    } catch {
      return response.writeHead(403).end();
    }
    if (pending) return response.writeHead(429).end();
    let input = '';
    try {
      for await (const chunk of request) {
        input += chunk;
        if (input.length > 2400) return response.writeHead(413).end();
      }
      const { text } = JSON.parse(input);
      if (typeof text !== 'string' || !text.trim() || text.length > 450) return response.writeHead(400).end();
      if (pending) return response.writeHead(429).end();
      if (!process) start();
      const timeout = setTimeout(() => {
        finish(504, 'VieNeu mất quá nhiều thời gian.');
        close();
      }, 90000);
      pending = { response, timeout };
      process.stdin.write(JSON.stringify({ text }) + '\n');
    } catch {
      if (!response.headersSent && !response.destroyed) response.writeHead(400).end();
    }
  }
  function stop() {
    finish(503, 'Máy chủ giọng đọc đã dừng.');
    close();
  }
  return { handle, stop };
}

module.exports = { createVoiceWorker };
