'use strict'
/* Steerbar · leer en voz alta
   Dice lo que cuenta el agente con una voz que vive en este ordenador, sin internet: su respuesta y, mientras
   trabaja, lo que va escribiendo. Se descarga aparte, desde Ajustes › Voz. Mientras habla, la cara mueve la boca. */

/* `reading` es lo que suena; `asked`, lo que se ha pedido y el núcleo aún no ha empezado; `about`, lo último que se
   ha pedido: el error es de eso */
const aloud = { state: '', voices: [], size: 0, done: 0, reading: null, asked: '', about: '', error: '' }
const TRYOUT = 'muestra'     // lo que suena al probar una voz, que no es la respuesta de nadie
let upNext = []              // lo que espera a que acabe lo que suena
let hushed = ''              // lo que sonaba la última vez que la has callado
const answerId = (session, turn) => session + ' ' + turn
const idOf = s => answerId(s.id, s.turn?.id)
/* Lo que cuenta mientras trabaja se llama como su respuesta y, detrás, por dónde va */
const isOf = (reading, id) => !!reading && (reading === id || reading.startsWith(id + ' '))
const beingRead = s => !!s && isOf(aloud.reading, idOf(s))

/* Las órdenes, de una en una: «para» no puede llegar antes que «lee» */
let readWishes = Promise.resolve()
const wishRead = (wish, more) => readWishes = readWishes.then(() => api('/ui/read', { do: wish, ...more }))

const hasVoice = () => aloud.state === 'ready' || aloud.state === 'reading'
const canRead = () => preferences.reads && hasVoice()
const readerVoice = () => aloud.voices.find(v => v.id === preferences.voice) ?? aloud.voices.find(v => v.language === locale) ?? aloud.voices[0]

/* Lo de los ajustes: si no se puede, se dice allí */
const askRead = wish => wishRead(wish).then(r => { if (!r.ok) { aloud.error = r.reason; refresh() } })

/* Lo que ya estuviera sonando se calla */
async function sound(id, text) {
  Object.assign(aloud, { reading: id, asked: id, about: id, error: '' })
  refresh()
  const r = await wishRead('read', { id, text, voice: readerVoice().id, tuned: preferences.tuned, volume: preferences.volume })
  if (r.ok || aloud.reading !== id) return
  upNext = []
  Object.assign(aloud, { reading: null, asked: '', error: r.reason })
  refresh()
}
/* Lo que pides tú: ahora mismo, y se olvida lo que esperaba */
function recite(id, text) {
  upNext = []
  sound(id, text)
}

/* Se calla, si es esa la que suena */
function hush(id = aloud.reading) {
  if (!isOf(aloud.reading, id)) return
  upNext = []
  Object.assign(aloud, { reading: null, asked: '' })
  FaceMotion.speak()
  wishRead('stop')
  refresh()
}
/* La callas tú: lo que siga contando en este turno ya no se oye. Su respuesta, sí. */
function shush() {
  hushed = aloud.reading
  hush()
}

document.addEventListener('news', ({ detail: m }) => {
  if (m.type === 'mouth') { if (aloud.reading) FaceMotion.speak(m.shape) }
  else if (m.type === 'reader') readerNews(m)
  else if (m.type === 'hello' && m.reader) {
    upNext = []
    aloud.asked = ''
    readerNews(m.reader)
  }
})

function readerNews({ state: now, voices = aloud.voices, size = aloud.size, done = 0, reading = null, error = '' }) {
  if (now !== aloud.state) aloud.error = ''
  Object.assign(aloud, { state: now, voices, size, done, error: error || aloud.error })
  refresh()
  // El final de una puede llegar cuando ya se ha pedido la siguiente
  if (aloud.asked && reading !== aloud.asked) return
  Object.assign(aloud, { reading, asked: '' })
  if (reading) return
  FaceMotion.speak()
  if (error) upNext = []
  readNext()
}

/* ---------- Mientras trabaja ---------- */

/* Cada texto se lee cuando ya está entero: porque ha empezado otra cosa o porque lleva un rato sin crecer */
const WRITTEN = 1500         // ms sin crecer
const NEARLY = 250           // con otra cosa ya en marcha basta con esto: su final puede venir justo detrás
const BEHIND = 500           // letras que pueden esperar su turno, como medio minuto. Más, y ya no es lo que está haciendo.

