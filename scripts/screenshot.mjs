// Dev helper: screenshots via the Chrome DevTools Protocol, with real waiting so
// story animations finish. Not part of the app.
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { join } from 'node:path';

const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = process.argv[2] || 'C:/Users/vadim/AppData/Local/Temp/opencode/shots';
const stories = (process.argv[3] || 'home,intro,opener,minutes,genres,songs-intro,countdown-3,top-song,pack,tokens,usage,artifacts,lineup,twin,summary').split(',');
const port = 9337;
await mkdir(out, { recursive: true });

const proc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
  `--remote-debugging-port=${port}`, `--user-data-dir=${join(out, '.profile')}`,
  '--window-size=430,932', 'about:blank',
], { stdio: 'ignore' });

const waitPort = async () => {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return r.json(); } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
};
const version = await waitPort();
let seq = 0;
const send = (ws, method, params = {}) => new Promise((res, rej) => {
  const id = ++seq;
  const on = (e) => { const m = JSON.parse(e.data); if (m.id === id) { ws.removeEventListener('message', on); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } };
  ws.addEventListener('message', on);
  ws.send(JSON.stringify({ id, method, params }));
});

const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
await send(ws, 'Page.enable');
await send(ws, 'Runtime.enable');
await send(ws, 'Log.enable');
await send(ws, 'Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 1, mobile: true });
const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
});

for (const id of stories) {
  await send(ws, 'Page.navigate', { url: `http://127.0.0.1:5174/app/?s=${id}&t=${Date.now()}#${id}` });
  await sleep(8500);
  const metrics = await send(ws, 'Runtime.evaluate', {
    expression: `JSON.stringify({ story: document.querySelector('.story')?.dataset.id, fatal: document.querySelector('.fatal')?.textContent })`,
    returnByValue: true,
  });
  console.log(id, metrics.result.value, errors.length ? `ERRORS: ${errors.join(' | ')}` : '');
  errors.length = 0;
  const shot = await send(ws, 'Page.captureScreenshot', { format: 'png' });
  await writeFile(join(out, `${id}.png`), Buffer.from(shot.data, 'base64'));
}
ws.close();
proc.kill();
