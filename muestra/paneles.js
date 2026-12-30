'use strict'
/* Steerbar · la isla de al lado: conversaciones, subagentes, rendimiento, capturas… */

/* ---------- Panel ---------- */

/* Una línea de un panel: marca, título, lo que va a la derecha y nota debajo. Con `fn` es un botón. */
function entry(mark, title, right, note, fn, cls = '') {
  const e = fn ? button('', 'entry ' + cls, fn) : el('div', 'entry ' + cls)
  e.append(mark ?? el('span'), el('b', '', title), right || el('span'))
  if (note) e.append(el('small', '', note))
  return e
}
const mark = look => el('i', 'mark ' + look)
/* Una que se pulsa y una que solo se lee. Las usan también partida.js y voz.js: con `on`, resaltada */
const item = (title, note, on, fn) => entry(null, title, null, note, fn, on ? 'bare on' : 'bare')
const line = (title, note) => entry(null, title, null, note, null, 'bare')

// Las solicitudes auxiliares se abren al elegir su pestaña. Nunca se cambia
// la sesión de escritura ni se usa su cuadro para contestarlas.
const separateRequests = () => state.flatMap(st => st.notices.filter(n => n.separate))
let requestChoice = ''
function selectedRequest() {
  const pending = separateRequests()
  return pending.find(n => n.id === requestChoice) ?? pending[0]
}
function requestSource(n) {
  const a = state.findIndex(st => st.notices.includes(n))
  const child = n.request.agent || n.session
  const owner = sessions.get(n.session) ?? ofApp(a).find(s => s.agents.some(x => x.id === child))
  const agent = owner?.agents.find(x => x.id === child)
  return [APPS[a].name, owner ? called(owner) : tr('requests.unknown'), agent?.name || (n.request.agent && tr('requests.agent'))].filter(Boolean).join(' · ')
}
function requestsPanel() {
  const list = separateRequests(), n = selectedRequest()
  if (!n) return []
  requestChoice = n.id
  const entries = []
  if (list.length > 1) {
    const nav = el('div', 'request-nav')
    for (const [i, other] of list.entries()) {
      const b = button(String(i + 1), '', () => { requestChoice = other.id; scroll.scrollTop = 0; refresh() })
      b.title = b.ariaLabel = requestSource(other)
      b.ariaPressed = String(other === n)
      nav.append(b)
    }
    entries.push(nav)
  }
  entries.push(el('p', 'request-source', requestSource(n)))
  const question = n.type === 'question'
  const box = question ? questionBox(n) : permissionBox(n)
  entries.push(box)
  let send
  if (question) {
    const old = document.activeElement
    const field = el('textarea', 'alias')
    field.dataset.request = n.id
    field.dataset.step = n.step
    field.disabled = !!n.sending
    field.onpointerdown = () => window_('focus')
    field.onblur = releaseTypingFocus
    field.placeholder = field.ariaLabel = tr('requests.reply')
    field.value = n.written?.[n.step] ?? ''
    field.oninput = () => { (n.written ??= [])[n.step] = field.value }
    send = button(n.step + 1 < n.request.input.questions.length ? tr('common.next') : tr('requests.send'), 'link', () => {
      if (field.value.trim() && !n.sending) answerStep(n, field.value.trim())
    })
    send.disabled = true
    entries.push(field, send)
    // Llega otra solicitud mientras escribes en la misma pregunta.
    if (old?.dataset.request === n.id && old.dataset.step === field.dataset.step) {
      const start = old.selectionStart, end = old.selectionEnd
      queueMicrotask(() => {
        if (!field.isConnected || field.disabled) return
        field.focus({ preventScroll: true })
        field.setSelectionRange(start, end)
      })
    }
  }
  // El siguiente permiso puede quedar bajo el ratón al desaparecer el anterior.
  box.inert = true
  if (!n.sending) setTimeout(() => {
    if (box.isConnected && panel === 'approvals' && selectedRequest() === n && !n.sending) {
      box.inert = false
      if (send) send.disabled = false
      box.classList.add('awake')
    }
  }, CLICK_GUARD)
  else entries.push(el('p', 'hint', tr('requests.wait')))
  return entries
}

