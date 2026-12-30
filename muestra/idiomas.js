'use strict'
/* Steerbar · idiomas. Solo se buscan claves de Steerbar. Los valores que vienen de fuera
   se insertan una vez, como texto, sin interpretar llaves ni etiquetas. */

function browserLanguage() {
  for (let tag of navigator.languages) {
    while (tag) {
      const match = Object.keys(catalogs).find(code => code.toLowerCase() === tag.toLowerCase())
      if (match) return match
      const end = tag.lastIndexOf('-')
      if (end < 0) break
      tag = tag.slice(0, end)
    }
  }
  return 'en'
}
const validLanguage = id => typeof id === 'string' && Object.hasOwn(catalogs, id) ? id : 'auto'
let systemLanguage = browserLanguage()
let locale, number, short, when, joined, plurals

function tr(id, values = {}) {
  const messages = catalogs[locale].messages
  const phrase = Object.hasOwn(messages, id) && messages[id] || catalogs.en.messages[id]
  if (!phrase) return id
  const text = typeof phrase === 'string' ? phrase : phrase[plurals.select(values.count)] ?? phrase.other
  if (!text.includes('{')) return text
  return text.replace(/\{(\w+)\}/g, (_, key) => {
    const value = values[key]
    return typeof value === 'number' ? number.format(value) : value ?? ''
  })
}

function applyLanguage(choice) {
  locale = validLanguage(choice) === 'auto' ? systemLanguage : choice
  if (!Object.hasOwn(catalogs, locale)) locale = 'en'
  document.documentElement.lang = locale
  number = new Intl.NumberFormat(locale, { useGrouping: 'always', maximumFractionDigits: 0 })
  short = new Intl.NumberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 })
  when = new Intl.DateTimeFormat(locale, { weekday: 'long', hour: '2-digit', minute: '2-digit' })
  joined = new Intl.ListFormat(locale, { type: 'conjunction' })
  plurals = new Intl.PluralRules(locale)
  for (const e of document.querySelectorAll('[data-label]')) e.title = e.ariaLabel = tr(e.dataset.label)
  for (const e of document.querySelectorAll('[data-aria]')) e.ariaLabel = tr(e.dataset.aria)
  for (const e of document.querySelectorAll('[data-title]')) e.title = tr(e.dataset.title)
  for (const e of document.querySelectorAll('[data-text]')) e.textContent = tr(e.dataset.text)
}

/* El nombre o la descripción de un plugin o de una apariencia, en el idioma de la tarjeta si quien lo ha hecho los ha
   traducido. En la barra, un agente se llama siempre igual. */
const textOf = (x, what) => (x.translations?.[locale] ?? x.translations?.[locale.split('-')[0]])?.[what] || x[what]

// La muestra y el núcleo sin ventana se usan también en la web y en las pruebas en español.
applyLanguage('es')

// El núcleo manda el motivo en español y con sus datos ya puestos. Cada texto `error.…` sirve de molde: se
// reconoce el suyo y se le sacan los datos, para ponerlos en el otro idioma. Se reconocen solo sus errores,
// sin cambiar el protocolo ni buscar coincidencias en las conversaciones.
const reasons = new Map(), molds = []
// Un nombre entre comillas acaba donde se cierran. Si no, «tema.json»: «fondo» no vale sería un solo nombre
const slot = (name, before) => name === 'app' ? '(ChatGPT|Claude)' : before.endsWith('«') ? '([^»]*)' : '(.*?)'
for (const [id, source] of Object.entries(catalogs.es.messages)) {
  if (!id.startsWith('error.')) continue
  const parts = source.split(/\{(\w+)\}/)      // un trozo de texto, un hueco, otro trozo…
  if (parts.length === 1) { reasons.set(source, id); continue }
  const shape = parts.map((part, i) => i % 2 ? slot(part, parts[i - 1]) : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('')
  molds.push({ id, names: parts.filter((_, i) => i % 2), shape: new RegExp('^' + shape + '$', 's') })
}

function explain(reason) {
  if (locale === 'es' || !reason || typeof reason !== 'string') return reason
  if (reasons.has(reason)) return tr(reasons.get(reason))
  for (const { id, names, shape } of molds) {
    const found = shape.exec(reason)
    // En `detail`, un motivo puede llevar otro dentro
    if (found) return tr(id, Object.fromEntries(names.map((name, i) => [name, name === 'detail' ? explain(found[i + 1]) : found[i + 1]])))
  }
  return reason
}
