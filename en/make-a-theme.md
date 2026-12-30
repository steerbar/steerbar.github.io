# Make a theme

Colors, fonts, sizes and backgrounds. It’s a list of values, not code.

A theme changes the card’s colors, fonts, sizes and backgrounds. It isn’t code: it’s a list of values, and Steerbar checks each one. That’s why it works with future versions and can’t cover a button.

## Your first one, in a minute

A folder with two files:

`steerbar.json`

```json
{ "api": 1, "id": "light-paper", "name": "Light paper", "version": "1.0.0", "author": "Your name", "skins": ["paper.json"] }
```

`paper.json`

```json
{
  "id": "paper",
  "name": "Light paper",
  "description": "Cream background, dark ink and clay for the details.",
  "values": {
    "surface": "#fbf7ef", "raised": "#efe8da", "button": "#e4dbc9", "inactive": "#efe8da", "select": "#e4d3bd",
    "primary": "#2b2620", "secondary": "#4d463c", "quiet": "#6f6658",
    "brand": "#a4502a", "brand-text": "#ffffff", "allow": "#2b2620", "allow-text": "#fbf7ef",
    "corner": 18
  }
}
```

Copy the folder into the plugins folder (**Settings › Plugins › Add plugin › Open plugins folder**) and choose the theme under **Settings › Look**. There’s nothing to turn on, because it doesn’t run any program. To see a change, save the file and choose the theme again.

