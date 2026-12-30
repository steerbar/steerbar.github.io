// Para hacer un plugin de Steerbar en JavaScript. Copia este archivo en la carpeta de tu plugin: no
// hay que instalar nada más.
//
//   import { open } from './steerbar.mjs'
//
//   const app = await open()
//   app.session('1', { name: 'Arregla el inicio', status: 'busy' }, 'Voy a mirarlo.')
//   app.on('message', ({ session, text }) => app.session(session, { status: 'idle' }, 'Me has dicho: ' + text))
//
// Steerbar abre tu programa y habláis por líneas de JSON; este archivo pone las líneas. Cuenta cada
// conversación entera las veces que quieras: a la app solo le va lo que cambia.
import { randomBytes } from 'node:crypto'

// Por la salida normal se habla con la app. Lo que apuntes tú va a registro.txt, en tu carpeta de datos
for (const name of ['log', 'info', 'debug']) console[name] = console.error

/** Lo que se espera a que un mensaje se dé por entregado si tu función sigue trabajando con él */
const LONG = 1500
/** Sin noticias de la tarjeta durante este rato, lo que hayas pintado detrás se queda solo en la pantalla */
const LEASE = 3000
/** Si tu programa se vuelve a abrir, lo que pida no puede llamarse como algo que ya pidió antes */
const RUN = randomBytes(4).toString('hex')
const tell = news => process.stdout.write(JSON.stringify(news) + '\n')

/**
 * Cómo está una conversación. Todo es opcional: lo que no digas, Steerbar lo deduce.
 * @typedef {object} State
 * @property {string} [name] El título
 * @property {string} [project] En qué trabaja
 * @property {string} [cwd] La carpeta donde trabaja
 * @property {string} [model]
 * @property {'idle'|'busy'|'waiting'} [status] Quieta, trabajando o esperándote
 * @property {{id?:string, subject:string, active?:string, status:'pending'|'in_progress'|'completed'}[]} [tasks] El plan
 * @property {{id:string, name:string, input?:object, status?:'running'|'ok'|'error'|'denied'|'stopped'}[]} [tools]
 *   Lo que hace: Bash {command}, Read/Edit/Write {file_path}, Grep {pattern}, WebSearch {query}, WebFetch {url}…
 * @property {{id:string, type?:string, name:string, status:'running'|'completed'|'failed'|'stopped'}[]} [agents] Sus ayudantes
 * @property {{percent:number, tokens?:number, window?:number}} [context] Lo llena que está su memoria
 * @property {{tokens:number}} [pace] Lo que lleva escrito
 */

class Steerbar {
  #told = new Map()
  #asked = new Map()
  #ears = new Map()
  #count = 0
  #frame = null
  #painted = Promise.resolve()
  #lease
  #listed = ''
  #paged = Promise.resolve()

  /** Lo que hacen los demás agentes, si tu plugin escucha. Cada una es un `State` con `id`, `app`, `online`, `turn` y `text`. */
  sessions = new Map()
  /** Los permisos y las preguntas de los demás que esperan respuesta */
  requests = new Map()

  constructor(hello) {
    /** Donde puedes guardar lo tuyo. Tu carpeta no la toques: si cambia, la persona tiene que darla por buena otra vez. */
    this.data = hello.data
    /** La versión de Steerbar */
    this.version = hello.version
    /** En qué idioma está la tarjeta: `es`, `en`… Es siempre el de ahora: si la persona lo cambia, te avisa `language`. */
    this.language = hello.language
  }

  /* ---------- Si traes un agente ---------- */

  /**
   * Cuenta cómo está una conversación.
   * @param {string} id La tuya. Steerbar le pone delante el nombre del plugin.
   * @param {State} state
   * @param {string} [said] Lo último que ha escrito tu agente, entero. Si crece, crece; si es otro, se añade.
   */
  session(id, state = {}, said = '') {
    const fresh = !this.#told.has(id), told = this.#told.get(id) ?? { set: {}, said: '' }, set = {}
    for (const [name, value] of Object.entries(state)) {
      const now = JSON.stringify(value)
      if (now !== undefined && told.set[name] !== now) { told.set[name] = now; set[name] = value }
    }
    const talks = !!said && said !== told.said
    if (talks) told.said = said
    this.#told.set(id, told)
    if (fresh || talks || Object.keys(set).length) tell({ type: 'session', id, set, ...(talks && { said }) })
  }