const isActing = s => s.pace?.phase === 'tool' || s.tools.some(t => !t.end && !t.agent)
/* Las letras que lleva Claude Code en este paso, sean de un texto o del comando que viene detrás */
const typedBy = s => s.pens?.find(p => p.id.startsWith('/'))?.chars ?? 0
/* Se oye lo de la conversación que ves en la tarjeta: con la respuesta de otra delante, tampoco */
const mayNarrate = s => canRead() && preferences.steps && s === shown(app) && !result && s.status !== 'idle' && !s.turn?.end && !s.auto && !talk.on && !isOf(hushed, idOf(s))

/* Lleva la cuenta en `s.narrated`: dónde empieza el texto de ahora (`from`) y hasta qué letra se ha visto (`upTo`) y se
   ha oído (`heard`). Sin `news` es lo que ya estaba dicho al conectar: no se lee, ni lo que esté a medias. */
function watchProgress(s, news = true) {
  if (!s.textTurn) return
  let n = s.narrated
  if (!news || n?.turn !== s.textTurn) {
    clearTimeout(n?.timer)
    // De una conversación que aparece cuando ya iba por la mitad solo cuenta lo último
    const upTo = news && n ? 0 : news || s.text.length === s.textFrom ? s.textFrom : Infinity
    n = s.narrated = { turn: s.textTurn, from: s.textFrom, upTo, heard: 0, size: 0, typed: 0, acting: false }
  }
  if (s.textFrom !== n.from) {
    narrate(s, s.textFrom)
    n.from = n.upTo = s.textFrom
  }
  const was = n.acting, size = s.text.length, typed = typedBy(s), grown = size !== n.size
  if (grown) Object.assign(n, { size, typed })
  n.acting = isActing(s) || typed > n.typed
  if (!grown && (was || !n.acting)) return
  clearTimeout(n.timer)
  // Una ventana se lee a ratos: que su texto no crezca no quiere decir que haya acabado
  const far = s.id.startsWith('ventana-')
  if (size > n.upTo && (n.acting || !far)) n.timer = setTimeout(() => narrate(s, s.text.length), n.acting && !far ? NEARLY : WRITTEN)
}

function narrate(s, to) {
  const n = s.narrated, text = s.text.slice(n.upTo, to).trim()
  n.upTo = Math.max(n.upTo, to)
  if (!text || !mayNarrate(s)) return
  upNext.push({ s, id: idOf(s) + ' ' + to, text, to })
  while (upNext.length > 1 && sum(upNext, x => x.text.length) > BEHIND) upNext.shift()
  readNext()
}

function readNext() {
  while (!aloud.reading && upNext.length) {
    const { s, id, text, to } = upNext.shift()
    if (to) {
      if (!mayNarrate(s)) continue
      s.narrated.heard = to
    }
    sound(id, text)
  }
}

/* ---------- En la respuesta ---------- */

/* La que hay abierta, si ya está entera */
function openAnswer() {
  const s = panel === 'result' ? sessions.get(result.session) : panel === 'final' ? shown(app) : null
  return s?.status === 'idle' && resultText(s) ? s : null
}
const unread = s => s && aloud.error && aloud.about === idOf(s) ? explain(aloud.error) : ''

/* Hasta que acaba el turno no se sabe si un texto es la respuesta, así que puede haberse leído ya: queda el resto */
function unheard(s) {
  const text = resultText(s).trim(), all = s.text.trimEnd(), n = s.narrated
  return n?.heard && n.turn === s.turn.id && all.endsWith(text) && n.heard > all.length - text.length ? all.slice(n.heard).trim() : text
}

/* Una respuesta acaba de salir: se lee en cuanto termine lo que esté sonando. Solo la primera vez: si un permiso la
   aparta un momento, al volver no empieza otra vez. */
function greet(n) {
  const s = sessions.get(n.session), text = unheard(s)
  if (preferences.aloud && canRead() && !n.greeted) upNext = text ? [{ s, id: idOf(s), text }] : []
  n.greeted = true
  readNext()
}

