# Pages

Notes, recipes, a script: you save them and Steerbar brings the editor.

With `pages`, your plugin has texts that people read and write from Steerbar. The card shows the list and, when you click one, it opens beside the card in a window of its own, with an editor that’s already made: headings, lists, checkboxes, links, code and pictures. **All you do is say which ones there are and save what you get.**

This is a complete plugin, with one file per page. Its `steerbar.json` has `"pages": {}`:

```js
import fs from 'node:fs'
import path from 'node:path'
import { open } from './steerbar.mjs'

const app = await open(), at = id => path.join(app.data, id)
const ids = () => fs.readdirSync(app.data).filter(id => id.endsWith('.md'))
const read = id => {
  const text = fs.readFileSync(at(id), 'utf8')
  return { id, title: text.split('\n')[0].replace(/^#+ /, ''), text, version: String(fs.statSync(at(id)).mtimeMs) }
}
const show = () => app.pages(ids().map(id => ({ ...read(id), text: undefined })), { new: 'New recipe', folder: app.data })

app.on('page', ({ do: what, page, text }) => {
  const id = page || Date.now() + '.md'
  if (page && !ids().includes(page)) throw new Error('That one is gone')
  if (what === 'save') fs.writeFileSync(at(id), text)
  if (what === 'delete') fs.rmSync(at(id))
  show()
  if (what === 'open' || what === 'save') return { page: read(id) }
})
show()
```

The real one, pictures included, is [`notas`](https://github.com/steerbar/steerbar/tree/main/plugins/notas).

## Say which ones there are

You give `app.pages` the list, in the order it should appear. Repeating the same one costs nothing.

| Field | What it is |
| --- | --- |
| `id` | Its internal name. Required |
| `title`, `note` | The title and, below it, its first words |
| `at` | When it changed, in milliseconds |
| `version` | Something that changes whenever its text does: a date, a hash. If it changes while the page is open, Steerbar asks for it again |

Next to the list go `new`, the label of the button that starts another one, and `folder`, the folder they’re in, if they’re files, so that people can open it. Without them, those buttons don’t appear.

## Do what you’re asked

What needs doing with a page arrives at `page`, one thing at a time:

| `do` | What you get | What you return |
| --- | --- | --- |
| `open` | `page`, its `id` | `{ page: { id, title, text, version, at } }` |
| `save` | `page`, `text` and `version` | The same, and you can leave out `text`. If `page` is empty, it’s a new one |
| `close` | `page` | Nothing: nobody is writing in it anymore |
| `delete` | `page` | Nothing. The person has already been asked |
| `attach` | `mime` and `data`, a picture in base64 | `{ src }`: what the text should call it |
| `picture` | `src`, one of the pictures the text mentions | `{ mime, data }`, with its bytes |

- **The text is Markdown.** Steerbar saves it on its own, a moment after each pause, and doesn’t change the lines nobody touches.
- **Don’t overwrite what someone else wrote.** In `save`, `version` is the last one you gave. If yours is a different one by now, save what you get separately, return the `id` of that copy and explain it in `notice`, next to `page`.
- **The `id` can change when you save.** For example, so that the file is named after the title. Steerbar carries on with the one you return.
- **If something fails, throw an error.** The person reads its message, and what they’ve written isn’t lost: Steerbar tries again.
- **Don’t trust `src`.** It comes from the text, and a text can be brought in from anywhere. Only hand over pictures from your own folder, never a network address.
- A text can take up 2 MB, and a picture, 5 MB. Pictures are png, jpg, gif or webp. Answer within 15 seconds.

In Python they have the same names: `app.pages(pages, new='…', folder='…')` and `@app.on('page')`, which gets a dictionary and returns another. In Rust they’re `app.pages(new, folder, pages)` and, to answer what arrives in `News::Heard`, `app.page(&news["ask"], Ok(json!({ … })))`.
