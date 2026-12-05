#!/usr/bin/env node
// npm run check: reads data/wrapped.json and says what the stories will show, what
// looks wrong and what to fix. It also lists every piece of your own text that ends
// up on screen, so you can check it before sharing.
//   node scripts/check-data.mjs [file]   (default data/wrapped.json)
import { join, basename } from 'node:path';
import { readFile } from 'node:fs/promises';
import { DATA } from '../collector/lib/util.mjs';
import { say, lang } from '../collector/lib/i18n.mjs';
import { storyList } from '../app/js/stories/index.js';

const file = process.argv[2] || join(DATA, 'wrapped.json');
let d;
try { d = JSON.parse(await readFile(file, 'utf8')); } catch {
  console.error(say(`Нет ${file}: сначала npm run collect.`, `No ${file}: run npm run collect first.`));
  process.exit(1);
}

const warn = [], info = [];
const ok = (s) => console.log(`  ✓ ${s}`);
const n = (x) => Math.round(x || 0).toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU');

console.log(`\nOpenCode Wrapped ${d.meta.year} · ${basename(file)}\n\n${say('Источники', 'Sources')}`);
const src = d.meta.sources || {};
const line = (has, label, fix) => (has ? ok(label) : warn.push(`${label}: ${say('нет', 'missing')}. ${fix}`));
line(src.openCode || src.openChamber, say(`сессии OpenCode и OpenChamber (${n(src.sessions)})`, `OpenCode and OpenChamber sessions (${n(src.sessions)})`), say('Проверь wrapped.config.json → dbPath.', 'Check wrapped.config.json → dbPath.'));
line(src.openChamber, say(`чаты OpenChamber (${d.openChamber?.sessions || 0})`, `OpenChamber chats (${d.openChamber?.sessions || 0})`), say('Это нормально, если OpenChamber не использовался.', 'That is fine if OpenChamber was not used.'));
line(src.tools > 0, say(`вызовы инструментов (${n(src.tools)})`, `tool calls (${n(src.tools)})`), say('Без них часть историй выпадет.', 'Without them some stories drop out.'));

console.log(say('\nКто и где', '\nWho and where'));
const dataLang = d.meta.lang || 'ru';
ok(say(`язык: ${dataLang} (wrapped.config.json → lang, потом npm run collect)`, `language: ${dataLang} (wrapped.config.json → lang, then npm run collect)`));
ok(say(`имя: ${d.user.name} (wrapped.config.json → name)`, `name: ${d.user.name} (wrapped.config.json → name)`));
if (!d.place?.lat && !d.place?.lon) warn.push(say(`Город не определился по часовому поясу ${d.meta.timeZone}: задай wrapped.config.json → city.`, `No city for the time zone ${d.meta.timeZone}: set wrapped.config.json → city.`));
else ok(say(`город: ${d.place.city} (${d.meta.timeZone}); двойник: ${d.twin?.city}`, `city: ${d.place.city} (${d.meta.timeZone}); twin: ${d.twin?.city}`));

console.log(say('\nЦифры', '\nNumbers'));
if (!d.minutes?.total) warn.push(say('Минут с OpenCode: 0. Похоже, данных за год нет.', 'Minutes with OpenCode: 0. It looks like there is no data for the year.'));
else ok(say(`${n(d.minutes.total)} минут, ${d.minutes.activeDays} активных дней, ${n(d.opener?.messages)} сообщений`, `${n(d.minutes.total)} minutes, ${d.minutes.activeDays} active days, ${n(d.opener?.messages)} messages`));
if (d.tokens?.total) ok(say(
  `${d.tokens.total >= 1e9 ? `${(d.tokens.total / 1e9).toFixed(1)} млрд` : `${n(d.tokens.total / 1e6)} млн`} токенов, $${n(d.tokens.apiCostUSD)} по API`,
  `${d.tokens.total >= 1e9 ? `${(d.tokens.total / 1e9).toFixed(1)} billion` : `${n(d.tokens.total / 1e6)} million`} tokens, $${n(d.tokens.apiCostUSD)} at API prices`));