/* Se lee mientras siga trabajando, o mientras la respuesta esté abierta o esperando a volver. Al cerrarla, o al
   contestar, se calla. */
const stillThere = reading => reading === TRYOUT ? inSettings('voice') && setting.sheet === 'read'
  : [openAnswer(), ...results().map(n => sessions.get(n.session)), ...[...sessions.values()].filter(s => s.status !== 'idle' || !s.turn?.end)].some(beingRead)

function drawReading() {
  if (aloud.reading && !stillThere(aloud.reading)) hush()
  const s = canRead() ? openAnswer() : null, on = beingRead(s), b = $('speak')
  b.hidden = !s
  once('speak', on, () => b.replaceChildren(icon(on ? 'stop' : 'speak')))
  b.classList.toggle('on', on)
  b.title = b.ariaLabel = tr(on ? 'read.stop' : 'read.title')
  // Con otra cosa delante, se calla desde la barra
  $('hush').hidden = !aloud.reading || on || aloud.reading === TRYOUT
  if (loudBy && !loudHeld && !loudBy.getClientRects().length) showLoud(null)
}
$('speak').onclick = () => {
  const s = openAnswer()
  if (!s) return
  if (beingRead(s)) shush()
  else recite(idOf(s), resultText(s))
}
$('hush').onclick = shush

/* ---------- El volumen ----------
   Con el ratón un momento encima del altavoz, o del botón de callar, sale su barra. Está también en los
   ajustes. El de Windows no se toca. */

const LOUD_IN = 300, LOUD_OUT = 250  // ms: lo que tarda en salir y lo que espera a que llegues hasta ella
const loud = $('loud')
let loudBy = null, loudTimer = 0, loudHeld = false, telling = false

function paintVolume(box) {
  const range = box.querySelector('input'), level = Math.round(preferences.volume * 100)
  range.value = level
  range.style.setProperty('--level', level + '%')
  box.querySelector('output').textContent = new Intl.NumberFormat(locale, { style: 'percent' }).format(preferences.volume)
}
/* Al arrastrar, solo sale lo último: las órdenes van de una en una */
function tellVolume() {
  if (telling || !aloud.reading) return
  telling = true
  readWishes.then(() => { telling = false; wishRead('volume', { volume: preferences.volume }) })
}
function volumeBar(box, done) {
  const range = box.querySelector('input')
  Object.assign(range, { min: 0, max: 100, step: 5 })
  range.oninput = () => { preferences.volume = range.value / 100; paintVolume(box); tellVolume() }
  range.onchange = () => { saveView(); done?.() }
  paintVolume(box)
}
volumeBar(loud)

function showLoud(by) {
  clearTimeout(loudTimer)
  loudBy = by
  loud.hidden = !by
  if (by) {
    document.dispatchEvent(new Event('loud'))    // la pista se quita: iría en el mismo sitio
    paintVolume(loud)
    // En la respuesta cuelga del botón, de pie: a su lado está el título
    const below = by === $('speak')
    loud.classList.toggle('upright', below)
    const r = by.getBoundingClientRect(), w = loud.offsetWidth, h = loud.offsetHeight
    const x = below ? r.left + (r.width - w) / 2 : stage.classList.contains('izquierda') ? r.right + 6 : r.left - 6 - w
    const y = !below ? r.top + (r.height - h) / 2 : r.bottom + 4 + h > innerHeight - 6 ? r.top - 4 - h : r.bottom + 4
    loud.style.left = Math.round(clamp(x, 6, innerWidth - 6 - w)) + 'px'
    loud.style.top = Math.round(y) + 'px'
  }
  shape()
}
function closeLoudSoon() {
  clearTimeout(loudTimer)
  loudTimer = setTimeout(() => { if (loudBy && !loudHeld) showLoud(null) }, LOUD_OUT)
}
for (const b of [$('speak'), $('hush')]) {
  b.addEventListener('pointerenter', () => { clearTimeout(loudTimer); if (loudBy !== b) loudTimer = setTimeout(showLoud, LOUD_IN, b) })
  b.addEventListener('pointerleave', closeLoudSoon)
}
loud.addEventListener('pointerenter', () => clearTimeout(loudTimer))
loud.addEventListener('pointerleave', closeLoudSoon)
loud.addEventListener('pointerdown', () => { loudHeld = true })
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => {
  if (!loudHeld) return
  loudHeld = false
  if (!loud.matches(':hover') || !loudBy?.getClientRects().length) closeLoudSoon()
})
document.addEventListener('mouse', e => { if (!e.detail) closeLoudSoon() })