/* Start one with an agent */
const makers = () => connected().filter(a => may(a, 'new'))
function newEntry(a) {
  const { id, name } = APPS[a]
  const [title, note] = {
    claude: [tr('new.claude'), tr(onlyTerminal() ? 'new.terminal' : 'new.background')],
    chatgpt: [tr('new.chat'), tr('new.instant')],
  }[id] ?? [tr('new.other', { name }), tr('new.first')]
  return entry(id === 'chatgpt' ? icon('bolt') : iconOf(a), title, null, note, () => fresh(a))
}

/* A conversation to choose: its tab opens next to the one you are looking at */
const talkEntry = (s, on) => entry(mark(markOf(s)), called(s), on && icon('check'), [s.online && isShut(s) ? tr('tabs.shut') : statusOf(s)[0], s.auto && tr('session.automatic'), !scratch(s) && called(s) !== s.project && s.project].filter(Boolean).join(' · '), () => go(app, keyOf(s)))
const talkData = s => [s.id, called(s), s.project, s.auto, markOf(s), statusOf(s), isShut(s)]
/* One per possible tab: open ones before closed ones, yours before a program's, and the latest first */
const talksOf = a => {
  const rank = s => s.online * 2 + !s.auto
  return [...new Set(ofApp(a).map(keyOf))].map(key => chosen(a, key)).sort((x, y) => rank(y) - rank(x) || (y.turn?.at ?? 0) - (x.turn?.at ?? 0))
}

/* The ones without a visible tab. A few are shown and the rest are in the list. `after` is the title of
   whatever comes next. They are updated without redrawing the panel, because you may be typing a name in it. */
const FEW = 3
let loose = null
function looseTalks(title, after) {
  loose = { box: el('div'), title, after }
  drawn.loose = ''
  drawLoose()
  return loose.box
}
function drawLoose() {
  const { box, title, after } = loose
  const all = talksOf(app).filter(s => !strip.has(app + keyOf(s))), list = all.length > FEW + 1 ? all.slice(0, FEW) : all
  once('loose', [all.length, list.map(talkData)], () => box.replaceChildren(...(!all.length ? [] : [el('h3', '', title), ...list.map(s => talkEntry(s)),
    ...(all.length > list.length ? [entry(null, tr('empty.view'), null, tr('tabs.others', { count: all.length - list.length }), () => openPanel('sessions'))] : []), el('h3', '', after)])))
}

/* Cada panel: `title`, `data` (si no cambia, no se redibuja), `draw` y, si hace falta pedir algo al
   abrirlo, `open`. Los de otros archivos se añaden aquí. */
