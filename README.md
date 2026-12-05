[English](README.md) | [Русский](README.ru.md)

# OpenCode Wrapped 2026

Your year with **OpenCode** and **OpenChamber**, told like a music streaming service's year-in-review. It is a local, mobile-first web app: it runs on your computer and your data never leaves it.

> The app speaks **English and Russian**. The language is picked from your system: a Russian system gets Russian, any other gets English. To choose it yourself, set `"lang": "en"` or `"lang": "ru"` in `wrapped.config.json` and run `npm run collect` again. To switch only the interface for one visit, add `?lang=en` or `?lang=ru` to the address.

## What's inside

- **29 vertical stories**: sessions, projects, tokens, cost, tools, models, topics, prompt age, a twin city, and a summary card.
- **WebGL backgrounds** that crossfade between stories.
- **Generative music** made in the browser. No audio files.
- **A pack of project cards**: pull the strip to open it, swipe the cards away.
- **A summary card** you can save or share as a 1080×1920 PNG.
- Topics of the year, top sessions, minutes, tokens and cost, tool calls, files changed, phrase and word of the year.

## Platforms

Works on **macOS, Windows and Linux**.

| You need | Why |
| --- | --- |
| Node.js 22.5 or newer | reads OpenCode's SQLite database and runs the local server |
| A modern browser | shows the app |

There are no dependencies, so `npm install` is not needed. There is no build step.

## Quick start

```bash
npm run collect   # reads ~/.local/share/opencode/opencode.db → data/wrapped.json
npm run check     # shows what the screens will display
npm run serve     # starts the local server
```

Then open **http://127.0.0.1:5174/app/** and press "Let's go". That tap also turns the sound on.

## Data sources

| Source | What is taken | Where it is read from |
| --- | --- | --- |
| **OpenCode** | Sessions, messages, tokens, cost, models, agents, tools, files changed | `~/.local/share/opencode/opencode.db` |
| **OpenChamber** | Chats started in OpenChamber are counted as one more "project" and a source of stories | the same tables, under `~/.config/openchamber/chats/…` |

Tokens and cost are exact: OpenCode stores them for every model response. Minutes are an estimate from activity: events less than 20 minutes apart count as one continuous working block.

Set `wrapped.config.json → dbPath` if OpenCode keeps its database somewhere else.

## Settings: `wrapped.config.json`

Create the file in the project root. Every field is optional. Run `npm run collect` again after each change.

```json
{
  "lang": "en",
  "gender": "m",
  "name": "Sam",
  "city": { "name": "London", "country": "UK", "lat": 51.5, "lon": -0.1 },
  "renameProjects": { "untitled folder": "My site" },
  "hideProjects": ["secret-client"],
  "plan": { "name": "OpenCode Zen", "priceUSD": 20 }
}
```

| Field | What it does |
| --- | --- |
| `lang` | `"en"` or `"ru"`: the language of the app and of the texts made from your data. Default: your system language |
| `gender` | `"f"` for feminine verb forms in Russian. English ignores it |
| `name` | the name in the greeting, if the system one is wrong |
| `year` | another year than 2026 |
| `dbPath` | the path to `opencode.db` |
| `city` | your city: `name`, `country`, `lat`, `lon` |
| `plan` | your plan: `name`, `priceUSD` for the cost screen |
| `renameProjects` | display names instead of folder names |
| `hideProjects` | projects to leave out, by folder or name |

Paths may start with `~`. In JSON on Windows write `E:/code` or `E:\\code`.

## Useful links

| Link | What it opens |
| --- | --- |
| `http://127.0.0.1:5174/app/` | your Wrapped |
| `http://127.0.0.1:5174/app/?lang=ru` | the interface in Russian |
| `http://127.0.0.1:5174/app/#summary` | the summary card right away; other ids are in `app/js/stories/index.js` |

## Open it on your phone

The phone and the computer must be on the same Wi-Fi.

```powershell
$env:HOST="0.0.0.0"; npm run serve
```

Then open `http://<your computer's ip>:5174/app/` on the phone.

> In this mode anyone on the same network can open your data. Use a network you trust and stop the server when you are done.

## Controls

| Gesture or key | Action |
| --- | --- |
| Swipe up, mouse wheel down, `↓`, `PageDown`, `Space`, `Enter` | next story |
| Swipe down, mouse wheel up, `↑`, `PageUp` | previous story |
| `m` or the sound button | sound on / off |
| Tap topic no. 1 | show example sessions |
| Pull the strip on the pack | open the pack of project cards |
| Swipe a card sideways | next project card |
| "Share" on the summary card | save the PNG (1080×1920) |

## Privacy

- Everything is computed locally. The app and the collector send nothing anywhere.
- Your personal data lives only in `data/wrapped.json`, which git ignores.
- The local server listens on `127.0.0.1` unless you set `HOST` yourself.
- The OpenCode database is opened **read-only**.

## Project structure

```
app/                    the web app: static ES modules, no build step
  js/stories/           one module per group of stories
  js/gl/                WebGL backgrounds and the globe
  js/i18n/              interface texts: en.js and ru.js
collector/
  index.mjs             entry point of `npm run collect`
  sources/opencode-db.mjs  reads SQLite: sessions, messages, tools
  build/                turns raw data into data/wrapped.json
scripts/                serve, check, screenshot
data/wrapped.json       your results (git-ignored)
```

## License

MIT. Based on [claude-wrapped-2026](https://github.com/tipsai/claude-wrapped-2026) (MIT): the story player, WebGL backgrounds and generative music.