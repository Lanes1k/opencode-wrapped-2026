// "Genres": what the year's sessions and chats were about. Each session (its title
// and first prompt) is matched against keyword rules; the first rule that matches
// wins, so specific genres come before broad ones. Names are plain task categories.
//
// JS `\b` only knows Latin letters, so whole Russian words are written as w`слово`:
// it adds "no Cyrillic letter before / after". Plain stems (ошибк) match every form.
import { lang } from '../lib/i18n.mjs';

const w = (s) => `(?<![а-яё])(?:${s})(?![а-яё])`;
const rule = (...parts) => new RegExp(parts.join('|'), 'i');

export const GENRES = [
  ['Minecraft и игровые серверы', rule('minecraft', 'майнкрафт', 'zomboid', 'palworld', 'forge', 'fabric', 'paper\\s?mc', w('мод(?:ы|ов|а|ом)?'), 'сервер\\S* игр', 'rcon', 'bukkit', 'spigot', 'terraria', 'панель сервер')],
  ['Игры и лаунчеры', rule('лаунчер', 'launcher', 'roblox', 'bloxstrap', 'blue\s?stacks', 'xneon', 'fetch failed', 'инжектор', 'anticheat', 'античит', 'чит(?:ы|ов|ер)?', 'cheat', w('кряк\\S*'), '\\bcrack', 'standoff', 'эмулятор игр', 'игров(?:ой|ая|ые)', w('игр(?:ы|у|а|е|ов)?'), 'cs2', '\\bcs\\b', 'gta', 'osu', '\\bдед\s?by', 'reshade')],
  ['Telegram и боты', rule('telegram', 'телеграм', w('тг'), 'tdata', 'telethon', 'pyrogram', 'telegram manager', 'extegram', 'exteregram', 'e621', 'userbot', w('бот(?:ы|ов|а|у|ом)?'), 'askify', 'канал', 'аккаунт\\S* telegram', 'discord')],
  ['Сайты и фронтенд', rule('сайт', 'лендинг', 'landing', 'react', 'next\\.?js', 'vue', 'svelte', 'tailwind', '\\bcss\\b', '\\bhtml\\b', 'верст', 'фронт', 'frontend', '\\bweb\\b', w('веб\\S*'), 'дашборд', 'dashboard', 'caddy', 'nextcloud')],
  ['Мобильные приложения', rule('\\bandroid\\b', '\\bkotlin\\b', '\\bapk\\b', 'gradle', '\\bios\\b', 'swift', 'flutter', 'react native', 'мобильн', 'iphone', 'айфон', 'xiaomi', 'termux', 'tv')],
  ['Серверы и сети', rule('\\bvps\\b', '\\bssh\\b', 'nginx', 'docker', 'kubernetes', 'домен', '\\bdns\\b', 'cloudflare', 'amnezia', 'wireguard', '\\bvpn\\b', '\\bip\\b', 'порт', '\\bсет(?:ь|и|и)\\b', 'пинг', 'proxy', 'прокси', 'хостинг', '\\bдомашнем сервер', '\\bftp\\b', 'filezilla', '\\bwifi\\b', 'wi-fi', 'раздача интернета', 'qbit', 'torrent', 'torrents?', '\\bфарм', 'twitch')],
  ['Парсинг и данные', rule('парс', '\\bsql\\b', 'база данн', '\\bcsv\\b', '\\bjson\\b', '\\bapi\\b', 'dataset', 'датасет', 'скрейп', 'scraper', 'мин(?:ер|ить)', 'analytics', 'график', 'метрик', 'таблиц', 'excel', 'рекомендац', 'tiktok', 'youtube', 'ютуб')],
  ['Безопасность и обходы', rule('обход', 'блокировк', 'защит', '\\bdpi\\b', 'лицензи', 'активац', '\\bban\\b', 'фильтрац', 'взлом', 'подбор парол', 'без рекламы', 'реклам', 'куки', 'cookie', '\\bключ')],
  ['ИИ, агенты и инструменты', rule('opencode', 'openchamber', '\\bmcp\\b', 'скилл', '\\bskills?\\b', 'агент', '\\bagents?\\b', 'промпт', '\\bprompt', '\\bllm\\b', '\\bgpt\\b', '\\bclaude\\b', 'gemini', 'openrouter', 'ollama', 'litellm', 'модел', 'нейросет', 'kimi', 'конфиг нейросет', 'спецификац')],
  ['Дизайн и интерфейсы', rule('дизайн', 'редизайн', '\\bui\\b', '\\bux\\b', w('иконк\\S*'), 'тем(?:а|у|ы|ой)? liquid', 'liquid glass', 'шрифт', '\\bfonts?\\b', 'figma', 'макет', 'логотип', '\\blogo', 'палитр', 'banner', 'баннер', 'анимаци', 'визуал', 'интерфейс')],
  ['Документы и тексты', rule('документ', '\\bpdf\\b', 'readme', 'перевод', 'перевед', 'translat', 'стать[яиюе]', 'письм', 'отч[её]т', 'презентац', 'резюме', '\\bcv\\b', 'текст', 'памятк', 'переписк', 'описание', 'обзор', 'кратко', 'объясни')],
  ['Система и железо', rule('windows', 'linux', 'ubuntu', 'powershell', '\\bbios\\b', 'драйвер', '\\bssd\\b', 'диск', 'реестр', 'установк', 'компьютер', 'ноутбук', '\\bram\\b', 'процессор', '\\bэкран', 'скриншот', '\\bm5stick', '\\bвидеокарт', '\\bпамять', 'vscode', '\\bide\\b', 'зависш', '\\bфайл(?:а|ы|ов|е)?\\b', '\\bфайл')],
  ['Git и релизы', rule('\\bgit\\b', w('гит\\S*'), 'github', 'коммит', 'релиз', '\\brelease\\b', 'pull request', '\\bpr\\b', 'merge', 'мердж', 'конфликт', 'репозитор', w('репо'))],
  ['Код и рефакторинг', rule(w('код\\S*'), '\\bcode', 'рефактор', 'refactor', '\\bbug', 'баг', 'ошибк', '\\berror', '\\bfix', 'почини', 'исправ', w('тест\\S*'), '\\btest', 'функци', 'скрипт', '\\bscript', 'python', '\\bnode', 'javascript', 'typescript', '\\bnpm\\b', 'компил', 'сборк', 'плагин', '\\bplugin', 'демо', 'шахмат', 'админ', 'пишем', 'сделай', 'созда', 'создание', 'блокировк рекламы')],
];