let board = null, picked = null
const panels = {
  approvals: {
    title: () => tr('tabs.pending', { count: separateRequests().length }),
    data: () => {
      const n = selectedRequest()
      return [n?.id, n?.step, n?.sending, n?.failed, separateRequests().map(r => [r.id, requestSource(r)])]
    },
    draw: requestsPanel,
  },
  personal: { title: () => tr('tabs.this'), data: () => [editingSession, sessions.has(editingSession)], draw: localPanel },
  // The only list of conversations: opened by ＋, the card's title, the arrow and “View conversations”
  sessions: {
    title: () => tr('session.list'),
    data: () => [here(), automatic(app), ofApp(app).map(talkData), makers().map(a => APPS[a].name), onlyTerminal()],
    draw() {
      const now = here(), all = talksOf(app), auto = automatic(app)
      const part = (title, rows) => rows.length ? [el('h3', '', tr(title)), ...rows] : []
      const talks = online => all.filter(s => s.online === online).map(s => talkEntry(s, now === keyOf(s)))
      return [
        ...(all.length ? [option('auto', tr('session.auto'), tr('session.autoHint'), auto, () => setAutomatic(!auto))] : []),
        ...part('session.open', talks(true)),
        ...part('session.start', makers().map(newEntry)),
        ...part('session.ended', talks(false)),
        ...(all.length ? [el('div', 'muted', (shell && APPS[app].own ? tr('session.doubleClick') + ' ' : '') + tr('session.rightClick'))] : []),
      ]
    },
  },
  agents: {
    title: () => tr('agents.active', { count: shown(app)?.agents.filter(x => !x.end && !x.review).length ?? 0 }),
    data: () => shown(app)?.agents,
    draw() {
      const list = shown(app)?.agents ?? []
      if (!list.length) return [el('div', 'muted', tr('agents.none'))]
      const ended = { completed: tr('status.done'), failed: tr('agents.failed'), killed: tr('status.stopped'), stopped: tr('status.stopped') }
      const reviews = list.filter(x => x.review)
      const entries = list.filter(x => !x.review).sort((x, y) => !!x.end - !!y.end || y.at - x.at).map(x => {
        const time = el('span', 'muted', clock((x.end || Date.now()) - x.at))
        if (!x.end) time.dataset.since = x.at
        return entry(copy('t-row').firstElementChild, x.name || tr('requests.agent'), time, x.end ? ended[x.status] ?? tr('status.done') : x.tool ? doing(x.tool.name, x.tool.input) : tr('status.working'), null, !x.end ? 'now' : x.status === 'failed' ? 'bad' : 'done')
      })
      if (reviews.length) {
        const active = reviews.filter(x => !x.end).length
        const note = active ? tr('agents.reviewing') : tr('agents.review', { count: reviews.length })
        entries.push(entry(mark(active ? 'busy' : ''), 'Guardian', el('span', 'muted', String(reviews.length)), note))
      }
      return entries
    },
  },
  usage: {
    title: () => tr('meter.title'),
    data: () => { const s = shown(app); return [s?.id, !s?.pace, isApart(s) && whyUnlinked(s)] },
    draw() {
      const s = shown(app)
      board = s?.pace ? paceBoard() : null
      const why = isApart(s) ? [el('div', 'muted', whyUnlinked(s))] : []
      const now = board ? [board.box, ...why] : why.length ? why : [el('div', 'muted', s ? tr('meter.old') : tr('meter.empty'))]
      // El marcador se cuenta desde la transcripción, que solo se conoce la de los de casa
      return s && APPS[appOf(s)].own ? [...now, scoreEntry()] : now
    },
  },
  shots: {
    title: () => tr('shots.count', { count: shown(app)?.images.length ?? 0 }),
    data: () => [shown(app)?.id, shown(app)?.images],
    draw() {
      const { id: session, images: list = [] } = shown(app) ?? {}
      if (!list.length) return [el('div', 'muted', tr('shots.empty'))]
      const grid = el('div', 'shots')
      for (const i of [...list].reverse()) {
        const img = el('img')
        img.alt = img.title = tr('shots.at', { time: new Date(i.at).toLocaleTimeString(locale) })
        // Si la otra ventana no se puede abrir, se agranda aquí
        img.onclick = async () => { if (img.classList.contains('big') || !await openShot(session, i.id)) for (const x of grid.children) x.classList.toggle('big', x === img && !img.classList.contains('big')) }
        // If it's no longer anywhere, it doesn't leave a broken gap
        urlOf(i.id).then(url => { if (url) img.src = url; else { img.remove(); if (!grid.childElementCount) grid.replaceWith(el('div', 'muted', tr('shots.empty'))) } })
        grid.append(img)
      }
      return [grid]
    },
  },
  final: {
    title: () => (shown(app)?.status === 'idle' ? tr('nav.answer') : tr('answer.live')),
    data: () => { const s = shown(app); return [s?.id, s?.status, s?.status === 'idle' ? s.final?.text : s?.text, unread(s)] },
    draw() {
      const s = shown(app), text = s?.status === 'idle' ? s.final?.text || s.text : s?.text
      const body = el('div', text ? 'words' : 'muted', text ? null : tr('answer.empty'))
      if (text) body.append(rich(text))
      return [...wrong(unread(s)), body]
    },
    follow: () => shown(app)?.status !== 'idle',      // en vivo sigue el final; una respuesta acabada se abre por el principio
  },
  result: {
    title: () => {
      const { name } = APPS[appOfId(result.session)]
      return result.refused ? tr('answer.refused', { app: name }) : tr(result.bad ? 'answer.failed' : 'answer.ready', { name })
    },
    data: () => {
      const s = sessions.get(result.session)
      return [result.queue, called(s), s.terminal, resultText(s) || silence(s), resultAway(), lastWork(s), results().length, unread(s)]
    },
    draw() {
      const s = sessions.get(result.session), text = resultText(s), name = called(s)
      const away = resultAway(), title = away ? button('', 'result-title', visitResult) : el('div', 'result-title')
      title.append(el('span', '', name), ...(away ? [icon('down')] : []))
      title.title = away ? tr('answer.visit', { name }) : name
      const top = el('div', 'result-top'), waiting = results().length - 1, did = lastWork(s)
      top.append(title)
      if (waiting) {
        const next = button(tr('answer.more', { count: waiting }), 'link', nextResult)
        next.title = tr('answer.next')
        top.append(next)
      }
      const n = result, body = el('div', 'words'), more = button(tr('answer.full'), 'link', () => { if (away) visitResult(); openPanel('final') })
      if (text) body.append(rich(text))
      else body.textContent = silence(s)
      body.setAttribute('role', 'region')
      body.ariaLabel = tr('nav.answer')
      // If it is redrawn, or a permission comes in front for a moment, it carries on where you were
      body.onscroll = () => { n.read = body.scrollTop }
      queueMicrotask(() => { body.scrollTop = n.read ?? 0 })
      more.hidden = true
      fits.disconnect()
      fits.observe(body)
      const actions = el('div', 'result-actions')
      actions.append(button(tr('common.close'), 'link quiet', () => openPanel('')))
      if (shell && APPS[appOf(s)].own) actions.append(button(tr(s.terminal ? 'answer.terminal' : 'answer.open'), 'link main', () => showAgent(appOf(s), s)))
      if (text) actions.append(copier(text, body))
      return [top, ...wrong(unread(s)), ...(did.length ? [workList(did)] : []), body, more, actions]
    },
  },
  step: {
    title: () => picked ? brief(picked.name, picked.input) : tr('task.detail'),
    data: () => picked ? [picked.id, picked.name, JSON.stringify(picked.input ?? {}), picked.end, picked.status] : [],
    draw() {
      if (!picked) return [el('div', 'muted', tr('task.empty'))]
      return [commandBox({ tool: picked.name, input: picked.input ?? {} })]
    },
  },
}

