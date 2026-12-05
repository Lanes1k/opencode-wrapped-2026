// Compose data/wrapped.json: one object per story, exactly what the app renders.
import { buildActivity } from './activity.mjs';
import { buildTokens } from './tokens.mjs';
import { buildGenres } from './genres.mjs';
import { buildSongs, buildProjects } from './catalog.mjs';
import { buildPersona } from './persona.mjs';
import { YEAR, top } from '../lib/util.mjs';
import { config } from '../lib/config.mjs';
import { T, lang, dateLabel } from '../lib/i18n.mjs';
import { modelName } from './names.mjs';

// "src/main.js" / "src\main.js" → "main.js"
const base = (p = '') => String(p).split(/[\\/]/).pop() || String(p);

const FILE_KINDS = {
  code: ['js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'java', 'kt', 'kts', 'go', 'rs', 'c', 'cc', 'cpp', 'h', 'hpp', 'cs', 'rb', 'php', 'lua', 'sh', 'ps1', 'bat', 'swift', 'dart'],
  markup: ['html', 'htm', 'css', 'scss', 'sass', 'less', 'vue', 'svelte', 'astro', 'xml', 'svg'],
  config: ['json', 'jsonc', 'yml', 'yaml', 'toml', 'ini', 'env', 'conf', 'properties', 'gradle', 'lock'],
  docs: ['md', 'mdx', 'txt', 'rst', 'adoc', 'pdf', 'doc', 'docx'],
  data: ['csv', 'tsv', 'sql', 'db', 'sqlite', 'xlsx', 'parquet'],
  media: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'mp4', 'webm', 'mp3', 'wav', 'ico'],
};
const kindOf = (ext) => Object.keys(FILE_KINDS).find((k) => FILE_KINDS[k].includes(ext)) || 'other';

export function buildWrapped({ history, git, config: cfg }) {
  const activity = buildActivity({ history });
  const tokens = buildTokens({ history, config: cfg });
  const songs = buildSongs({ history });
  const projects = buildProjects({ activity, history, songs });
  const genres = buildGenres(songs.map((s) => ({ title: s.title, text: s.text, plays: s.plays })));
  const persona = buildPersona({
    history,
    activity,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    utcOffsetH: -new Date().getTimezoneOffset() / 60,
  });

  const name = (cfg.name || '') || (process.env.USERNAME || process.env.USER || '').replace(/^./, (c) => c.toUpperCase()) || T.friend;
  const he = cfg.gender !== 'f';

  const first = history.first && {
    ...history.first,
    source: history.sessions.find((s) => s.id && s.start === history.first.at)?.source === 'web' ? 'OpenChamber' : 'OpenCode',
    dateLabel: dateLabel(history.first.at),
  };

  const top3 = songs.slice(0, 3);
  const songNote = (s) => T.songNote(s, he);

  const artifactsByKind = {};
  for (const path of history.artifacts || []) {
    const ext = (path.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
    artifactsByKind[kindOf(ext)] = (artifactsByKind[kindOf(ext)] || 0) + 1;
  }
  const artifactTitles = (history.artifacts || []).map(base).filter(Boolean);

  const toolTop = top(history.tools || {}, 12).map(([name, n]) => ({ name, n }));
  const models = tokens.models;

  return {
    meta: {
      year: YEAR,
      lang,
      generatedAt: new Date().toISOString(),
      timeZone: persona.timeZone,
      sources: {
        openCode: history.openCodeSessions > 0,
        openChamber: history.openChamberSessions > 0,
        sessions: history.totalSessions,
        tools: history.toolCalls,
        git: !!git,
        dbPath: config.dbPath,
      },
      notes: [],
      profile: 'full',
    },
    user: {
      name,
      gender: cfg.gender,
      plan: cfg.plan?.name || null,
      planPrice: cfg.plan?.priceUSD || null,
      memberSince: history.joined ? new Date(history.joined).toISOString() : null,
      subscriberSince: null,
    },
    // everything you typed to OpenCode this year
    opener: { messages: history.prompts },
    first,
    minutes: {
      total: activity.total,
      code: activity.code,
      web: activity.web,
      activeDays: activity.activeDays,
      longestStreak: activity.longestStreak,
      busiestDay: activity.busiestDay,
      monthly: activity.monthly,
      hour: activity.hour,
    },
    age: persona.age,
    genres,
    songs: {
      count: songs.length,
      code: songs.filter((s) => s.source === 'code').length,
      web: songs.filter((s) => s.source === 'web').length,
      countdown: top3.map((s, i) => ({ rank: i + 1, title: s.title, artist: s.artist, plays: s.plays, source: s.source, note: songNote(s) })),
      top5: songs.slice(0, 5).map((s) => ({ title: s.title, artist: s.artist, plays: s.plays, source: s.source })),
      grid: songs.slice(0, 120).map((s) => s.title),
      longest: songs[0] ? { messages: songs[0].plays, hours: Math.max(1, Math.round(((songs[0].end || 0) - (songs[0].start || 0)) / 3_600_000)) } : null,
    },
    place: { ...persona.place, chips: songs.filter((s) => s.source === 'code').slice(0, 6).map((s) => ({ title: s.title, artist: s.artist })) },
    projects,
    tokens,
    usage: {
      toolCalls: history.toolCalls,
      shell: history.tools?.shell || 0,
      edits: history.tools?.edit || 0,
      writes: history.tools?.write || 0,
      reads: history.tools?.read || 0,
      executes: history.tools?.execute || 0,
      web: (history.tools?.websearch || 0) + (history.tools?.webfetch || 0),
      modelSwitches: history.modelSwitches,
      compactions: history.compactions,
      agents: history.agents,
      top: toolTop,
    },
    words: {
      mantra: history.phrases?.[0] ? { text: history.phrases[0].text, n: history.phrases[0].n } : null,
      runnersUp: (history.phrases || []).slice(1, 4),
      wordOfYear: history.topWords?.[0] ? { word: history.topWords[0][0], n: history.topWords[0][1] } : null,
      topWords: (history.topWords || []).slice(0, 12),
      polite: history.polite,
      sorry: history.sorry,
      prompts: history.prompts,
      questions: history.questions,
      images: history.images,
      longestPrompt: history.longest?.chars || 0,
    },
    commits: git && {
      agent: git.agentCommits || 0,
      total: git.commits,
      added: git.added,
      removed: git.removed,
      repos: git.repos.length,
      top: git.repos.slice(0, 5).map((r) => ({ repo: r.repo, commits: r.commits })),
    },
    artifacts: {
      count: artifactTitles.length,
      titles: artifactTitles.slice(0, 24),
      kinds: artifactsByKind,
    },
    skills: { top: toolTop.slice(0, 5), count: toolTop.length },
    models,
    openChamber: {
      sessions: history.openChamberSessions,
      messages: history.openChamberPrompts,
    },
    openCode: {
      sessions: history.openCodeSessions,
      prompts: history.openCodePrompts,
      tools: history.toolCalls,
      compactions: history.compactions,
    },
    twin: persona.twin,
    persona: { peakHour: persona.peakHour, peakTime: persona.peakTime, usually: persona.usually, nightShare: persona.nightShare },
  };
}
