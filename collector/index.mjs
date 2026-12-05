#!/usr/bin/env node
// npm run collect — reads OpenCode's local SQLite database, optionally counts git
// commits in the project folders, and writes data/wrapped.json for the app.
// Personal data stays in data/ (git-ignored). Nothing is sent anywhere.
import { join } from 'node:path';
import { collectOpenCode } from './sources/opencode-db.mjs';
import { buildWrapped } from './build/wrapped.mjs';
import { DATA, YEAR, writeJSON, log } from './lib/util.mjs';
import { say } from './lib/i18n.mjs';

const t0 = Date.now();

const step = async (label, fn) => {
  const t = Date.now();
  try {
    const v = await fn();
    log(`${label} ✓ ${((Date.now() - t) / 1000).toFixed(1)}s`);
    return v;
  } catch (e) {
    log(`${label} ✗ ${e.message}`);
    return null;
  }
};

const history = await step('OpenCode database', collectOpenCode);
if (!history) {
  console.error(say(
    'Не удалось прочитать базу OpenCode. Проверь wrapped.config.json → dbPath.',
    'Could not read the OpenCode database. Check wrapped.config.json → dbPath.',
  ));
  process.exit(1);
}
if (!history.prompts) {
  console.error(say(`В базе нет сообщений за ${YEAR}. Проверь год в wrapped.config.json.`, `No messages for ${YEAR} in the database. Check the year in wrapped.config.json.`));
  process.exit(1);
}
log(say(
  `${history.totalSessions} сессий, ${history.prompts} сообщений, ${history.toolCalls} вызовов инструментов`,
  `${history.totalSessions} sessions, ${history.prompts} messages, ${history.toolCalls} tool calls`,
));

const git = null;
const wrapped = buildWrapped({ history, git, config: (await import('./lib/config.mjs')).config });

await writeJSON(join(DATA, 'wrapped.json'), wrapped);
log(say(
  `data/wrapped.json готов за ${((Date.now() - t0) / 1000).toFixed(1)}s (язык: ${wrapped.meta.lang})`,
  `data/wrapped.json written in ${((Date.now() - t0) / 1000).toFixed(1)}s (lang: ${wrapped.meta.lang})`,
));
log(say('Дальше: npm run check, потом npm run serve.', 'Next: npm run check, then npm run serve.'));