/* The last things it did, next to its result. If there is no plan, that conversation's card already shows them */
function lastWork(s) {
  if (!resultAway() && !s.tasks.length) return []
  const TOOL = toolStates()
  return workOf(s).slice(-3).map(t => toolRow(t, TOOL)).map(r => (r.state === 'now' ? { ...r, state: 'todo' } : r))      // the turn is already over: nothing spins
}
function workList(rows) {
  const ul = el('ul', 'did')
  ul.ariaLabel = tr('answer.did')
  for (const r of rows) {
    const li = copy('t-row')
    li.removeAttribute('data-m')      // it doesn't move with the card's rows
    Move.mark(li, r)
    ul.append(li)
  }
  return ul
}

/* “View full reply” only shows if there really is more text than fits, and then it also scrolls with the arrow keys.
   What it did makes room: the text keeps at least about four lines while there is any row left to remove. */
const fits = new ResizeObserver(([{ target: body }]) => {
  const more = body.nextElementSibling, rows = [...scroll.querySelectorAll('.did li')], at = body.scrollTop
  if (!more) return      // it's no longer there
  const cut = () => body.scrollHeight > body.clientHeight + 1
  const squeeze = () => { for (const li of rows) if (cut() && body.clientHeight < 88) li.hidden = true }
  more.hidden = true
  for (const li of rows) li.hidden = false
  squeeze()
  more.hidden = !cut()
  squeeze()
  if (!cut()) more.hidden = true
  body.tabIndex = more.hidden ? -1 : 0
  body.scrollTop = at
})

/* The window doesn't take focus when a button is clicked, and without it the modern clipboard refuses. The old
   one doesn't. */