  /** Esa conversación se ha cerrado */
  bye(id) {
    if (this.#told.delete(id)) tell({ type: 'bye', id })
  }

  /** Cierra las que no estén en la lista */
  only(open) {
    const kept = new Set(open)
    for (const id of [...this.#told.keys()]) if (!kept.has(id)) this.bye(id)
  }

  /**
   * Pide permiso o pregunta algo, y espera la respuesta. Hace falta `"can": ["ask"]`.
   *
   *   const { action } = await app.ask('1', { tool: 'Bash', input: { command: 'npm test' } }) ?? {}
   *   if (action === 'once') …
   *
   * @param {string} session
   * @param {{kind?:'permission'|'question'|'plan', tool?:string, input:object}} request
   * @returns {Promise<{action:'once'|'session'|'always'|'deny'|'answer'|'app', text?:string, answers?:object}|null>}
   *   `null` si ya no hace falta o no se ha podido enseñar. `app` es que prefiere contestar en tu agente.
   */
  ask(session, request, id = `p${RUN}-${++this.#count}`) {
    return new Promise(done => {
      this.#asked.set(id, done)
      tell({ type: 'ask', session, id, request })
    })
  }

  /** Ese permiso o esa pregunta ya se ha resuelto en otra parte */
  closed(id) {
    this.#asked.get(id)?.(null)
    if (this.#asked.delete(id)) tell({ type: 'closed', id, by: 'app' })
  }

  /** Enseña una captura. `data` es la imagen en base64 o en bytes. */
  image(session, data, { id = `i${RUN}-${++this.#count}`, mime = 'image/png', tool = '' } = {}) {
    tell({ type: 'image', session, id, mime, tool, data: typeof data === 'string' ? data : Buffer.from(data).toString('base64') })
  }

  /** Lo gastado de tu cuenta: `[{ kind: 'five_hour' | 'seven_day', percentUsed: 40, resetsAt: '2027-01-01T10:00:00Z' }]` */
  usage(limits) {
    tell({ type: 'usage', limits })
  }

  /* ---------- Si tienes páginas ---------- */

  /**
   * Las páginas que tienes, para la lista de la tarjeta y en ese orden. Al pulsar una se abre en una ventana aparte, y
   * lo que haya que hacer con ella te llega a `page`. Repetir lo mismo no cuesta nada.
   * @param {{id:string, title?:string, note?:string, at?:number, version?:string}[]} pages `note` son sus primeras
   *   palabras; `at`, cuándo se cambió, en milisegundos; `version`, algo que cambie cuando cambie su texto
   * @param {{new?:string, folder?:string}} [more] `new` es lo que pone en el botón de empezar otra: sin él, no lo hay.
   *   `folder` es donde están, si son archivos.
   */
  pages(pages, { new: another = '', folder = '' } = {}) {
    const news = { type: 'pages', new: another, folder, pages }, now = JSON.stringify(news)
    if (now === this.#listed) return
    this.#listed = now
    tell(news)
  }

  /* ---------- Lo que pasa ---------- */

  /**
   * Avisa a tu función cuando pasa algo.
   *
   * De tu agente: `message` {session, text}, la persona le ha escrito; `new` {text}, quiere empezar una
   * conversación, y puedes devolver su id. Si tu función falla, la tarjeta dice por qué.
   *
   * De los demás, si tu plugin escucha: `change` (conversación, lo que ha cambiado), `gone` (conversación),
   * `request` (permiso o pregunta) y `closed` (permiso o pregunta, quién la ha resuelto).
   *
   * De la tarjeta: `language` (idioma), si la persona lo cambia. Lo que ya habías contado sigue como estaba
   * hasta que lo vuelvas a contar.
   *
   * Si tu plugin pinta detrás de ella: `backdrop` {hwnd, pid, skin, captured, pieces}, dónde está cada pieza. Coloca
   * lo tuyo, haz que salga en las capturas solo si `captured` es `true`, y devuelve `true` si ya se ve. Sin piezas,
   * quítalo todo.
   *
   * Si tienes páginas: `page` {do, page, …}, lo que se te pide de una, de una en una. Devuelve la respuesta:
   *   `open` y `save` {text, version} → { page: {id, title, text, version, at} }. Sin `page`, `save` es una nueva.
   *   `attach` {mime, data} → { src }, cómo se nombra esa imagen en el texto. `picture` {src} → { mime, data }.
   *   `close` y `delete` → nada. En `data`, los bytes van en base64; los tuyos, como quieras.
   * Si algo sale mal, lanza un error: la persona lee su mensaje.
   */
  on(what, ear) {
    this.#ears.set(what, [...this.#ears.get(what) ?? [], ear])
    return this
  }

  #emit(what, ...news) {
    for (const ear of this.#ears.get(what) ?? []) {
      Promise.resolve().then(() => ear(...news)).catch(e => console.error(e))
    }
  }

  async #deliver({ type, session, id, text }) {
    const [ear] = this.#ears.get(type) ?? []
    let late = false
    const work = (async () => {
      if (!ear) throw new Error('este plugin no recibe mensajes')
      return ear({ session, text })
    })()
    // Contestar puede llevarle un rato: el mensaje ya le ha llegado
    const wait = new Promise(done => setTimeout(done, LONG)).then(() => { late = true })
    try {
      const made = await Promise.race([work, wait])
      tell({ type: 'result', session: session ?? (typeof made === 'string' ? made : undefined), id, status: 'delivered' })
      if (late) await work
    } catch (e) {
      console.error(e)
      if (!late) tell({ type: 'result', session, id, status: 'refused', reason: String(e?.message ?? e) })
    }
  }

  /** De una en una, y siempre la última: las que lleguen mientras tanto ya no son verdad */
  #paint(frame) {
    const next = !this.#frame
    this.#frame = frame
    clearTimeout(this.#lease)
    if (frame.pieces.length) this.#lease = setTimeout(() => this.#paint({ hwnd: 0, pieces: [] }), LEASE)
    if (!next) return
    this.#painted = this.#painted.then(async () => {
      const now = this.#frame
      let ready = false
      this.#frame = null
      try { ready = !!await this.#ears.get('backdrop')?.[0](now) } catch (e) { console.error(e) }
      tell({ type: 'backdrop', ready, captured: !!now.captured })
    })
  }

  /** De una en una: guardar y cerrar la misma página no se pueden cruzar */
  #turn({ type, ask, ...order }) {
    this.#paged = this.#paged.then(async () => {
      let made
      try {
        const [ear] = this.#ears.get('page') ?? []
        if (!ear) throw new Error('este plugin no tiene páginas')
        made = await ear(order)
        if (made?.data && typeof made.data !== 'string') made = { ...made, data: Buffer.from(made.data).toString('base64') }
      } catch (e) {
        console.error(e)
        made = { error: String(e?.message ?? e) }
      }
      tell({ type, ask, ...made })
    })
  }

  /** @internal */
  hear(news) {
    switch (news.type) {
      case 'message': case 'new': this.#deliver(news); break
      case 'page': this.#turn(news); break
      case 'language': this.#emit('language', this.language = news.language); break
      case 'backdrop': this.#paint(news); break
      case 'answer': {
        const done = this.#asked.get(news.request)
        this.#asked.delete(news.request)
        if (news.answer) tell({ type: 'closed', id: news.request, by: 'steerbar' })
        done?.(news.answer)
        break
      }
      case 'now': {
        // Cómo está todo. Llega al empezar, y otra vez si te has quedado atrás
        const gone = new Set(this.sessions.keys())
        for (const { id, online, set, text } of news.sessions) {
          gone.delete(id)
          this.#change(id, { ...set, online, text: text.add })
        }
        for (const id of gone) this.hear({ type: 'gone', session: id })
        for (const id of [...this.requests.keys()]) if (!news.requests.some(r => r.id === id)) this.hear({ type: 'closed', request: id, by: 'app' })
        for (const request of news.requests) if (!this.requests.has(request.id)) this.hear({ type: 'request', request })
        break
      }
      case 'session': this.#change(news.session, { ...news.set, online: news.online }); break
      case 'text': this.#change(news.session, { text: (this.sessions.get(news.session)?.text ?? '').slice(0, news.at) + news.add }); break
      case 'gone': {
        const one = this.sessions.get(news.session)
        if (this.sessions.delete(news.session)) this.#emit('gone', one)
        break
      }
      case 'request': this.requests.set(news.request.id, news.request); this.#emit('request', news.request); break
      case 'closed': {
        const one = this.requests.get(news.request)
        if (this.requests.delete(news.request)) this.#emit('closed', one, news.by)
        break
      }
    }
  }

  #change(id, set) {
    const one = this.sessions.get(id) ?? { id, text: '' }
    this.sessions.set(id, Object.assign(one, set))
    this.#emit('change', one, set)
  }
}

/** Espera a que Steerbar salude y se queda escuchándola. Cuando ella se cierra, tu programa termina. */
export function open() {
  return new Promise(ready => {
    let app, rest = ''
    const take = line => {
      let news
      try { news = JSON.parse(line) } catch { return }
      if (!news || typeof news !== 'object') return
      if (app) app.hear(news)
      else ready(app = new Steerbar(news))
    }
    // Cada línea acaba en \n y en nada más: `readline` también parte por otros signos, que pueden ir en un texto
    process.stdin.setEncoding('utf8')
    process.stdin.on('data', part => {
      const lines = (rest + part).split('\n')
      rest = lines.pop()
      lines.forEach(take)
    }).on('close', () => process.exit(0))
    process.stdout.on('error', () => process.exit(0))
  })
}
