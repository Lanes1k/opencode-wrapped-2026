// OpenCode and OpenChamber data, read from OpenCode's SQLite database
// (~/.local/share/opencode/opencode.db). No files are modified.
//
// One row per session (session_v2), one per message (session_message) and one per
// tool call (session_part). That is everything the Wrapped needs: prompts, tokens,
// cost, models, tools, files written, and the sessions and projects themselves.
import { DatabaseSync } from 'node:sqlite';
import { basename } from 'node:path';
import { config, isHiddenProject, renamedProject } from '../lib/config.mjs';
import { HOME, YEAR, bump, top } from '../lib/util.mjs';
import { T } from '../lib/i18n.mjs';

const DAY = 86_400_000;
const yearStart = new Date(YEAR, 0, 1).getTime();
const yearEnd = new Date(YEAR + 1, 0, 1).getTime();

// Function words and filler that would otherwise win "word of the year". Includes
// both languages and the words coding prompts repeat.
const STOP = new Set(`
и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему
теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они тут
где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет г тогда кто этот того потому этого какой
совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец два об другой хоть после
над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя
такой им более всегда конечно всю между это эту эти этих тебе твой твои всё ещё также либо нужно нужен нужна типо типа просто давай
очень можешь сделай сделать будут какие какой какая какое каждый каждую который которые которая которое чтоб сам сама него нему
нужно нужна нужны надо теперь сейчас тогда потом тут здесь туда сюда вообще точно можно нельзя давай надо пусть даже если чтобы
the a an and or of to in is it for on with this that be are as at by from i you we me my your can do not but if so what it's its
was have has just please also like image pasted text lines https http www com png jpg
all any about above after again against am because been before being below between both cannot could did does doing down during
each few further had having he here here's hers herself him himself his how into itself let let's more most myself nor now off once
only other ought our ours ourselves out over own same she should some such than their theirs them themselves then there these
they those through too under until up very were when where which while who whom why will would yours yourself yourselves
one two get got make made need needs want wants use using used can't cant don't doesn't didn't isn't aren't wasn't weren't won't
shouldn't hasn't haven't hadn't ain't ll ve re still even much many well way back see look think know sure really maybe thing
things something anything everything nothing okay ok yes thanks thank hey hello add show give take put tell try keep new going
file files code project folder directory line lines step steps run running make sure use using need want please now right good
also just like one way thing done works working change changes check test tests error errors problem fix build create update
`.split(/\s+/).filter(Boolean));

const POLITE = /(спасиб|благодар|thank|thx|пожалуйста)/i;
const SORRY = /(извини|прости|sorry)/i;