async function copyOut(text) {
  try { return await navigator.clipboard.writeText(text), true } catch { /* the other one is left */ }
  const put = e => { e.preventDefault(); e.clipboardData.setData('text/plain', text) }
  document.addEventListener('copy', put)
  const done = document.execCommand('copy')
  document.removeEventListener('copy', put)
  return done
}

/* An icon that copies `text` and says so in place. If it can't, it leaves `body` selected to be copied by hand. */
function copier(text, body) {
  const b = button('', 'link copy', async () => {
    if (!await copyOut(text)) {
      getSelection().selectAllChildren(body)
      b.textContent = 'Ctrl + C'
      return
    }
    say('check', 'answer.copied')
    clearTimeout(back)
    back = setTimeout(say, 2000, 'copy', 'answer.copy')
  })
  let back = 0
  const say = (look, words) => {
    b.replaceChildren(icon(look))
    b.classList.toggle('copied', look === 'check')
    b.title = b.ariaLabel = tr(words)
  }
  say('copy', 'answer.copy')
  return b
}

/* Las capturas se piden una vez y se sueltan cuando el núcleo ya no las guarda */
const pictures = new Map()
function urlOf(id) {
  if (!pictures.has(id)) pictures.set(id, download(id).catch(() => ''))
  return pictures.get(id)
}
function forget(id) {
  pictures.get(id)?.then(URL.revokeObjectURL)
  pictures.delete(id)
}

async function connect(install, to = 'claude') {
  const r = await api('/ui/plugin', { install, app: to, waiting: tr('connection.waiting') })
  if (r.ok) ({ plugin, chatgpt: gpt } = r)
  pluginError = r.ok ? '' : tr('connection.error', { reason: r.reason })
  refresh()
}

/* Abrir el mismo panel otra vez lo cierra */
function openPanel(name) {
  if (!name && result && performance.now() - resultAt < CLICK_GUARD) return      // the second press doesn't close the next one
  contextMenu(false)
  if (panel === 'cropped' && name !== 'cropped') crop = null
  leaveResult(!!name && (name !== 'final' || shown(app)?.id !== result?.session))      // if you are looking at something else, it comes back later
  panel = panel === name ? '' : name
  if (panel) scroll.replaceChildren()
  panels[panel]?.open?.()
  if (panel === 'shots') dropNotices(app, n => n.type === 'image')
  if (panel === 'final') dropNotices(app, n => n.type === 'live' && n.session === shown(app)?.id)   // «Listo» solo se esconde mientras la lees entera
  drawn.panel = ''
  refresh()
}

function renderPanel() {
  // El resultado puede llegar de un proveedor distinto al que se está mirando.
  const owner = panel === 'approvals' ? state.findIndex(st => st.notices.includes(selectedRequest())) : -1
  if (panel) dress(detail, panel === 'result' ? appOfId(result.session) : owner >= 0 ? owner : app)
  Move.toggle(detail, !!panel, stage.classList.contains('arriba'))
  for (const name of ['agents', 'usage', 'shots', 'final', 'settings']) $(name).classList.toggle('on', panel === name)
  drawHomes()
  drawSections()
  if (!panel) return
  const p = panels[panel]
  $('heading').textContent = p.title()
  once('panel', [app, panel, preferences.language, p.data()], () => {
    const bottom = scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 20, was = scroll.scrollTop
    const held = scroll.contains(document.activeElement) && document.activeElement.dataset.key
    scroll.replaceChildren(...p.draw())
    scroll.scrollTop = p.follow?.() && bottom ? scroll.scrollHeight : was
    // With the keyboard, what you just pressed stays selected
    if (held) scroll.querySelector(`[data-key="${held}"]`)?.focus({ preventScroll: true })
  })
  if (panel === 'usage') board?.update(shown(app), limits(app))
  if (loose?.box.isConnected) drawLoose()
}

/* El ritmo se mide siempre; el panel, solo cuando se ve */
setInterval(() => {
  const now = Date.now()
  for (const s of sessions.values()) measure(s, now)
  if (panel === 'usage') renderPanel()
}, TICK)