// English: the name of each topic and the English words that point to it. They are
// used only when the Wrapped is in English, on top of the rules above.
const EN = {
  'Minecraft и игровые серверы': ['Minecraft and game servers', ['game server', 'mods?', 'plugins? for', 'server files', 'survival', 'pz server']],
  'Игры и лаунчеры': ['Games and launchers', ['game', 'launch', 'account manager', 'bypass', 'game client', 'gameplay', 'skins?']],
  'Telegram и боты': ['Telegram and bots', ['accounts?', 'session files?', 'phone number', 'two-step', 'telegram api']],
  'Сайты и фронтенд': ['Websites and frontend', ['website', '\\bsite\\b', 'homepage', 'page', 'layout', 'responsive', 'seo']],
  'Мобильные приложения': ['Mobile apps', ['phone app', 'simulator', 'emulator', 'tablet', 'app store']],
  'Серверы и сети': ['Servers and networks', ['server', 'network', 'tunnel', 'firewall', 'port forwarding', 'remote', 'deploy']],
  'Парсинг и данные': ['Parsing and data', ['scrape', 'parse', 'database', 'statistics', 'query', 'chart', 'spreadsheet']],
  'Безопасность и обходы': ['Security and bypasses', ['unlock', 'activation', 'password', 'protect', 'detect', 'patch']],
  'ИИ, агенты и инструменты': ['AI, agents and tools', ['model', 'agent', 'skill', 'tool', 'subagent', 'plugin', 'provider']],
  'Дизайн и интерфейсы': ['Design and interfaces', ['design', 'theme', 'style', 'colors?', 'mockup', 'typography']],
  'Документы и тексты': ['Documents and writing', ['document', 'letter', 'report', 'article', 'summary', 'notes?', 'description']],
  'Система и железо': ['System and hardware', ['system', 'driver', 'disk', 'registry', 'install', 'laptop', 'memory', 'cpu']],
  'Git и релизы': ['Git and releases', ['repository', 'commit', 'release', 'branch', 'tag', 'changelog', 'publish']],
  'Код и рефакторинг': ['Code and refactoring', ['function', 'script', 'error', 'build', 'compile', 'fix', 'test', 'typescript', 'python']],
};

const RULES = lang === 'en'
  ? GENRES.map(([name, re]) => [name, EN[name] ? new RegExp(`${re.source}|${EN[name][1].join('|')}`, 'i') : re])
  : GENRES;
const label = (name) => (lang === 'en' ? EN[name]?.[0] || name : name);

export function buildGenres(units) {
  const byGenre = new Map(RULES.map(([name]) => [name, { name, count: 0, tracks: [] }]));
  let matched = 0;
  for (const u of units) {
    const text = `${u.title} ${u.text || ''}`;
    const hit = RULES.find(([, re]) => re.test(text));
    if (!hit) continue;
    matched++;
    const g = byGenre.get(hit[0]);
    g.count++;
    g.tracks.push({ title: u.title, weight: (u.plays || 1) * (hit[1].test(u.title) ? 10 : 1) });
  }
  const list = [...byGenre.values()].filter((g) => g.count > 0).sort((a, b) => b.count - a.count);
  return {
    count: list.length,
    classified: matched,
    of: units.length,
    top: list.slice(0, 5).map((g) => ({
      name: label(g.name),
      count: g.count,
      share: g.count / (matched || 1),
      tracks: [...new Set(g.tracks.sort((a, b) => b.weight - a.weight).map((t) => t.title))].slice(0, 4),
    })),
    all: list.map((g) => [label(g.name), g.count]),
  };
}
