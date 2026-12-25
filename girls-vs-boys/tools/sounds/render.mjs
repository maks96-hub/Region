// Собирает public/sounds/*.mp3 из рецептов recipes.ts. Нужны Playwright (браузер Chromium) и ffmpeg:
//   node tools/sounds/render.mjs            — все звуки
//   node tools/sounds/render.mjs boom go    — только названные
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..'), out = join(root, 'public/sounds'), only = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(out, { recursive: true });
const server = await createServer({ root, logLevel: 'error', server: { port: 5199, strictPort: true, proxy: {} } }); await server.listen();
const browser = await chromium.launch(), page = await browser.newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.goto('http://localhost:5199/README.md');
const names = await page.evaluate(async () => { const m = await import('/src/audio/names.ts'); return { fx: Object.keys(m.EFFECTS), loops: Object.keys(m.LOOPS) }; });
let failed = 0;
for (const [name, loop] of [...names.fx.map((n) => [n, false]), ...names.loops.map((n) => [n, true])]) {
  if (only.length && !only.includes(name)) continue;
  const r = await page.evaluate(async ([name, loop]) => {
    const R = await import('/tools/sounds/recipes.ts'), N = await import('/src/audio/names.ts'), SR = R.SR;
    const L = loop ? Math.round(N.LOOPS[name].length * SR) : 0, n = loop ? L * 2 : Math.ceil(R.RECIPES[name][0] * SR), c = new OfflineAudioContext(2, n, SR);
    (loop ? R.LOOP_RECIPES[name] : R.RECIPES[name][1])(c); const b = await c.startRendering(), total = loop ? L + Math.round(N.LOOP_EXTRA * SR) : n, ch = [0, 1].map((k) => {
      const x = b.getChannelData(k); if (!loop) return x.slice();
      // второй круг, его конец плавно переходит в хвост первого: дальше в файле снова идёт начало круга
      const y = new Float32Array(total), X = Math.round(0.03 * SR); for (let i = 0; i < total; i++) { const j = i % L; let v = x[L + j]; if (j >= L - X) { const q = (j - (L - X)) / X; v = v * (1 - q) + x[j] * q; } y[i] = v; } return y;
    });
    let raw = 0; for (const x of ch) for (const v of x) raw = Math.max(raw, Math.abs(v)); const k = (loop ? N.LOOPS[name] : N.EFFECTS[name]).peak / raw, tail = loop ? 0 : Math.floor(0.03 * SR), pcm = new Int16Array(total * 2);
    for (let i = 0; i < total; i++) for (let q = 0; q < 2; q++) pcm[i * 2 + q] = Math.round(Math.max(-1, Math.min(1, ch[q][i] * k * (tail && i > total - tail ? (total - i) / tail : 1))) * 32767);
    let s = ''; const bytes = new Uint8Array(pcm.buffer); for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { raw, pcm: btoa(s) };
  }, [name, loop]);
  const file = join(out, `${name}.mp3`), f = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', ...(loop ? ['-b:a', '112k'] : ['-q:a', '4']), file], { input: Buffer.from(r.pcm, 'base64') });
  if (f.status !== 0) { failed++; console.error(name, String(f.stderr)); } else console.log(name.padEnd(12), 'пик до выравнивания', r.raw.toFixed(2));
}
await browser.close(); await server.close(); process.exit(failed ? 1 : 0);
