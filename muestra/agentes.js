'use strict'
/* Steerbar · los agentes
   Claude y ChatGPT vienen con Steerbar. A los demás los trae un plugin cada uno, y para el resto de
   la tarjeta son iguales: un botón, un color, sus conversaciones y lo que se puede hacer con él. */

/* `own`: it is built in and has its window on this computer. `can`: what can be done from here, which is
   writing to it (`write`) and starting conversations (`new`). `on`: whether Steerbar follows it. None leaves
   the list even when turned off, because everything else refers to them by their position in it. */
const APPS = [
  { id: 'claude', name: 'Claude', color: '#ffad83', own: true, on: true, can: ['write', 'new'] },
  { id: 'chatgpt', name: 'ChatGPT', color: '#82b7ff', own: true, on: true, can: ['write', 'new'] },
]
const PLAIN = '#b4b4b4'      // el de uno que no dice su color
const may = (a, what) => APPS[a].can.includes(what)
const buttonOf = a => APPS[a].button ??= $(APPS[a].id)

/* El puesto de un agente. Al que no se conoce se le hace sitio con un aspecto neutro: lo suyo no
   puede salir como si fuera de Claude. Solo el plugin de Claude cuenta algo sin decir de quién es. */
function seat(id) {
  id ||= 'claude'
  const at = APPS.findIndex(app => app.id === id)
  if (at >= 0) return at
  const a = APPS.push({ id, name: id[0].toUpperCase() + id.slice(1), color: PLAIN, can: [] }) - 1
  state.push(newState())
  const b = APPS[a].button = el('button')
  b.type = 'button'
  // Con «app-» delante: el nombre lo elige quien hace el plugin, y podría ser el de otra pieza de aquí
  b.id = 'app-' + id
  b.hidden = true
  b.append(iconOf(a), el('i'))
  $('apps').append(b)
  wire(a)
  return a
}
const appOf = s => seat(s?.app)
const appOfId = id => appOf(sessions.get(id))

/* Which built-in ones are on, according to the core, and the state of what Steerbar adds to them */
function setHouse(m) {
  for (const one of APPS) if (one.own) one.on = m.agents?.[one.id] !== false
  plugin = m.plugin
  gpt = m.chatgpt
}

/* The plugins that are on, according to the core, and in the same order */
function setAgents(list) {
  for (const app of APPS) if (!app.own) app.on = false
  let place = APPS.filter(app => app.own).length
  for (const { id, name, color, icon, can, print } of list) {
    const a = seat(id), app = APPS[a]
    if (app.own) continue
    const drawn = app.icon === icon && app.print === print && app.name === name
    Object.assign(app, { name, color: color || PLAIN, icon, can: can ?? [], print, on: true })
    app.button.style.setProperty('--own', app.color)
    if (!drawn) app.button.firstElementChild.replaceWith(iconOf(a))
    const there = $('apps').children[place++]
    if (there !== app.button) $('apps').insertBefore(app.button, there ?? null)
  }
}

/* Which ones show on the bar. One that is off, never. For the built-in ones it depends on whether they are on
   this computer (`devices`), and one with an open conversation always shows. */
function syncApps() {
  APPS.forEach((one, a) => {
    const st = state[a]
    if (one.own && !one.on) return buttonOf(a).hidden = true
    if (one.own && !devices) return buttonOf(a).hidden = false
    buttonOf(a).hidden = !(ofApp(a).some(s => s.online) || (one.own
      ? devices[one.id] || st.draft || st.pinned || st.notices.some(needsReply) || (one.id === 'claude' ? plugin === 'ok' : gpt.hooks !== 'none')
      : one.on))
  })
  const off = APPS[app].own && !APPS[app].on
  if (buttonOf(app).hidden && (off || !input.value && !panel)) {
    const first = connected()[0]
    if (first !== undefined) { state[app].draft = input.value; app = first; input.value = state[first].draft }
  }
}
const connected = () => APPS.map((_, a) => a).filter(a => !buttonOf(a).hidden)
/* With only one there is nothing to choose from: when collapsed, hovering shows nothing else. A plugin with its own
   pages (paginas.js) is one more. */
const alone = () => !!devices && connected().length + homesOn().length <= 1

/* Which one the card opens with: the one waiting for you; otherwise, the last one you looked at and, just after
   opening, the one with the most recent conversation */
let looked = false
function lastUsed() {
  const all = connected(), waits = all.filter(a => state[a].notices.some(needsReply)), when = a => Math.max(0, ...ofApp(a).map(s => s.turn?.at ?? 0))
  if (waits.length) return waits.includes(app) ? app : waits[0]
  if (looked && all.includes(app)) return app
  return all.sort((x, y) => when(y) - when(x) || (y === app) - (x === app))[0]
}

/* Viste la tarjeta, o la isla de al lado, con el color de un agente y con la apariencia elegida */
function dress(node, a) {
  const { id, color } = APPS[a]
  if (node.dataset.app !== id) node.dataset.app = id
  if (node.style.getPropertyValue('--own') !== color) node.style.setProperty('--own', color)
  wear(node, id)
}

/* ---------- Su dibujo ---------- */

const iconOf = a => { const app = APPS[a]; return app.own ? icon(app.id) : emblem(app) }
