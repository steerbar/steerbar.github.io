'use strict'
/* Steerbar · lo que elige la persona
   Se guarda en este ordenador. Los títulos originales de los agentes se conservan. */
/* `welcomed` es falso mientras no se terminen los primeros pasos. `dictates` y `reads` son los dos interruptores de
   Voz. De leer: con qué voz (vacío, la del idioma de la tarjeta), si lleva el efecto Núcleo y qué lee sin pedírselo,
   la respuesta (`aloud`) y lo que va contando mientras trabaja (`steps`). `volume` va de 0 a 1. */
const preferences = { aliases: new Map(), width: 330, welcomed: true, language: 'auto', shortTitles: true, dictates: true, reads: true, voice: '', tuned: false, aloud: true, steps: true, volume: 1 }
let devices = null, settingsLoaded = false, restoring = Promise.resolve(), writingSettings = Promise.resolve(), settingError = ''
const sessionRef = s => JSON.stringify([APPS[appOf(s)].id, s.id])
const originalName = s => s.name || s.title || s.project || APPS[appOf(s)].name
function saveView() {
  if (shell && settingsLoaded) {
    const value = { ...preferences, aliases: Array.from(preferences.aliases) }
    writingSettings = writingSettings.then(async () => {
      const r = await api('/ui/shell', { action: 'preferences', value })
      settingError = r.ok ? '' : r.reason
      refresh()
    })
  }
  refresh()
}

async function restoreView() {
  if (!shell || settingsLoaded) return
  const r = await api('/ui/shell', { action: 'preferences' })
  if (!r.ok) { settingError = r.reason; applyLanguage('auto'); refresh(); return }
  const v = r.value
  systemLanguage = r.systemLanguage ?? browserLanguage()
  preferences.language = validLanguage(v?.language)
  applyLanguage(preferences.language)
  if (v && typeof v === 'object') {
    if (Array.isArray(v.aliases)) preferences.aliases = new Map(v.aliases.filter(x => Array.isArray(x) && x.length === 2 && x.every(y => typeof y === 'string')))
    if (Number.isFinite(v.width)) resizeCard(v.width)
    for (const key of ['shortTitles', 'dictates', 'reads', 'voice', 'tuned', 'aloud', 'steps']) if (typeof v[key] === typeof preferences[key]) preferences[key] = v[key]
    if (Number.isFinite(v.volume)) preferences.volume = clamp(v.volume, 0, 1)
  }
  // Quien ya la usaba antes de que los hubiera no los necesita
  preferences.welcomed = !!v && v.welcomed !== false
  settingsLoaded = true
  if (!preferences.welcomed) startSetup()
  refresh()
}

async function detectApps() {
  if (!shell) return
  const r = await api('/ui/shell', { action: 'providers' })
  if (r.ok && typeof r.claude === 'boolean' && typeof r.chatgpt === 'boolean') {
    devices = { claude: r.claude, chatgpt: r.chatgpt }
    refresh()
  }
}

let editingSession = ''
/* On right-clicking its tab: open another one beside it and rename it */
function editSession(s) {
  if (!s) return
  editingSession = s.id
  if (panel === 'personal') panel = ''
  openPanel('personal')
}

function localPanel() {
  const s = sessions.get(editingSession)
  if (!s) return [el('p', 'muted', tr('session.closed'))]
  const id = sessionRef(s)
  const field = el('input', 'alias')
  field.type = 'text'
  field.autocomplete = 'off'
  field.ariaLabel = tr('session.alias')
  field.maxLength = 100
  field.value = preferences.aliases.get(id) || ''
  field.placeholder = originalName(s)
  field.onpointerdown = () => window_('focus')
  field.onblur = releaseTypingFocus
  const apply = () => {
    const next = field.value.trim()
    if (next && next !== originalName(s)) preferences.aliases.set(id, next)
    else preferences.aliases.delete(id)
    field.blur()
    saveView()
    openPanel('')
  }
  field.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); apply() } }
  const tools = el('div', 'session-tools')
  tools.append(button(tr('session.save'), 'link', apply), button(tr('session.reset'), 'link', () => { field.value = ''; apply() }))
  return [looseTalks(tr('tabs.another'), tr('session.title')), el('div', 'muted', tr('session.local', { name: originalName(s) })), field, tools]
}

let desktopOptions = {}, choosing = false

async function syncOptions(change = {}) {
  if (!shell || choosing) return
  choosing = true
  const r = await api('/ui/shell', { action: 'options', ...change })
  choosing = false
  if (r.ok) desktopOptions = r
  else settingError = r.reason
  refresh()
}

function optionToggles() {
  if (!shell) return []
  const toggle = (name, label, note = '') => {
    const row = option(name, label, note, !!desktopOptions[name], () => syncOptions({ [name]: !desktopOptions[name] }))
    row.disabled = typeof desktopOptions[name] !== 'boolean'
    return row
  }
  return [
    toggle('captured', tr('options.capture')),
    toggle('gesture', tr('options.move')),
    toggle('updates', tr('options.updates'), desktopOptions.version && tr('options.version', { version: desktopOptions.version })),
  ]
}

function sizeChoices() {
  const size = el('div', 'session-tools')
  for (const [label, width] of [[tr('options.small'),294], [tr('options.normal'),330], [tr('options.wide'),400]]) {
    const b = button(label, 'link', () => { resizeCard(width, true); saveView() })
    b.ariaPressed = String(preferences.width === width)
    size.append(b)
  }
  return size
}

function languageChoices() {
  const box = el('div', 'session-tools languages')
  box.setAttribute('role', 'group')
  box.ariaLabel = tr('language.title')
  const labels = [['auto', tr('language.auto')], ...Object.entries(catalogs).map(([id, c]) => [id, c.name])]
  for (const [id, label] of labels) {
    const b = button(label, 'link', () => {
      if (preferences.language === id && locale === (id === 'auto' ? systemLanguage : id)) return
      preferences.language = id
      applyLanguage(id)
      saveView()
    })
    b.ariaPressed = String(id === preferences.language)
    b.dataset.language = id
    if (id !== 'auto') b.lang = id
    box.append(b)
  }
  return [el('h3', '', tr('language.title')), box]
}

function resizeCard(n, notify = true) {
  const width = Math.round(clamp(n, 294, 400))
  preferences.width = width
  stage.style.setProperty('--card', width + 'px')
  stage.classList.toggle('compact', width < 318)
  stage.classList.toggle('wide-card', width >= 364)
  if (notify && shell) locate('where', { width })
  refresh()
  shape()
}
