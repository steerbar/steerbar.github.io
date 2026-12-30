# Páginas

Notas, recetas, un guion: tú los guardas y Steerbar pone el editor.

Con `pages`, tu plugin tiene textos que se leen y se escriben desde Steerbar. La tarjeta enseña la lista y, al pulsar uno, se abre al lado, en su propia ventana, con un editor que ya está hecho: títulos, listas, casillas, enlaces, código e imágenes. **Tú solo dices cuáles hay y guardas lo que te llegue.**

Este es un plugin entero, con un archivo por página. En su `steerbar.json` lleva `"pages": {}`:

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
const show = () => app.pages(ids().map(id => ({ ...read(id), text: undefined })), { new: 'Nueva receta', folder: app.data })

app.on('page', ({ do: what, page, text }) => {
  const id = page || Date.now() + '.md'
  if (page && !ids().includes(page)) throw new Error('Esa ya no está')
  if (what === 'save') fs.writeFileSync(at(id), text)
  if (what === 'delete') fs.rmSync(at(id))
  show()
  if (what === 'open' || what === 'save') return { page: read(id) }
})
show()
```

El de verdad, con sus imágenes, es [`notas`](https://github.com/steerbar/steerbar/tree/main/plugins/notas).

## Contar cuáles hay

A `app.pages` se le da la lista, en el orden en que tiene que salir. Repetir la misma no cuesta nada.

| Campo | Qué es |
| --- | --- |
| `id` | Su nombre por dentro. Obligatorio |
| `title`, `note` | El título y, debajo, sus primeras palabras |
| `at` | Cuándo ha cambiado, en milisegundos |
| `version` | Algo que cambie cuando cambie su texto: una fecha, una huella. Si cambia mientras está abierta, Steerbar la vuelve a pedir |

Al lado de la lista van `new`, lo que pone en el botón de empezar otra, y `folder`, la carpeta donde están, si son archivos, para poder abrirla. Sin ellos, no salen esos botones.

## Hacer lo que se pida

Lo que hay que hacer con una página llega a `page`, de una cosa en una:

| `do` | Qué te llega | Qué devuelves |
| --- | --- | --- |
| `open` | `page`, su `id` | `{ page: { id, title, text, version, at } }` |
| `save` | `page`, `text` y `version` | Lo mismo, y no hace falta `text`. Si `page` viene vacío, es una nueva |
| `close` | `page` | Nada: ya no se está escribiendo en ella |
| `delete` | `page` | Nada. A la persona ya se le ha preguntado |
| `attach` | `mime` y `data`, una imagen en base64 | `{ src }`: cómo se la nombra en el texto |
| `picture` | `src`, una de las que nombra el texto | `{ mime, data }`, con sus bytes |

- **El texto es Markdown.** Steerbar lo guarda solo, un momento después de cada pausa, y no cambia las líneas que nadie toca.
- **No pises lo que haya escrito otro.** En `save`, `version` es la última que diste. Si la tuya ya es otra, guarda lo que te llega aparte, devuelve el `id` de esa copia y explícalo en `notice`, al lado de `page`.
- **El `id` puede cambiar al guardar.** Por ejemplo, para que el archivo se llame como el título. Steerbar sigue con el que le devuelvas.
- **Si algo falla, lanza un error.** La persona lee su mensaje y lo que ha escrito no se pierde: Steerbar vuelve a probar.
- **Desconfía de `src`.** Sale del texto, y un texto se puede traer de cualquier sitio. Da solo imágenes de tu carpeta, nunca una dirección de la red.
- Un texto puede ocupar 2 MB, y una imagen, 5 MB. Las imágenes son png, jpg, gif o webp. Contesta antes de 15 segundos.

En Python se llaman igual: `app.pages(pages, new='…', folder='…')` y `@app.on('page')`, que recibe un diccionario y devuelve otro. En Rust son `app.pages(new, folder, pages)` y, para contestar a lo que llega en `News::Heard`, `app.page(&news["ask"], Ok(json!({ … })))`.