if (d.age?.value) ok(say(`возраст по промптам: ${d.age.value}`, `prompt age: ${d.age.value}`));

console.log(say('\nТемы', '\nTopics'));
const g = d.genres || {};
const share = g.of ? g.classified / g.of : 0;
(share >= 0.7 ? ok : (s) => warn.push(s))(say(
  `разобрано по темам ${Math.floor(share * 100)}% сессий (${g.classified} из ${g.of})${share < 0.7 ? ': допиши слова в collector/build/genres.mjs' : ''}`,
  `${Math.floor(share * 100)}% of sessions sorted into topics (${g.classified} of ${g.of})${share < 0.7 ? ': add keywords to collector/build/genres.mjs' : ''}`));
for (const [i, t] of (g.top || []).entries()) console.log(`    ${i + 1}. ${t.name} (${t.count}): ${t.tracks.slice(0, 3).join(' · ')}`);

console.log(say('\nПроекты', '\nProjects'));
for (const [i, p] of (d.projects?.top || []).entries()) {
  console.log(`    ${i + 1}. ${p.name} (${Math.round(p.share * 100)}%, ${say(`${n(p.prompts)} сообщений, ${n(p.sessions)} сессий`, `${n(p.prompts)} messages, ${n(p.sessions)} sessions`)})${p.path ? `  ${p.path}` : ''}`);
}

console.log(say('\nТексты, которые увидят на экранах', '\nTexts that appear on the screens'));
const BOILER = /(base directory|<[a-z-]+>|implement the following|caveat|system-reminder|\[pasted|```)/i;
const show = (label, s) => {
  console.log(`    ${label}: ${s}`);
  if (BOILER.test(s)) warn.push(say(`${label} «${s.slice(0, 50)}» похоже на служебный текст.`, `${label} “${s.slice(0, 50)}” looks like boilerplate.`));
};
for (const s of d.songs?.top5 || []) show(say('топ-сессия', 'top session'), s.title);
for (const t of d.genres?.top?.[0]?.tracks || []) show(say('пример темы №1', 'example of topic #1'), t);
if (d.words?.mantra) show(say(`фраза года ×${d.words.mantra.n}`, `phrase of the year ×${d.words.mantra.n}`), d.words.mantra.text);
if (d.words?.wordOfYear) show(say('слово года', 'word of the year'), d.words.wordOfYear.word);
if (d.projects?.rest?.length) show(say('ещё проекты', 'more projects'), d.projects.rest.slice(0, 6).join(', '));
if (d.artifacts?.titles?.length) show(say('файлы (бегущие строки)', 'files (scrolling rows)'), d.artifacts.titles.join(' · '));

const stories = storyList(d).map((s) => s.id);
const ALL = ['home', 'intro', 'opener', 'minutes-intro', 'minutes', 'age-intro', 'age', 'genres-intro', 'genres', 'songs-intro', 'countdown-3', 'countdown-2', 'top-song', 'top-songs', 'artists-intro', 'pack', 'top-artists', 'tokens', 'cost', 'usage', 'mantra', 'artifacts', 'lineup', 'twin-intro', 'twin', 'twin-connect', 'outro', 'summary', 'party'];
const skipped = ALL.filter((id) => !stories.includes(id));
console.log(say(`\nЭкранов: ${stories.length}${skipped.length ? ` (выпали из-за нехватки данных: ${skipped.join(', ')})` : ''}`, `\nScreens: ${stories.length}${skipped.length ? ` (dropped for lack of data: ${skipped.join(', ')})` : ''}`));

if (info.length) console.log(`\n${say('К сведению', 'For your information')}\n${info.map((s) => `  · ${s}`).join('\n')}`);
if (warn.length) console.log(`\n${say('Проверь', 'Check')}\n${warn.map((s) => `  ⚠ ${s}`).join('\n')}`);
else console.log(say('\n✓ Явных проблем нет. Дальше: npm run serve.', '\n✓ No obvious problems. Next: npm run serve.'));
console.log('');
