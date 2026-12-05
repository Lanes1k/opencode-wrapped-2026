// Russian interface texts. Same keys as en.js; add a string to both files.
// Plain and direct, no metaphors, no dashes.
// plural(n, one, few, many) picks the word form, g(m, f) the verb gender.
import { num, plural, g } from '../core/format.js';

const KINDS = {
  code: ['файл кода', 'файла кода', 'файлов кода'],
  markup: ['страница', 'страницы', 'страниц'],
  config: ['конфиг', 'конфига', 'конфигов'],
  docs: ['документ', 'документа', 'документов'],
  data: ['таблица', 'таблицы', 'таблиц'],
  media: ['медиафайл', 'медиафайла', 'медиафайлов'],
  other: ['файл', 'файла', 'файлов'],
};

export default {
  // ---- frame: badge, buttons, errors ------------------------------------------
  'demo.badge': 'демо-данные',
  'error.noData': 'Нет данных: запусти `npm run collect`.',
  'nav.next': 'Дальше',
  'nav.back': 'Назад',
  'nav.sound': 'Звук',

  // ---- home, intro, opener ------------------------------------------------------
  'home.title': ({ year }) => `Твой ${year} Wrapped`,
  'home.sub': 'Итоги твоего года с OpenCode и OpenChamber.',
  'home.go': 'Поехали',
  'intro.hello': ({ name, year }) => `${name}, это твой ${year} год с OpenCode`,
  'opener.caption': ({ n, year }) => `${plural(n, 'сообщение', 'сообщения', 'сообщений')} ты ${g('написал', 'написала')} OpenCode в ${year} году`,
  'opener.swipe': 'Свайпни вверх',

  // ---- minutes --------------------------------------------------------------------
  'minutes.introTitle': () => `В этом году ты много ${g('работал', 'работала')} с OpenCode`,
  'minutes.introSub': 'Мы посчитали, сколько времени это заняло.',
  'minutes.label': 'Всего за год',
  'minutes.caption': ({ n }) => `${plural(n, 'минута', 'минуты', 'минут')} с OpenCode`,
  'minutes.days': ({ days }) => `Ты ${g('работал', 'работала')} с OpenCode ${days} ${plural(days, 'день', 'дня', 'дней')}.`,
  'minutes.busiest': ({ date, hours }) => `Больше всего ${date}: ${hours} ${plural(hours, 'час', 'часа', 'часов')} за день.`,

  // ---- prompt age -----------------------------------------------------------------
  'age.introTitle': 'Сколько тебе лет по твоим промптам?',
  'age.introSub': 'Мы оценили это по тому, как и когда ты пишешь.',
  'age.label': 'Возраст по промптам',
  // reasons come from the collector (collector/lib/i18n.mjs), already in the data's language
  'age.because': ({ reasons: r }) => {
    const list = r.length > 1 ? `${r.slice(0, -1).join(', ')} и ${r[r.length - 1]}` : r[0];
    return list ? `Потому что ${list}.` : 'Так ты пишешь OpenCode.';
  },

  // ---- topics ---------------------------------------------------------------------
  'genres.introTitle': ({ n }) => `Твои задачи за год делятся на ${n} ${plural(n, 'тему', 'темы', 'тем')}`,
  'genres.introSub': 'Мы разобрали по темам твои сессии и чаты.',
  'genres.head': 'Главные темы',
  'genres.lead': ({ n }) => `${n} ${plural(n, 'сессия', 'сессии', 'сессий')} и чатов. Нажми, чтобы увидеть примеры`,

  // ---- sessions ("songs") ---------------------------------------------------------
  'songs.introTitle': ({ n }) => `За год у тебя было ${num(n)} ${plural(n, 'сессия и чат', 'сессии и чата', 'сессий и чатов')}`,
  'songs.introSub': () => `Дальше три, в которых ты ${g('написал', 'написала')} больше всего сообщений.`,
  'songs.topLabel': 'Сессия №1',
  'songs.prompts': ({ n }) => `${n} ${plural(n, 'сообщение', 'сообщения', 'сообщений')}`,
  'songs.top5Head': ({ n }) => `Топ-${n} сессий по сообщениям`,

  // ---- projects ("artists") -------------------------------------------------------
  'projects.introTitle': ({ n }) => `За год ты ${g('работал', 'работала')} над ${n} ${plural(n, 'проектом', 'проектами', 'проектами')}`,
  'projects.introSub': ({ k }) => (k >= 5 ? 'Пять главных лежат в пачке карточек.' : k > 1 ? 'Главные лежат в пачке карточек.' : 'Главный лежит в пачке карточек.'),
  'card.share': 'ДОЛЯ ВРЕМЕНИ',
  'card.prompts': 'СООБЩЕНИЙ',
  'card.commits': 'КОММИТОВ',
  'card.minutes': 'МИНУТ',
  'pack.strip': 'ОТОРВИ',
  'pack.titleTop': ({ n }) => `Топ-${n}`,
  'pack.titleWord': ({ n }) => plural(n, 'проект', 'проекта', 'проектов'),
  'pack.sub': 'КАРТОЧКИ ПРОЕКТОВ',
  'pack.hint': 'Потяни полоску вправо, чтобы открыть',
  'pack.swipe': 'Смахни карточку, чтобы увидеть следующую',
  'pack.winner': ({ share }) => `Главный проект года. Это ${share} твоего времени с OpenCode.`,
  'projects.top5Head': ({ n }) => `Топ-${n} проектов по времени`,
  'projects.rest': ({ more, names }) => `Ещё ${more}: ${names.join(', ')}${more > 6 ? ' и другие' : ''}.`,

  // ---- tokens and cost ------------------------------------------------------------
  'tokens.label': 'Токенов за год',
  // "38,5 миллиарда" for billions, "450 миллионов" below a billion
  'tokens.unitBillion': ({ v }) => (Math.abs(v - Math.round(v)) > 0.05 ? 'миллиарда' : plural(Math.round(v), 'миллиард', 'миллиарда', 'миллиардов')),
  'tokens.unitMillion': ({ v }) => (v >= 10 || Math.abs(v - Math.round(v)) < 0.05 ? plural(Math.round(v), 'миллион', 'миллиона', 'миллионов') : 'миллиона'),
  'tokens.millions': ({ n }) => `${n} млн`,
  // the number between the two parts is bold
  'tokens.outPre': 'Из них модель написала ',
  'tokens.outPost': '.',
  'cost.label': 'По ценам API это стоило бы',
  'cost.plan': ({ plan, paid }) => `Подписка ${plan} стоит ${paid} в год.`,
  'cost.paidOff': ({ ratio }) => `Она окупилась в ${ratio} раза.`,
  'cost.noPlan': 'Столько стоили бы те же токены по ценам API.',

  // ---- tools ----------------------------------------------------------------------
  'usage.label': 'Вызовов инструментов за год',
  'usage.times': ({ n }) => plural(n, 'раз', 'раза', 'раз'),
  'usage.shell': () => 'команд в терминале',
  'usage.edits': () => 'правок в файлах',
  'usage.writes': () => 'новых файлов',
  'usage.reads': () => 'прочитанных файлов',
  'usage.executes': () => 'запусков кода',
  'usage.web': () => 'поисков в сети',
  'usage.models': () => 'смен модели',
  'usage.compactions': () => 'сжатий контекста',

  // ---- phrase and word of the year --------------------------------------------------
  'mantra.label': () => `Фраза, которую ты ${g('писал', 'писала')} чаще всего`,
  'mantra.quote': ({ text }) => `«${text}»`,
  'word.label': () => `Слово, которое ты ${g('писал', 'писала')} чаще всего`,
  'word.times': ({ n }) => `${n} ${plural(n, 'раз', 'раза', 'раз')}`,

  // ---- commits, artifacts, models ---------------------------------------------------
  'commits.label': 'Коммитов в твоих проектах',
  'commits.unit': ({ n }) => plural(n, 'коммит', 'коммита', 'коммитов'),
  'commits.lines': 'строк',
  'commits.share': ({ share, repos }) => `Это все твои коммиты за год, в ${repos} ${plural(repos, 'репозитории', 'репозиториях', 'репозиториях')}.`,
  'commits.most': ({ repo, n }) => `Больше всего в ${repo}: ${n}.`,
  'artifacts.fallback': 'Файл',
  'artifacts.title': ({ n }) => `${plural(n, 'файл', 'файла', 'файлов')} ты ${g('изменил', 'изменила')} с OpenCode`,
  'artifacts.kind': ({ kind, n }) => `${n} ${KINDS[kind] ? plural(n, ...KINDS[kind]) : kind}`,
  'lineup.label': () => `Модели, с которыми ты ${g('работал', 'работала')}`,
  // followed by the bold list "/review ×48, /deploy ×22."
  'lineup.skills': () => `Чаще всего ты ${g('вызывал', 'вызывала')} `,

  // ---- twin city --------------------------------------------------------------------
  'twin.introTitle': 'В каком городе твой режим был бы обычным?',
  'twin.introSub': 'Ищем место, где твой самый активный час приходится на середину рабочего дня.',
  'twin.label': 'Этот город',
  'twin.factMine': 'Ты чаще всего пишешь в',
  'twin.factTheirs': 'В это время там',
  'twin.factDiff': 'Разница во времени',
  'twin.hours': ({ n }) => `${n} ${n === 1 ? 'час' : n < 5 ? 'часа' : 'часов'}`,
  'twin.factFirst': 'Первый запуск OpenCode',
  'twin.pair': ({ a, b }) => `${a} и ${b}`,
  'twin.when': ({ mine, city, theirs }) => `Когда у тебя ${mine} и ты пишешь чаще всего, в городе ${city} ${theirs}.`,
  'twin.normal': 'Там это обычное рабочее время.',

  // ---- finale, summary card (screen and PNG) ------------------------------------------
  'outro.title': ({ year }) => `Это был твой ${year} год с OpenCode`,
  'outro.sub': 'Дальше итоговая карточка. Её можно сохранить.',
  'share.cta': 'Поделиться',
  'share.drawing': 'Рисую…',
  'share.done': 'Готово',
  'share.saved': 'Скачано ✓',
  'summary.projects': 'Топ-проекты',
  'summary.sessions': 'Топ-сессии',
  'summary.minutes': 'Минут с OpenCode',
  'summary.topic': 'Главная тема',
  'summary.footTokens': ({ n }) => `${n} токенов`,
  'summary.footCommits': ({ n }) => `${num(n)} ${plural(n, 'коммит', 'коммита', 'коммитов')}`,
  'summary.footDays': ({ n }) => `${num(n)} дн.`,
  'party.title': 'Посмотреть ещё раз?',
  'party.sub': 'Все истории начнутся с начала, со звуком.',
  'party.again': 'Начать заново',
};