A plugin can bring several themes: one per file. Their `name` and `description` can also be translated with `translations`, just like [in `steerbar.json`](https://steer.bar/en/make-a-plugin.md).

Steerbar comes with two without installing anything: the dark one, which is the usual one, and a light one. The light one is made with these same values, in `app/nucleo/src/addons/clara.json`, and makes a good starting point.

## A different one for each agent

`values` holds what applies to all of them. `apps` holds what changes for each one. If there’s only `apps`, the others stay as usual.

```json
{
  "id": "mine", "name": "Mine",
  "values": { "corner": 10 },
  "apps": {
    "claude": { "surface": "#1c1b19", "display": "Georgia,serif" },
    "chatgpt": { "surface": "#18191b" },
    "hermes": { "brand": "#adaaff" }
  }
}
```

## The values

Set only the ones you want to change. In the tables, `@primary` means “the same as `primary`”: if you change that one and don’t set `title`, both change.

Colors are written as `#rgb`, `#rrggbb`, `#rrggbbaa` or `rgb(13 13 15 / .9)`.

### Backgrounds

| Value | What it paints | If you don’t set it |
| --- | --- | --- |
| `surface` | The card’s paper. It can be see-through | `#090909` |
| `panel` | The panel beside the card | `@surface` |
| `raised` | What stands out: commands, options and buttons when you hover over them | `#1c1c1c` |
| `button` | Buttons | `#2b2b2b` |
| `edge` | Borders. Without a color, there aren’t any | `#0000` |
| `rule` | The lines that separate things | `#2a2a2a` |
| `inactive` | Tabs that aren’t selected | `#1b1b1b` |
| `select` | What’s selected | `#383838` |
| `message` | Your messages | `@raised` |
| `bar` | The bar at the bottom | `@panel` |
| `field` | The text box | `@raised` |

### Text

| Value | What it paints | If you don’t set it |
| --- | --- | --- |
| `primary` | The text | `#ececec` |
| `title` | Titles and commands | `@primary` |
| `secondary` | Supporting text | `#b4b4b4` |
| `quiet` | The least important text | `#8f8f8f` |
| `reading` | The full reply | `@primary` |
| `brand` | The color of the details | Each agent’s own |
| `brand-text` | The text that goes on top of it | `#1d0d05` |

### Parts

| Value | What it paints | If you don’t set it |
| --- | --- | --- |
| `allow` | The allow button | `#ececec` |
| `allow-text` | Its text | `#111111` |
| `tab` | The selected tab | `@surface` |
| `tab-text` | Its text | `@brand` |
| `tab-line` | The line along its top | `@edge` |
| `tab-side` | Its sides | `@edge` |
| `count` | The plan’s counter | `#0000` |
| `count-text` | Its number | `@quiet` |
| `now` | The step in progress | `#0000` |
| `now-text` | Its text | `@title` |
| `send` | The send button | `@select` |
| `send-text` | Its icon | `@primary` |
| `main` | The panel’s main button | `@raised` |
| `main-text` | Its text | `@primary` |
| `main-edge` | Its border | `@edge` |

### Sizes

In pixels. Anything outside the limits isn’t accepted: that way everything still fits.

| Value | What it rounds or measures | If you don’t set it | Between |
| --- | --- | --- | --- |
| `corner` | The card and the panel | 24 | 0 and 28 |
| `tab-corner` | The tabs | 14 | 0 and 18 |
| `rail-corner` | The bar with the agents | 22 | 0 and 23 |
| `control` | Buttons | 17 | 0 and 22 |
| `action` | The panel’s buttons and the counter | 9 | 0 and 23 |
| `send-corner` | The send button | 12 | 0 and 17 |
| `send-size` | How big the send button is | 34 | 26 and 36 |
| `now-corner` | The step in progress | 7 | 0 and 14 |
| `code-corner` | Commands and code | 12 | 0 and 14 |
| `curve-corner` | The chart | 12 | 0 and 18 |
| `bar-corner` | The usage bars | 3 | 0 and 4 |
| `dot-corner` | The dots in the legend | 3 | 0 and 5 |
| `tab-line-size` | How thick the tab’s line is | 1 | 0 and 3 |

### Fonts

Font families are written as in CSS and have to be installed on the computer: always add another one after it, just in case.

| Value | Where | If you don’t set it | Between |
| --- | --- | --- | --- |
| `display` | Titles, phrases and big numbers | `'Segoe UI',system-ui,sans-serif` | |
| `reading-font` | The full reply | `'Segoe UI',system-ui,sans-serif` | |
| `title-size` | The card’s title | 14 | 13 and 20 |
| `head-size` | The panel’s title | 15 | 14 and 21 |
| `phrase-size` | What it’s doing | 19 | 15 and 21 |
| `task-size` | The steps of the plan | 15 | 13 and 17 |
| `reading-size` | The full reply | 15 | 13 and 18 |
| `title-weight` | How bold the titles are | 600 | 300 and 800 |
| `title-spacing` | The space between letters in titles | 0 | -1 and 1.5 |

### Artwork

A CSS gradient or an image from your folder: `"top": "image:background.webp"`. Images can be svg, png, jpg or webp, up to 2 MB.

| Value | Where | If you don’t set it |
| --- | --- | --- |
| `top` | At the top, behind the title, on the card and on the panel | `none` |
| `top-mask` | Which part is visible: what’s transparent is erased | `none` |
| `foot` | At the bottom | `none` |
| `foot-mask` | Which part is visible | `none` |
| `curve` | The chart’s background | `none` |
| `filament` | The strip of color at the foot of the bar and under the panel’s title | `none` |
| `used` | The usage bar | `none` |

## With a backdrop

If the plugin also [paints behind the card](https://steer.bar/en/make-a-plugin.md#a-backdrop), each theme can say how much of its color stays while the backdrop is visible, with `veil`. It goes on its own, next to `name`:

```json
{ "id": "night", "name": "Aurora", "veil": 0.4, "values": { "surface": "#0a1020" } }
```

At 0, the backdrop is completely clear; at 1, it can’t be seen. If you don’t set it, it’s 0.2. The tabs and the panel, where the reply shows, get half as much again. Permission requests and questions always keep their full color, and so does the card if the agent has finished and you haven’t looked at it yet.

You still need the colors: with the plugin turned off, the card shows them as they are. Steerbar only measures those. Whether it can also be read over the backdrop depends on what you paint: nothing light behind light text, nothing dark behind dark text.

## Always readable

If two colors aren’t different enough, Steerbar doesn’t apply the theme and says which ones they are: for example, that `quiet` couldn’t be read on `surface`, because their contrast is 2.1 and it needs 3.0. It’s measured from 1 to 21, as in the accessibility standard.

- **4.5** for what has to be read before deciding: the text, the commands, what’s removed from and added to a file, the answers and the allow buttons.
- **3** for the rest: supporting text, tabs, counters and icons.

With a see-through background, the worst case is what counts: something white or something black behind it.

Some colors don’t change with any theme, so that they always mean the same: the red for errors, the yellow for high usage and the green for what has gone well. On a light card they darken on their own.

## Tips

- Start with `surface`, `raised`, `primary`, `secondary` and `quiet`. That gets you nine tenths of the way.
- Leaving out `brand` keeps each agent’s own color. It’s the easiest option if you don’t want to make one for each.
- Look at it with a permission request waiting, with a plan halfway through and with the panel open: those are the screens you’ll use most.
- [`ejemplos/papel-claro`](https://github.com/steerbar/steerbar/tree/main/plugins/ejemplos/papel-claro) is a simple light one to start from.
