// The year's "songs" (OpenCode sessions and OpenChamber chats) and "artists"
// (projects: folders you worked in, plus OpenChamber itself).
import { basename } from 'node:path';
import { HOME } from '../lib/util.mjs';
import { isHiddenProject, renamedProject } from '../lib/config.mjs';
import { T } from '../lib/i18n.mjs';
import { projectName, isChamberDir } from '../sources/opencode-db.mjs';

const displayProject = (key) => (key === '__openchamber__' || isChamberDir(key) ? T.openChamber : projectName(key));
// A one-message "Привет" test chat is not a story worth telling.
const GREETING_ONLY = /^(привет|привет!|приветствие|greeting|hello|hi|привітання|empty message)$/i;

const NOISE_TITLE = /^(workspace (operating|content) policy|assistant operating specification|операционная спецификация|empty message|greeting|приветствие|привет!?)$/i;

export function buildSongs({ history }) {
  const songs = [];
  for (const s of history.sessions || []) {
    if (!s.prompts) continue;
    if (NOISE_TITLE.test(String(s.title || '').trim())) continue;
    if (s.prompts <= 1 && GREETING_ONLY.test(String(s.title || '').trim())) continue;
    const artist = displayProject(s.project);
    if (isHiddenProject(s.project, artist)) continue;
    songs.push({
      source: s.source || 'code',
      title: s.title || T.untitled,
      artist,
      plays: s.prompts,
      start: s.start,
      end: s.end,
      tokens: s.tokens || 0,
      tools: s.tools || 0,
      text: `${s.title || ''} ${s.firstText || ''}`,
    });
  }
  songs.sort((a, b) => b.plays - a.plays || a.start - b.start);
  return songs;
}

export function buildProjects({ activity, history, songs }) {
  const byName = new Map();
  for (const [key, minutes] of activity.perProject) {
    if (!minutes) continue;
    const name = displayProject(key);
    if (isHiddenProject(key, name)) continue;
    const p = byName.get(name) || {
      name, minutes: 0, prompts: 0, sessions: 0, tools: 0, tokens: 0,
      source: key === '__openchamber__' || isChamberDir(key) ? 'web' : 'code',
      paths: new Set(),
    };
    p.minutes += minutes;
    if (key !== '__openchamber__' && !isChamberDir(key)) p.paths.add(key);
    byName.set(name, p);
  }
  for (const [name, t] of Object.entries(history.projectTotals || {})) {
    const p = byName.get(name) || { name, minutes: 0, prompts: 0, sessions: 0, tools: 0, tokens: 0, source: t.source, paths: new Set() };
    p.prompts += t.prompts || 0;
    p.sessions += t.sessions || 0;
    p.tools += t.tools || 0;
    p.tokens += t.tokens || 0;
    for (const path of t.paths || []) p.paths.add(path);
    byName.set(name, p);
  }

  const total = activity.total || 1;
  const list = [...byName.values()]
    .map((p) => ({
      name: p.name,
      source: p.source,
      minutes: p.minutes,
      share: p.minutes / total,
      prompts: p.prompts,
      sessions: p.sessions,
      tools: p.tools,
      tokens: p.tokens,
      path: p.paths.size ? [...p.paths][0].replace(HOME, '~') : null,
    }))
    .filter((p) => p.minutes >= 10)
    .sort((a, b) => b.minutes - a.minutes);

  return { count: list.length, top: list.slice(0, 5), rest: list.slice(5, 20).map((p) => p.name), all: list };
}