const clean = (t = '') => String(t)
  .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/<[^>]{1,120}>/g, ' ')
  .replace(/\[(Pasted text|Image|Pasted image|image-\d+)[^\]]*\]/gi, ' ')
  .replace(/https?:\/\/\S+/g, ' ')
  .replace(/['"]?(~|\/Users|\/private|\/tmp|\.)?\/[^\s'"]+['"]?/g, ' ')
  .replace(/['"]?([A-Za-z]:|%\w+%)\\[^\s'"]*['"]?/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

/** Text a person typed, not harness context or a pasted file. */
const isHumanText = (t) => {
  const s = String(t || '');
  if (!s.trim()) return false;
  if (/^</.test(s.trim())) return false;
  if (/Runtime scope note|Operating Policy|Workspace (operating|content) policy|You are an AI agent|system-reminder|Base directory for this skill|Environment:|Here is some useful information/i.test(s)) return false;
  if (s.length > 4_000) return false; // pasted file, log, or an injected policy block
  return true;
};

const sentences = (t) => String(t).split(/(?<=[.!?…])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length >= 8 && s.length <= 160);
const norm = (s) => s.toLowerCase().replace(/[«»"'`]/g, '').replace(/\s+/g, ' ').replace(/[.!?…]+$/, '');

const GENERIC = /^(untitled folder|untitled|new folder|folder|temp|tmp|test|project|default project|проект по умолчанию)$/i;

/** Display name for a project folder. */
export function projectName(path) {
  if (!path) return T.noFolder;
  const renamed = renamedProject(path);
  if (renamed) return renamed;
  if (String(path).replace(/\\/g, '/') === String(HOME).replace(/\\/g, '/')) return T.homeFolder;
  const base = basename(path);
  if (!GENERIC.test(base)) return renamedProject(null, base) || base;
  return base;
}

/** Sessions opened by OpenChamber run inside ~/.config/openchamber/chats/<date>/<session>. */
export const isChamberDir = (dir = '') => /[\\/]openchamber[\\/]chats[\\/]/i.test(dir) || /[\\/]\.config[\\/]openchamber[\\/]/i.test(dir);

const isScratch = (p = '') => /^\/(private\/)?(var\/folders|tmp)\//.test(p) || /[\\/]scratchpad/.test(p) || /[\\/]Temp[\\/]/.test(p);

const parseJSON = (s, fallback = null) => { try { return JSON.parse(s); } catch { return fallback; } };
const modelKey = (m) => (m ? `${m.providerID || '?'}/${m.id || '?'}` : 'unknown');
const modelName = (m) => (m ? String(m.id || m).replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim() : 'unknown');

/** A short title from a first prompt when the session has no title. */
function titleFromPrompt(text = '') {
  const parts = text.split(/(?<=[.!?…])\s+/).map((s) => s.trim()).filter(Boolean);
  let t = (parts[0] || text).replace(/^[,.\s-]+|[.!…\s]+$/g, '').replace(T.greeting, '');
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length > 56) t = `${t.slice(0, 54).replace(/\s+\S*$/, '')}…`;
  return t || T.untitled;
}

function openDB() {
  try {
    return new DatabaseSync(config.dbPath, { readOnly: true });
  } catch (e) {
    throw new Error(`OpenCode database not found at ${config.dbPath} (${e.message}). Set dbPath in wrapped.config.json.`);
  }
}

export function collectOpenCode() {
  const db = openDB();
  const q = (sql, ...a) => db.prepare(sql).all(...a);

  const rows = q(`select id, project_id, parent_id, title, directory, cost,
      tokens_input, tokens_output, tokens_reasoning, tokens_cache_read, tokens_cache_write,
      agent, model, time_created, time_updated
    from session_v2`);

  const sessions = new Map();
  for (const r of rows) {
    const inYear = (r.time_created >= yearStart && r.time_created < yearEnd)
      || (r.time_updated >= yearStart && r.time_updated < yearEnd);
    if (!inYear) continue;
    const chamber = isChamberDir(r.directory);
    const projectKey = chamber ? '__openchamber__' : (r.directory || 'unknown');
    const project = chamber ? T.openChamber : projectName(r.directory);
    const model = parseJSON(r.model);
    sessions.set(r.id, {
      id: r.id,
      title: r.title || '',
      directory: r.directory || '',
      projectKey,
      project,
      source: chamber ? 'web' : 'code',
      chamber,
      sub: !!r.parent_id,
      agent: r.agent || null,
      model,
      start: r.time_created,
      end: r.time_updated,
      // session totals, used only when the messages carry no numbers
      rowTokens: {
        in: r.tokens_input || 0, out: r.tokens_output || 0, reasoning: r.tokens_reasoning || 0,
        cacheRead: r.tokens_cache_read || 0, cacheWrite: r.tokens_cache_write || 0,
      },
      rowCost: r.cost || 0,
      prompts: 0, chars: 0, humanChars: 0, assistantChars: 0, images: 0, pasted: 0,
      polite: 0, sorry: 0, questions: 0,
      times: [], texts: [], firstText: '',
      tokensByModel: {}, cost: 0,
      toolCalls: 0, tools: {}, shell: 0, edits: 0, writes: 0, reads: 0, executes: 0,
      web: 0, modelSwitches: 0, agentSwitches: 0, compactions: 0,
      files: new Set(), written: new Set(), commands: {},
    });
  }

  // ---- messages ---------------------------------------------------------------
  const words = {};
  const phraseCount = new Map();
  const minuteOfDay = Array(1440).fill(0);
  const slash = {};
  let images = 0, polite = 0, sorry = 0, questions = 0, prompts = 0, chars = 0;
  let first = null, last = null, longest = null;

  const messages = q(`select session_id, type, time_created, data
    from session_message order by time_created`);
  for (const m of messages) {
    const s = sessions.get(m.session_id);
    if (!s) continue;
    const d = parseJSON(m.data, {});
    const t = m.time_created;
    s.times.push(t);
    if (t < s.start) s.start = t;
    if (t > s.end) s.end = t;

    if (m.type === 'compaction') { s.compactions++; continue; }
    if (m.type === 'model-switched') { s.modelSwitches++; continue; }
    if (m.type === 'agent-switched') { s.agentSwitches++; continue; }
    if (m.type === 'assistant') {
      s.assistantMessages = (s.assistantMessages || 0) + 1;
      const md = d.model || s.model;
      const key = modelKey(md);
      const tk = (s.tokensByModel[key] ||= { model: md?.id || String(md), provider: md?.providerID || '', in: 0, out: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0, cost: 0 });
      tk.in += d.tokens?.input || 0;
      tk.out += d.tokens?.output || 0;
      tk.reasoning += d.tokens?.reasoning || 0;
      tk.cacheRead += d.tokens?.cache?.read || 0;
      tk.cacheWrite += d.tokens?.cache?.write || 0;
      tk.cost += d.cost || 0;
      s.cost += d.cost || 0;
      continue;
    }
    if (m.type !== 'user') continue;

    const raw = String(d.text || d.metadata?.displayText || '');
    if (!raw.trim()) continue;
    if (raw.startsWith('/')) { bump(slash, raw.split(/\s/)[0]); continue; }
    const text = clean(raw);
    if (!text) continue;
    // injected workspace policy is not something you typed
    if (/Runtime scope note for this workspace|Workspace (operating|content) policy/i.test(text)) continue;

    s.prompts++;
    s.chars += raw.length;
    prompts++;
    chars += raw.length;
    if (POLITE.test(raw)) { s.polite++; polite++; }
    if (SORRY.test(raw)) { s.sorry++; sorry++; }
    if (/\?\s*$/.test(raw)) { s.questions++; questions++; }
    s.images += (d.metadata?.attachments?.length || 0) + (d.files?.length || 0) + (raw.match(/\[image-\d+\]/gi) || []).length;
    images += (d.metadata?.attachments?.length || 0) + (d.files?.length || 0);

    const dt = new Date(t);
    const day = dt.toLocaleDateString('sv');
    minuteOfDay[dt.getHours() * 60 + dt.getMinutes()]++;
    bump(s.daily ||= {}, day);

    const human = isHumanText(text);
    if (human) {
      s.humanChars += text.length;
      if (!s.firstText) s.firstText = text.slice(0, 240);

      const item = { at: t, project: s.project, title: s.title, text: text.slice(0, 240) };
      if (!first || t < first.at) first = item;
      if (!last || t > last.at) last = item;
      if (!longest || raw.length > longest.chars) longest = { ...item, chars: raw.length, text: text.slice(0, 120) };

      for (const sen of new Set(sentences(text))) {
        const k = norm(sen);
        const p = phraseCount.get(k) || { text: sen, n: 0 };
        p.n++;
        phraseCount.set(k, p);
      }
      for (const w of text.toLowerCase().match(/[a-zа-яё][a-zа-яё-]{2,}/gi) || []) {
        if (!STOP.has(w)) bump(words, w);
      }
    }
  }

  // ---- tool calls -------------------------------------------------------------
  const parts = q(`select session_id, type, time_created, data from session_part where type = 'tool'`);
  const tools = {};
  const files = {};
  const toolTimes = [];
  for (const p of parts) {
    const s = sessions.get(p.session_id);
    if (!s) continue;
    const d = parseJSON(p.data, {});
    const name = d.name || 'tool';
    s.toolCalls++;
    s.times.push(p.time_created);
    toolTimes.push(p.time_created);
    bump(s.tools, name);
    bump(tools, name);
    const input = d.state?.input || {};
    if (name === 'shell') {
      s.shell++;
      const cmd = String(input.command || '');
      const w = cmd.split(/&&|\|\||;|\|/).map((x) => x.trim().split(/\s+/)[0]).filter(Boolean)[0];
      if (w) bump(s.commands, basename(w));
    }
    if (name === 'edit' || name === 'patch') s.edits++;
    if (name === 'write') s.writes++;
    if (name === 'read') s.reads++;
    if (name === 'execute') s.executes++;
    if (name === 'websearch' || name === 'webfetch') s.web++;
    if ((name === 'edit' || name === 'write' || name === 'patch') && (input.path || input.filePath)) {
      const path = input.path || input.filePath;
      s.written.add(path);
      s.files.add(path);
      const ext = (path.match(/\.([a-z0-9]+)$/i)?.[1] || 'file').toLowerCase();
      bump(files, ext);
    }
  }

  // ---- totals and the history shape -------------------------------------------
  const modelUsage = {};
  for (const s of sessions.values()) {
    if (!Object.keys(s.tokensByModel).length) {
      const key = modelKey(s.model);
      s.tokensByModel[key] = { model: s.model?.id || 'unknown', provider: s.model?.providerID || '', ...s.rowTokens, cost: s.rowCost };
    }
    if (!s.cost) s.cost = s.rowCost;
    for (const [key, tk] of Object.entries(s.tokensByModel)) {
      const u = (modelUsage[key] ||= { model: tk.model, provider: tk.provider, in: 0, out: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0, cost: 0 });
      for (const k of ['in', 'out', 'reasoning', 'cacheRead', 'cacheWrite', 'cost']) u[k] += tk[k] || 0;
    }
  }

  const list = [...sessions.values()].filter((s) => s.prompts > 0 || s.toolCalls > 0);
  const historySessions = list
    .filter((s) => !s.sub && !isScratch(s.directory) && !isHiddenProject(s.projectKey, s.project))
    .map((s) => ({
      id: s.id,
      project: s.projectKey,
      title: s.title || titleFromPrompt(s.firstText),
      firstText: s.firstText || s.title,
      start: s.start,
      end: s.end,
      prompts: s.prompts,
      times: [...new Set(s.times)].sort((a, b) => a - b),
      source: s.source,
      tools: s.toolCalls,
      tokens: Object.values(s.tokensByModel).reduce((n, u) => n + u.in + u.out + u.reasoning + u.cacheRead + u.cacheWrite, 0),
      written: [...s.written],
      model: s.model,
    }));

  const hour = Array(24).fill(0);
  const daily = {};
  const allTimes = list.flatMap((s) => s.times);
  for (const t of allTimes) {
    const d = new Date(t);
    hour[d.getHours()]++;
    bump(daily, d.toLocaleDateString('sv'));
  }

  const chamber = list.filter((s) => s.chamber);
  const code = list.filter((s) => !s.chamber);
  const totals = Object.values(modelUsage).reduce((a, u) => {
    for (const k of ['in', 'out', 'reasoning', 'cacheRead', 'cacheWrite', 'cost']) a[k] += u[k] || 0;
    return a;
  }, { in: 0, out: 0, reasoning: 0, cacheRead: 0, cacheWrite: 0, cost: 0 });

  const phrases = [...phraseCount.values()].sort((a, b) => b.n - a.n).slice(0, 12);
  const topWords = top(words, 40);
  const artifacts = [...new Set(list.flatMap((s) => [...s.written]))];
  const projectTotals = {};
  for (const s of list) {
    const p = (projectTotals[s.project] ||= { name: s.project, source: s.source, sessions: 0, prompts: 0, tools: 0, tokens: 0, start: s.start, paths: new Set() });
    p.sessions++;
    p.prompts += s.prompts;
    p.tools += s.toolCalls;
    p.tokens += Object.values(s.tokensByModel).reduce((n, u) => n + u.in + u.out + u.reasoning + u.cacheRead + u.cacheWrite, 0);
    p.start = Math.min(p.start, s.start);
    if (!s.chamber) p.paths.add(s.projectKey);
  }

  return {
    // everything you typed
    prompts, chars, polite, sorry, questions, images, longest, first, last,
    hour, daily, minuteOfDay,
    slashCommands: Object.fromEntries(top(slash, 20)),
    topWords,
    phrases,
    sessions: historySessions,
    // sources
    openCodeSessions: code.length,
    openChamberSessions: chamber.length,
    openCodePrompts: code.reduce((n, s) => n + s.prompts, 0),
    openChamberPrompts: chamber.reduce((n, s) => n + s.prompts, 0),
    // tokens, tools, files
    modelUsage,
    totals,
    tools,
    toolCalls: Object.values(tools).reduce((n, v) => n + v, 0),
    filesByExt: files,
    artifacts,
    filesTouched: [...new Set(list.flatMap((s) => [...s.files]))],
    projectTotals: Object.fromEntries(Object.entries(projectTotals).map(([k, v]) => [k, { ...v, paths: [...v.paths] }])),
    sessionsWithPrompts: list.filter((s) => !s.sub && s.prompts > 0).length,
    totalSessions: list.length,
    compactions: list.reduce((n, s) => n + s.compactions, 0),
    modelSwitches: list.reduce((n, s) => n + s.modelSwitches, 0),
    agentSwitches: list.reduce((n, s) => n + s.agentSwitches, 0),
    commands: list.reduce((a, s) => { for (const [k, v] of Object.entries(s.commands)) a[k] = (a[k] || 0) + v; return a; }, {}),
    agents: Object.fromEntries(top(list.reduce((a, s) => { if (s.agent) bump(a, s.agent); return a; }, {}), 10)),
    projectsSeen: new Set(list.map((s) => s.project)).size,
    joined: Math.min(...list.map((s) => s.start).filter(Boolean)),
    sessionDirs: [...new Set(code.map((s) => s.directory).filter(Boolean))],
    mode: 'sqlite',
  };
}
