/**
 * Маленький сервер игры:
 *  — раздаёт собранную игру из dist;
 *  — связывает окно игры с панелью управления, даже если они в разных программах (OBS и браузер);
 *  — по просьбе панели подключается к эфиру через tiktok-live-connector (неофициальная библиотека);
 *  — принимает подарки от внешних программ: POST /api/gift.
 * Подарков он не выдумывает: пересылает только то, что действительно пришло.
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLink } from './tiktok.mjs';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.env.PORT) || 8788;
// По умолчанию сервер виден только с этого компьютера. HOST=0.0.0.0 откроет его для телефона в той же сети
const HOST = process.env.HOST || '127.0.0.1';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

// ——— HTTP ———
/** Чужие сайты, открытые в том же браузере, не должны дотянуться до игры */
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
function ours(req) {
  if (!process.env.HOST && !LOCAL.test(req.headers.host ?? '')) return false;
  if (!req.headers.origin) return true;
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}
function json(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}
const readBody = (req, limit = 200_000) => new Promise((ok, bad) => {
  const parts = []; let n = 0;
  req.on('data', (c) => { n += c.length; if (n > limit) { bad(new Error('Слишком большой запрос')); req.destroy(); } else parts.push(c); });
  req.on('end', () => { try { ok(JSON.parse(Buffer.concat(parts).toString('utf8') || '{}')); } catch { bad(new Error('Тело запроса — не JSON')); } });
  req.on('error', bad);
});

async function api(req, res, path) {
  if (path === '/api/health') return json(res, 200, { app: 'girls-vs-boys', ok: true, tiktok: link.status });
  if (!ours(req)) return json(res, 403, { error: 'Запрос с чужого сайта' });
  if (path === '/api/gift' && req.method === 'POST') {
    const data = await readBody(req), list = (Array.isArray(data) ? data : [data]).slice(0, 500);
    if (!count('game')) return json(res, 503, { error: 'Игра не открыта, подарок не засчитан', games: 0 });
    for (const g of list) cast({ t: 'gift', via: 'webhook', data: g }, 'game');
    return json(res, 200, { ok: true, games: count('game'), gifts: list.length });
  }
  return json(res, 404, { error: 'Нет такого адреса' });
}

async function file(res, path) {
  let p = normalize(join(DIST, decodeURIComponent(path)));
  if (p !== DIST && !p.startsWith(DIST + sep)) { res.writeHead(403).end(); return; }
  try { if ((await stat(p)).isDirectory()) p = join(p, 'index.html'); await stat(p); }
  catch { if (extname(p)) { res.writeHead(404).end(); return; } p = join(DIST, 'index.html'); }
  try { await stat(p); } catch {
    res.writeHead(503, { 'content-type': MIME['.html'] }).end('<meta charset="utf-8"><p style="font:18px sans-serif;margin:3rem">Игра ещё не собрана. Выполните в папке проекта команду <b>npm run build</b> и обновите страницу.');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream', 'cache-control': p.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff' });
  createReadStream(p).pipe(res);
}

const http = createServer((req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  Promise.resolve(path.startsWith('/api/') ? api(req, res, path) : file(res, path))
    .catch((e) => { if (!res.headersSent) json(res, 400, { error: e.message }); else res.end(); });
});

// ——— связь окон ———
const wss = new WebSocketServer({ noServer: true, maxPayload: 2_000_000 });
http.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/ws' || !ours(req)) { sock.destroy(); return; }
  wss.handleUpgrade(req, sock, head, (ws) => { ws.role = u.searchParams.get('role') === 'panel' ? 'panel' : 'game'; wss.emit('connection', ws); });
});
const count = (role) => [...wss.clients].filter((c) => c.role === role && c.readyState === 1).length;
let seq = 0;
// bigint приходит из TikTok в числовых идентификаторах — в JSON он уходит строкой
const pack = (m) => JSON.stringify({ id: `srv-${Date.now().toString(36)}-${++seq}`, ...m }, (_k, v) => (typeof v === 'bigint' ? v.toString() : v));
function cast(m, role) { const s = pack(m); for (const c of wss.clients) if (c.readyState === 1 && (!role || c.role === role)) c.send(s); }

const link = new TikTokLink({
  onGift: (data) => cast({ t: 'gift', via: 'bridge', data }, 'game'),
  onStatus: (status, detail) => { console.log(`TikTok: ${detail}`); cast({ t: 'tiktok-status', status, detail }, 'game'); },
});

wss.on('connection', (ws) => {
  ws.alive = true; ws.on('pong', () => (ws.alive = true)); ws.on('error', () => {});
  if (ws.role === 'game' && link.status !== 'off') ws.send(pack({ t: 'tiktok-status', status: link.status, detail: link.detail }));
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw.toString()); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'tiktok') { if (ws.role !== 'game') return; if (m.action === 'connect') void link.connect(String(m.username ?? '')); else link.disconnect(); return; }
    if (m.t === 'gift' || m.t === 'tiktok-status') return; // такие сообщения вправе рассылать только сам сервер
    // команды идут игре, состояние — панелям
    const s = JSON.stringify(m), to = ws.role === 'game' ? 'panel' : 'game';
    for (const c of wss.clients) if (c !== ws && c.role === to && c.readyState === 1) c.send(s);
  });
  ws.on('close', () => { if (!count('game')) link.idle(); });
});
setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); } }, 30_000).unref();

http.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Порт ${PORT} занят. Закройте другую копию игры или запустите с другим портом: PORT=8790 npm start` : e.message); process.exit(1); });
http.listen(PORT, HOST, () => { const a = `http://localhost:${PORT}`; console.log(`\n  GIRLS VS BOYS запущена\n\n  Игра с панелью:     ${a}/\n  Для OBS:            ${a}/?obs=1\n  Панель отдельно:    ${a}/?panel=1\n\n  Остановить: Ctrl+C\n`); });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { link.disconnect(); process.exit(0); });
