const { setTimeout: delay } = require('node:timers/promises');

function positiveInteger(value, fallback = 1) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

function avatarUrl(user) {
  const image = user.profilePictureUrl || user.avatarThumb?.urlList?.[0] || user.avatarMedium?.urlList?.[0] || user.avatarLarge?.urlList?.[0];
  try {
    const url = new URL(image);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function mapTikTokEvent(type, data) {
  const user = data.user;
  const identity = user?.displayId || user?.uniqueId || user?.nickname || user?.id;
  if (!identity) return null;
  // Existing games key their scores by name. Keep identities stable and avoid
  // object prototype names used as map keys by older games.
  const handle = String(identity).slice(0, 80);
  const name = Object.hasOwn(Object.prototype, handle) ? '@' + handle : handle;
  const event = { type, viewer: { name, photoUrl: avatarUrl(user) } };
  if (type === 'comment') {
    const text = data.content ?? data.comment;
    if (typeof text !== 'string' || !text.trim()) return null;
    event.text = text.slice(0, 500);
  }
  if (type === 'like') event.count = positiveInteger(data.count ?? data.likeCount);
  if (type === 'gift') {
    const giftType = Number(data.gift?.type ?? data.giftDetails?.giftType ?? data.giftType);
    const streak = giftType === 1 || data.gift?.combo === true;
    if (streak && Number(data.repeatEnd) !== 1) return null;
    const value = positiveInteger(data.gift?.diamondCount || data.giftDetails?.diamondCount ||
      data.extendedGiftInfo?.diamondCount || data.diamondCount, 0);
    if (!value) return null;
    event.coins = positiveInteger(value * positiveInteger(data.repeatCount), 0);
    if (!event.coins) return null;
  }
  return event;
}

function createTikTokBridge(env = process.env, load = () => import('tiktok-live-connector')) {
  let user = (env.TIKTOK_USERNAME || '').trim().replace(/^@/, '');
  const valid = name => /^[A-Za-z0-9._]{1,32}$/.test(name);
  const signApiKey = env.TIKTOK_SIGN_API_KEY?.trim();
  const clients = new Set();
  const seen = new Map();
  const streams = [
    ['CHAT', 'comment'], ['LIKE', 'like'], ['GIFT', 'gift'],
    ['FOLLOW', 'follow'], ['SHARE', 'share'], ['MEMBER', 'join']
  ];
  let state = user ? 'connecting' : 'disabled';
  let controller = new AbortController();

  function status() { return { enabled: Boolean(user), state, user: valid(user) ? user : '' }; }
  function write(client, channel, data) {
    if (client.writableLength > 128 * 1024) client.destroy();
    else client.write('event: ' + channel + '\ndata: ' + JSON.stringify(data) + '\n\n');
  }
  function broadcast(channel, data) {
    for (const client of clients) write(client, channel, data);
  }
  function setState(next) {
    state = next;
    broadcast('status', status());
  }
  function publish(type, raw) {
    const event = mapTikTokEvent(type, raw);
    if (!event) return;
    const id = raw.common?.msgId || raw.msgId;
    if (id && String(id) !== '0') {
      const key = type + ':' + (raw.common?.roomId || '') + ':' + id;
      if (seen.has(key)) return;
      seen.set(key, true);
      if (seen.size > 5000) seen.delete(seen.keys().next().value);
    }
    broadcast('tiktok', event);
  }

  async function start() {
    const { signal } = controller;
    const account = user;
    if (!account) return;
    if (!valid(account)) { setState('invalid'); return; }
    let sdk;
    try { sdk = await load(); }
    catch { if (!signal.aborted) setState('missing'); return; }

    let waitMs = 3000;
    while (!signal.aborted) {
      let connection;
      let wasLive = false;
      let nextState = 'waiting';
      try {
        connection = new sdk.TikTokLiveConnection(account, {
          signApiKey, processInitialData: false
        });
        for (const [key, type] of streams) {
          connection.on(sdk.WebcastEvent[key], data => { if (!signal.aborted) publish(type, data); });
        }
        let finish;
        const done = new Promise(resolve => { finish = resolve; });
        signal.addEventListener('abort', finish, { once: true });
        try {
          connection.once(sdk.ControlEvent.DISCONNECTED, finish);
          connection.once(sdk.WebcastEvent.STREAM_END, finish);
          connection.on(sdk.ControlEvent.ERROR, () => {});
          await Promise.race([connection.connect(), done]);
          if (!signal.aborted && connection.isConnected) {
            wasLive = true;
            setState('live');
            await done;
          }
        } finally {
          signal.removeEventListener('abort', finish);
        }
      } catch (error) {
        // Report fixed states. SDK errors can contain signed URLs.
        if (error instanceof sdk.UserOfflineError) nextState = 'offline';
        if (error instanceof sdk.SignAPIError) nextState = 'signing';
        if (error instanceof sdk.SignatureRateLimitError) nextState = 'limited';
      } finally {
        try { await connection?.disconnect(); } catch {}
      }
      if (signal.aborted) break;
      setState(nextState);
      if (wasLive) waitMs = 3000;
      if (nextState === 'limited') waitMs = 60000;
      try { await delay(waitMs, undefined, { signal }); }
      catch { break; }
      waitMs = Math.min(waitMs * 2, 60000);
      if (!signal.aborted) setState('connecting');
    }
  }

  function subscribe(response) {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no'
    });
    clients.add(response);
    write(response, 'status', status());
    response.on('close', () => clients.delete(response));
  }

  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (client.writableLength > 128 * 1024) client.destroy();
      else client.write(': nhịp kết nối\n\n');
    }
  }, 15000).unref();

  function configure(name) {
    const next = name.trim().replace(/^@/, '');
    if (next && !valid(next)) return false;
    controller.abort();
    controller = new AbortController();
    user = next;
    seen.clear();
    setState(user ? 'connecting' : 'disabled');
    void start();
    return true;
  }

  function stop() {
    controller.abort();
    clearInterval(heartbeat);
    for (const client of clients) client.end();
  }

  return { start, stop, status, subscribe, configure };
}

module.exports = { createTikTokBridge, mapTikTokEvent };
