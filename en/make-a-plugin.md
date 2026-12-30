# Make a plugin

A folder with a manifest. Your first one works in two minutes.

Steerbar comes with just the essentials: Claude, ChatGPT and the card you direct them from. Everything else comes as a plugin, and anyone can make one.

A plugin is **a folder with a `steerbar.json` file**. It can bring one of these things, or several:

| It brings | What for | Does it run a program? |
| --- | --- | --- |
| **An agent** | Another icon on the bar, with its conversations, its plan, its permission requests and its messages | Yes |
| **Something that listens** | Finding out what the other agents are doing: write it down, notify you somewhere else, turn on a light | Yes |
| **Themes** | The card’s colors, fonts, sizes and backgrounds | No |
| **A backdrop** | Paint behind the card: glass, a scene, anything you like. On Windows | Yes |
| **Pages** | Texts you read and write beside the card: notes, recipes, a script | Yes |

The program can be written in anything you like. For JavaScript, Python and Rust there’s a kit file that takes care of talking to Steerbar.

## Your first one, in two minutes

1. Copy `ejemplos/eco` wherever you like and put `kit/steerbar.mjs` inside. `node plugins/montar.mjs --ejemplos` does it for you too, and leaves the examples in `plugins/listos`.
2. In Steerbar, go to **Settings › Plugins › Add plugin › Open plugins folder** and copy your `eco` folder there.
3. Go back to **Plugins**, click **Eco** and then **Turn on**.
4. Eco is on the bar now. Write something to it: it shows you a plan, asks for your permission and answers. It speaks Spanish, so that’s a good first thing to change.

Now open `eco.mjs` and change what it does. Every time you change something, Steerbar will ask you to approve the change in **Plugins › Eco**: that way nobody can change one of your plugins without you finding out.

## `steerbar.json`

```json
{
  "api": 1,
  "id": "eco",
  "name": "Eco",
  "version": "1.0.0",
  "author": "Your name",
  "description": "What it does, in one or two sentences.",
  "translations": { "es": { "description": "Qué hace, en una o dos frases." } },
  "homepage": "https://example.com",
  "run": ["node", "eco.mjs"],
  "agent": { "icon": "icono.svg", "color": "#7fe0c3", "can": ["write", "new", "ask"] },
  "listens": false,
  "skins": []
}
```

| Field | What it is |
| --- | --- |
| `api` | Always `1`. Required |
| `id` | Its internal name: 2 to 32 lowercase letters, digits or hyphens, starting with a letter. You can’t use `claude`, `chatgpt`, `codex`, `nueva`, `ventana` or `steerbar`. Required |
| `name` | What it’s called. Required |
| `version`, `author`, `description`, `homepage` | What people see before they turn it on. The page has to start with `https://` |
| `translations` | The `name` and the `description` in other languages, by language code: `{ "es": { "name": "…", "description": "…" } }`. Settings uses the ones for the language Steerbar is in and, if one is missing, the ones above. On the bar, an agent always goes by its `name`. Up to version 1.0.1, Steerbar always uses the ones above |
| `run` | The program and its arguments. Steerbar looks for it in the plugin’s folder first, and then on the computer: `["node", "eco.mjs"]`, `["py", "-3", "diario.py"]` or `["my-program"]` |
| `agent.icon` | An svg, png, jpg or webp image of up to 128 KB. An svg drawn with `currentColor` takes the agent’s color |
| `agent.color` | The agent’s color. It has to be visible on a dark card |
| `agent.can` | What you’ll be able to do with it from the card: `write`, send it messages; `new`, start conversations; `ask`, have it ask for permission and ask questions. With none of them, it’s view only |
| `listens` | `true` if it wants to know what the other agents are doing |
| `skins` | The files of its themes |
| `backdrop` | `true` if it paints behind the card while one of its themes is on. Up to version 1.1.0, Steerbar only applies the theme |
| `pages` | The button for its pages on the bar: `{ "icon": "icono.svg", "color": "#ffd166" }`, like an agent’s. Up to version 1.2.0, Steerbar doesn’t know what it is |

If something is wrong, Steerbar doesn’t open the plugin and says what it is in **Settings › Plugins**.

## What’s in the plugins folder

| Folder | What it is |
| --- | --- |
| `hermes` | A Rust agent with a Python client for the local Hermes service |
| `notas` | Notes that are text files in your Documents folder. Also in Rust |
| `hyperglass-live` | A backdrop in Rust: glass that refracts whatever is on the screen, with the [RustyFiles](https://github.com/gelenmedya/rustyfiles) engine |
| `ejemplos/eco` | A complete agent in 40 lines of JavaScript. **It’s the best template to start from** |
| `ejemplos/diario` | One that listens, in Python: it keeps one file per day with what your agents finish |
| `ejemplos/papel-claro` | A light theme |
| `ejemplos/aurora` | A moving backdrop, in Python and with nothing to install. **The template for making your own** |
| `kit` | The files for talking to Steerbar: `steerbar.mjs`, `steerbar.py` and `rust` |

To make a theme, go straight to [THEMES.md](https://steer.bar/en/make-a-theme.md).