/* En los ajustes, al soltarla se oye cómo queda */
function volumeRow() {
  const row = el('label', 'volume'), range = el('input')
  range.type = 'range'
  row.append(el('b', '', tr('read.volume')), el('output'), range)
  volumeBar(row, () => { if (!aloud.reading) trySample() })
  return row
}

/* ---------- En los ajustes ---------- */

const countryOf = v => /^[a-z]{2}-[A-Z]{2}$/.test(v.variety) ? v.variety : v.language
const readerName = v => tr(v.woman ? 'read.woman' : 'read.man', { language: languageOf(countryOf(v)) })
const trySample = () => recite(TRYOUT, readerVoice().sample)
/* La voz y el efecto se eligen de oído: al cambiarlos, suenan */
function choose(change) {
  Object.assign(preferences, change)
  saveView()
  trySample()
}

/* Apagada no hay altavoz en las respuestas ni lee nada. Si aún no está descargada, al encenderla se ofrece. */
function switchReading(yes) {
  preferences.reads = yes
  saveView()
  if (!yes) {
    hush()
    if (aloud.state === 'installing') wishRead('pause')
  }
  showSheet('read', yes)
}

const readingData = () => [aloud, preferences.reads, preferences.voice, preferences.tuned, preferences.aloud, preferences.steps]
function readingRow() {
  if (!aloud.voices.length) return []
  const on = preferences.reads && aloud.state !== 'missing', name = readerName(readerVoice())
  const { note, alert } = howIs(aloud, 'read', aloud.size, on && (preferences.tuned ? tr('read.withCore', { voice: name }) : name))
  return folder('read', icon('speak'), tr('read.title'), note, { on, flip: switchReading, alert }, readerRows)
}

function readerRows() {
  const rows = wrong(explain(aloud.error)), size = megas(aloud.size)
  const remove = () => button(tr('read.remove', { size }), 'link', () => askRead('remove'))
  if (aloud.state === 'installing') rows.push(...downloading(aloud, () => wishRead('pause')))
  else if (canRead()) {
    const on = aloud.reading === TRYOUT, flip = key => () => { preferences[key] = !preferences[key]; saveView() }
    rows.push(
      item(tr('read.voice'), readerName(readerVoice()), false, () => openSettings('voice', 'read', 'reader')),
      volumeRow(),
      option('tuned', tr('read.core'), tr('read.coreNote'), preferences.tuned, () => choose({ tuned: !preferences.tuned })),
      option('steps', tr('read.steps'), tr('read.stepsNote'), preferences.steps, flip('steps')),
      option('aloud', tr('read.auto'), tr('read.autoNote'), preferences.aloud, flip('aloud')),
      button(tr(on ? 'read.stop' : 'read.try'), 'wide quiet', on ? () => hush() : trySample),
      el('p', 'hint', tr('read.credit')),
      remove())
  } else if (hasVoice()) rows.push(el('p', 'hint', tr('read.info')), remove())
  else rows.push(
    el('p', 'hint', tr('read.info')),
    button(tr('voice.download', { size }), 'wide', () => { preferences.reads = true; saveView(); askRead('install') }),
    el('p', 'hint', tr('read.from', { languages: inWords([...new Set(aloud.voices.map(v => v.language))]) })))
  return rows
}

/* Las del idioma de la tarjeta, primero */
function readerVoices() {
  const now = readerVoice(), near = v => v.language === locale
  const list = aloud.voices.map(v => [v, readerName(v)]).sort(([x, a], [y, b]) => near(y) - near(x) || a.localeCompare(b, locale))
  return [goBack('read'), el('p', 'hint', tr('read.others')), ...wrong(explain(aloud.error)), ...list.map(([v, name]) =>
    entry(mark(v === now ? 'done' : ''), name, el('span', '', tr(v === now ? 'voice.using' : 'voice.use')), '', () => choose({ voice: v.id })))]
}
