'use strict'
/* Steerbar · lo que llega del núcleo
   La conexión, y qué cambia con cada novedad. */

/* ---------- Conexión con el núcleo ---------- */

/* La clave llega detrás de # y se quita de la barra de direcciones nada más leerla */
const key = location.hash.slice(1) || (location.protocol === 'http:' && sessionStorage.getItem('steerbar')) || ''
let awaitingSnapshot = !!key
const BORN = Date.now()
if (location.hash) {
  sessionStorage.setItem('steerbar', key)
  history.replaceState(null, '', location.pathname)
}
const headers = { authorization: 'Bearer ' + key }

let api = async (path, body) => {
  try {
    const r = await fetch(path, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const data = await r.json().catch(() => ({}))
    return r.ok ? { ok: true, ...data } : { ok: false, reason: explain(data.reason) || tr('network.unavailable') }
  } catch {
    return { ok: false, reason: tr('network.unavailable') }
  }
}
let download = async id => {
  const r = await fetch('/ui/image/' + encodeURIComponent(id), { headers })
  return r.ok ? URL.createObjectURL(await r.blob()) : ''
}
let downloadArt = async (plugin, file) => {
  const r = await fetch('/ui/addon/' + [plugin, ...file.split(/[\\/]/)].map(encodeURIComponent).join('/'), { headers })
  return r.ok ? r.blob() : null
}

async function listen() {
  while (true) {
    try {
      const r = await fetch('/ui/events', { headers })
      if (r.status === 401) { offline = tr('network.restart'); return refresh() }
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
      for (let rest = ''; ;) {
        const { value, done } = await reader.read()
        if (done) break
        const lines = (rest + value).split('\n')
        rest = lines.pop()
        each(lines, line => receive(JSON.parse(line)))
      }
    } catch { /* se vuelve a intentar */ }
    offline = tr('network.retry')
    refresh()
    await new Promise(r => setTimeout(r, 1000))
  }
}

/* ---------- Novedades ---------- */

/* Lo de una sesión no puede dejar a oscuras a las demás */
function each(list, take) {
  for (const one of list) try { take(one) } catch (e) { console.warn('Steerbar no entiende lo que le ha llegado', e) }
}

function receive(m) {
  document.dispatchEvent(new CustomEvent('news', { detail: m }))
  switch (m.type) {
    case 'hello': return hello(m)
    case 'session': applySession(m.session, m.set, m.online, true); break
    case 'text': applyText(m.session, m, true); break
    case 'request': openRequest(m.request); break
    case 'closed': closeRequest(m); break
    case 'message': messageStatus(m); break
    case 'gone': gone(m.session); break
    case 'chatgpt': gpt = m; break
    case 'agents': setHouse(m); break
    case 'usage': usage[m.app] = m.set; break
    case 'addons': setAddons(m.addons); break
    case 'pages': homes.set(m.plugin, m); break
    case 'canvas': onCanvas = m.show; break
    default: return
  }
  refresh()
}

/* Foto completa: al abrir, o si la interfaz se quedó atrás */
function hello(m) {
  awaitingSnapshot = false
  offline = ''
  shell = m.shell
  setHouse(m)
  terminal = !!m.terminal
  usage = m.usage ?? {}
  document.documentElement.classList.toggle('shell', shell)
  homes.clear()
  for (const one of m.pages ?? []) homes.set(one.plugin, one)
  onCanvas = m.canvas?.show ?? null
  setAddons(m.addons)
  sessions.clear()
  each(m.sessions, s => { applySession(s.id, s.set, s.online, false); applyText(s.id, s.text, false) })
  const open = new Set(m.requests.map(r => r.id))
  for (const st of state) {
    st.notices = st.notices.filter(n => needsReply(n) ? open.has(n.id) : n.type !== 'done' || sessions.get(n.session)?.turn?.id === n.turn)
    // De un mensaje en cola puede que ya no llegue respuesta: que no se quede para siempre
    for (const n of st.notices) if (n.status === 'queued') foldAfter(n, types.ack.ttl)
  }
  restoreFinals()
  each(m.requests, openRequest)
  each(sessions.values(), s => { watchWaiting(s); watchDialogs(s); watchQuestions(s) })
  if (shell) arrive()      // donde estaba la tarjeta
  restoring = restoreView()
  detectApps()
  refresh()
}

function applySession(id, set, online, news) {
  if ('app' in set && (typeof set.app !== 'string' || !set.app)) return
  const known = sessions.has(id), s = sessions.get(id) ?? { id, app: 'claude', project: '', tools: [], agents: [], tasks: [], images: [], limits: [], text: '', textTurn: '', textFrom: 0, waitingAt: 0, told: '' }
  const turn = s.turn?.id, images = s.images
  Object.assign(s, set, { online, seen: Date.now() })
  sessions.set(id, s)
  for (const i of images) if (!s.images.some(x => x.id === i.id)) forget(i.id)
  const a = appOf(s)
  if (!news || !known) s.told = s.turn?.end ? s.turn.id : ''      // lo que ya había acabado no es una novedad
  if (!news) return
  if (s.turn?.id !== turn) {
    dropNotices(a, n => (n.type === 'done' || n.type === 'live') && n.session === id)
    if (glow?.session === id) glow = null
    unseen.delete(id)
  }
  if (s.status === 'idle' && s.turn?.end && s.turn.id !== s.told) { s.told = s.turn.id; finished(a, s) }
  // Cuando Steerbar se abre con la conversación ya empezada, llega un momento después
  if (!known) { restoreFinals([s]); welcome(a, s); reclaim(s) }
  // When Steerbar opens, the ones that were already there arrive too, and those aren't news
  const fresh = s.images.filter(i => i.at >= BORN && !images.some(x => x.id === i.id))
  if (fresh.length) newImages(a, s, fresh)
  watchWaiting(s)
  watchDialogs(s)
  watchQuestions(s)
  watchLeft(s)
  watchProgress(s)
}

function applyText(id, part, news) {
  const s = sessions.get(id)
  if (!s) return
  if (part.turn !== s.textTurn || !part.at) { s.text = ''; s.textTurn = part.turn }
  s.text = s.text.slice(0, part.at) + part.add
  s.textFrom = part.from
  if (news && part.add && !(s.status === 'idle' && s.turn?.end)) pop(appOf(s), { type: 'live', session: id }, reading(s.text.slice(s.textFrom)))
  watchProgress(s, news)
}

/* Una sesión que ya no está se lleva lo suyo, menos el aviso de un mensaje que no ha llegado */
function gone(id) {
  const s = sessions.get(id), a = appOf(s)
  // El dueño de un permiso auxiliar puede desaparecer de la lista antes
  // de que el núcleo cierre la petición. Se conserva hasta su confirmación.
  dropNotices(a, n => n.session === id && n.type !== 'ack' && !n.separate)
  if (glow?.session === id) glow = null
  sessions.delete(id)
  // The one from a window may come back with a different identifier: it stays closed, or open, as you left it
  if (s && keyOf(s) === id) { hiddenTabs.delete(a + id); myTabs.delete(a + id) }
  unseen.delete(id)
  if (s && state[a].pinned === keyOf(s) && !chosen(a, keyOf(s))) release(a)
}
