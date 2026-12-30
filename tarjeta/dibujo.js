'use strict'
/* Steerbar · cómo se pinta la tarjeta */

/* ---------- Dibujo ---------- */

const ready = () => performance.now() - shownAt > CLICK_GUARD
const copy = id => $(id).content.firstElementChild.cloneNode(true)
const icon = name => { const s = copy('t-icon'); s.firstElementChild.setAttribute('href', '#i-' + name); return s }

function button(text, cls, fn) {
  const b = el('button', cls, text)
  b.type = 'button'
  b.onclick = e => { e.stopPropagation(); if (ready()) fn(e) }
  return b
}

/* Lo que no se lee en el comando ni en el cambio, y también decide qué hace */
const ALSO = {
  replace_all: 'permission.replace_all',
  run_in_background: 'permission.run_in_background',
  dangerouslyDisableSandbox: 'permission.dangerouslyDisableSandbox',
}
/* De qué herramienta es cada una. En otra, con el mismo nombre puede querer decir cualquier cosa */
const OF = { replace_all: ['Edit'], run_in_background: ['Bash', 'PowerShell'], dangerouslyDisableSandbox: ['Bash', 'PowerShell'] }
const switches = (tool, i) => Object.keys(ALSO).filter(k => OF[k].includes(tool) && typeof i[k] === 'boolean')

/* Un carácter puede no verse, o dar la vuelta a lo que se lee: con ellos, un comando parece otro.
   Se marcan por su número. Los saltos de línea y los emojis son lo de siempre. */
const UNSEEN = /\r\n|\p{Extended_Pictographic}[\ufe0f\p{Emoji_Modifier}]?\u200d|\p{Extended_Pictographic}\ufe0f|[0-9#*]\ufe0f\u20e3|[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Variation_Selector}\u034f\u115f\u1160\u17b4\u17b5\u2800\u3164\uffa0]/gu
const written = value => typeof value === 'string' ? value : value === undefined ? '' : JSON.stringify(value, null, 1)
const plainly = value => written(value ?? '').replace(UNSEEN, c => c === '\r\n' ? '\n' : c === '\n' || c === '\t' || [...c].length > 1 ? c : '‹U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + '›')

/* Lo que en cada herramienta no cambia qué hace */
const EXTRA = { Bash: { timeout: 'number' }, PowerShell: { timeout: 'number' }, WebFetch: { prompt: 'string' } }
const about = i => typeof i.description === 'string' ? i.description : ''

/* Lo que se va a aprobar se enseña entero, no un resumen. Si una herramienta lleva algo más que lo
   que aquí se conoce, también sale: en qué ordenador se ejecuta importa tanto como el comando.
   Con `above` va en un permiso, debajo de su explicación. */
function commandBox({ tool, input: i, kind }, above = false) {
  const box = el('div', 'cmd' + (kind === 'plan' ? ' words plan' : '')), told = new Set(switches(tool, i))
  for (const [name, type] of Object.entries(EXTRA[tool] ?? {})) if (typeof i[name] === type) told.add(name)
  // La descripción ya se dice encima
  if (about(i) && (above || tool === 'Bash' || tool === 'PowerShell')) told.add('description')
  const say = name => { told.add(name); return plainly(i[name]) }
  // En un permiso todo se enseña tal como llega; en un paso de Codex, cuántos archivos más ha tocado
  const target = () => {
    const path = say('file_path')
    if (above) return path
    told.add('more')
    return i.more ? tr('tool.more', { file: path, count: i.more }) : path || tr('tool.files')
  }
  const lines = (name, cls) => { for (const line of say(name).split('\n')) box.append(el('div', cls, (cls === 'out' ? '− ' : '+ ') + line)) }
  if (kind === 'plan') { box.append(rich(say('plan'), true)); if (Array.isArray(i.allowedPrompts) && i.allowedPrompts.every(x => typeof x?.prompt === 'string' && x.prompt)) told.add('allowedPrompts') }
  else if (tool === 'Edit') { box.append(el('b', '', target())); lines('old_string', 'out'); lines('new_string', 'in') }
  else if (tool === 'Write') { box.append(el('b', '', target())); lines('content', 'in') }
  else if (tool === 'WebFetch') box.append(say('url'))
  else if (i.command != null) box.append(...unbroken(say('command')))
  const rest = Object.entries(i).filter(([k]) => !told.has(k)).map(([k, v]) => plainly(k + ': ' + written(v)))
  if (rest.length && kind === 'plan') box.append(el('pre', '', rest.join('\n')))
  else if (rest.length) box.append((box.firstChild ? '\n\n' : '') + rest.join('\n'))
  return box
}

/* Título de un aviso que espera respuesta; si lo pide un subagente, dice cuál */
function heading(n, text, count = '') {
  const what = el('p', 'what'), agent = n.request.agent && sessions.get(n.session)?.agents.find(x => x.id === n.request.agent)
  what.append(el('span', 'more', count), text)
  return agent && !n.separate ? [what, el('p', 'about', tr('permission.agent', { name: agent.name || tr('requests.agent') }))] : [what]
}

function permissionBox(n) {
  const r = n.request, plan = r.kind === 'plan', box = el('div'), buttons = el('div', 'acts')
  // «Siempre» guarda una regla: se ve cuál desde el principio y hay que mantenerlo pulsado
  const rules = plan || !Array.isArray(r.rules) ? [] : r.rules.map(x => x.toolName + (x.ruleContent ? '(' + x.ruleContent + ')' : ''))
  // De una herramienta de fuera se dice su nombre de verdad: el resumen de `brief` es para mirar, no para aprobar
  const [, from, own] = mcp(r.tool) ?? []
  const what = plan ? tr('status.plan') : Object.hasOwn(ASKS, r.tool) ? tr(ASKS[r.tool]) : tr('permission.use', { tool: own ?? r.tool })
  box.append(...heading(n, plainly(what)))
  if (from) box.append(el('p', 'about', tr('permission.source', { name: plainly(from) })))
  if (!plan && about(r.input)) box.append(el('p', 'about', plainly(about(r.input))))
  for (const k of switches(r.tool, r.input)) if (r.input[k]) box.append(el('p', 'about', tr(ALSO[k])))
  // Con un plan, Claude puede pedir de paso que luego no le haga falta preguntar por algunas cosas
  const later = plan && Array.isArray(r.input.allowedPrompts) ? r.input.allowedPrompts.map(x => plainly(x?.prompt)).filter(Boolean) : []
  if (later.length) box.append(el('p', 'about', tr('permission.later', { list: later.join(', ') })))
  const command = commandBox(r, true)
  if (command.textContent.includes('‹U+')) box.append(el('p', 'about', tr('permission.invisible')))
  box.append(command, buttons)
  buttons.append(button(plan ? tr('permission.approve') : tr('permission.once'), 'yes', e => decide(n, 'once', e)))
  if (rules.length) {
    const always = button(tr('permission.always'), 'always', () => {}), fill = el('span', 'fill')
    fill.ariaHidden = 'true'
    fill.append(el('span', '', tr('permission.always')))
    always.append(fill)
    Move.hold(always, fill, () => ready() && !n.sending && (n.separate ? panel === 'approvals' && selectedRequest() === n && box.isConnected && !box.inert : n === topNotice(app)), e => decide(n, 'always', e))
    buttons.append(always)
    const hint = el('p', 'hint', tr('permission.hold'))
    rules.forEach((rule, i) => hint.append(i ? ', ' : '', el('code', '', plainly(rule))))
    box.append(hint)
  }
  buttons.append(button(plan ? tr('permission.continue') : tr('permission.deny'), 'deny', e => decide(n, 'deny', e)))
  if (r.app) box.append(button(tr('permission.inApp', { app: APPS[appOf(r)].name }), 'link', () => leave(n)))
  if (n.error) box.append(el('p', 'hint error', n.error))
  return box
}

function questionBox(n) {
  const list = n.request.input.questions, q = list[n.step], many = q.multiSelect, picks = n.picks[n.step] ??= new Set()
  const box = el('div', many ? 'many' : ''), next = button(n.step + 1 < list.length ? tr('common.next') : tr('common.send'), 'next', () => answerStep(n, [...picks].join(', ')))
  box.append(...heading(n, q.question, list.length > 1 ? tr('question.step', { step: n.step + 1, total: list.length }) : ''))
  const options = (q.options ?? []).map(o => {
    const b = copy('t-option')
    b.querySelector('b').textContent = o.label
    if (o.description) b.append(el('small', '', o.description))
    b.onclick = e => {
      e.stopPropagation()
      if (!ready() || n.sending || box.classList.contains('answered')) return
      if (!many) picks.clear()
      if (!picks.delete(o.label)) picks.add(o.label)
      show()
      if (many) return
      box.classList.add('answered')
      const step = n.step
      setTimeout(() => { if (n.step === step && !n.sending) answerStep(n, o.label) }, 320)      // que se vea cuál has elegido
    }
    return b
  })
  const show = () => { options.forEach((b, i) => { b.ariaPressed = String(b.classList.toggle('picked', picks.has(q.options[i].label))) }); next.disabled = !picks.size }
  show()
  box.append(...options)
  if (many) box.append(next)
  if (n.step) box.append(button(tr('question.back'), 'link', () => { n.step--; refresh() }))
  else if (n.request.loose) box.append(button(tr('question.later'), 'link', () => settle(n, {})))
  if (n.error) box.append(el('p', 'hint error', n.error))
  return box
}

/* Claude pregunta en una ventana suya, y desde aquí no se puede contestar */
function elsewhereBox(n) {
  const box = el('div'), row = el('div', 'elsewhere'), words = el('div')
  words.append(el('p', 'what', tr('question.elsewhere', { app: APPS[appOfId(n.session)].name })), el('p', 'hint', tr('question.readOnly', { request: n.text })))
  row.append(icon('window'), words)
  box.append(row)
  for (const q of (n.type === 'question' && sessions.get(n.session)?.asking) || []) {
    const ask = el('div', 'asks')
    ask.append(el('p', '', q.question))
    for (const o of q.options) ask.append(el('span', '', o.label))
    box.append(ask)
  }
  box.title = tr('notice.dismiss')
  box.onclick = () => { if (ready()) { dropNotices(app, x => x === n); refresh() } }
  return box
}

function sentBox(n) {
  const box = el('div'), one = copy('t-sent')
  one.querySelector('span').textContent = n.text
  drawSent(one, n)
  box.append(one)
  return box
}
function drawSent(one, n) {
  one.classList.toggle('delivered', n.status === 'delivered')
  one.classList.toggle('refused', n.status === 'refused')
  one.querySelector('.hint').textContent = { delivered: tr('send.delivered'), refused: n.reason }[n.status] ?? arrival(sessions.get(sent.get(n.message)?.session))
}
/* Claude lee los mensajes entre un paso y otro; ChatGPT, al terminar el turno. De los demás no se sabe */
const arrival = s => tr(s?.app === 'claude' ? 'queue.next' : s?.status === 'idle' ? 'queue.soon' : s?.app === 'chatgpt' ? 'queue.turn' : 'queue.ready')

/* Por qué no hay nada que enseñar y qué se puede hacer: título, explicación y botón */
function nothing(s) {
  const { id, name, own } = APPS[app]
  if (offline) return [tr('empty.disconnected'), offline]
  if ((awaitingSnapshot || s?.stale) && !topNotice(app)) return [tr('empty.starting'), '', 'loading']
  if (s) return null
  if (panel === 'setup') return [tr('empty.intro'), tr('empty.description')]
  if (!connected().length) return [tr('empty.welcome'), tr(APPS.some(one => one.own && one.on) ? 'empty.detect' : 'empty.choose'), tr('empty.setup'), () => preferences.welcomed ? openSettings('agents') : startSetup()]
  if (state[app].pinned === NEW && expected?.app === app) return [tr('empty.begin'), tr('empty.sending', { name })]
  if (state[app].pinned === NEW) return [tr('empty.new'), !own ? tr('empty.write') : id === 'chatgpt' ? tr('empty.chat') : tr(onlyTerminal() ? 'empty.claudeTerminal' : 'empty.claude')]
  const shutOnes = shutTalks(app).length
  if (shutOnes) return [tr('empty.hidden'), tr('empty.shut', { count: shutOnes, name }), tr('empty.view'), () => openPanel('sessions')]
  if (!own) return idleAgent(app)
  if (id === 'chatgpt') return [tr('empty.noChats'), tr('empty.startChat')]
  if (plugin === 'missing') return [tr('empty.noClaude'), tr('empty.plugin'), tr('setup.connect'), () => connect(true)]
  if (plugin === 'old') return [tr('empty.update'), tr('empty.old'), tr('setup.update'), () => connect(true)]
  return [tr('empty.noSessions'), tr('empty.startClaude')]
}
function nothingBox([title, text, action, act]) {
  const box = el('div', 'nothing')
  if (action === 'loading') {
    box.classList.add('loading')
    box.append(el('p', 'what', title), el('i'), el('i'), el('i'))
    return box
  }
  box.append(el('p', 'what', title), el('p', '', text))
  if (action) box.append(button(action, 'wide', act))
  if (pluginError) box.append(el('p', 'hint error', pluginError))
  return box
}

/* Con `same` es el mismo aviso redibujado, y no hace falta despedir al anterior */
function showBox(block, box, same) {
  if (block.hidden || same) block.replaceChildren(box)
  else Move.swap(block, box)
  block.hidden = false
}

/* Lo que espera una respuesta tuya o, si no hay nada, tu último mensaje */
function drawNotice(n) {
  const old = msg.hidden ? null : msg.notice
  msg.notice = { id: n.id, step: n.step }
  if (n.type === 'ack') {
    if (n.message) return showBox(msg, sentBox(n))
    const box = el('div')
    box.append(el('p', 'hint' + (n.bad ? ' error' : ''), typeof n.text === 'function' ? n.text() : n.text))
    return showBox(msg, box)
  }
  const box = !n.canReply ? elsewhereBox(n) : n.type === 'question' ? questionBox(n) : permissionBox(n)
  if (n.canReply && old?.id === n.id && old.step !== n.step) Move.turn(msg, box, n.step < old.step)
  else showBox(msg, box, old?.id === n.id)
}

/* Lo que dice el agente mientras trabaja y, al terminar, el principio de su respuesta */
function drawSaid(n, text) {
  const said = $('said')
  if (said.hidden || said.notice !== n || said.lang !== locale) {      // el mismo texto que crece conserva su caja
    const more = button(tr('answer.full'), 'link', () => { const s = sessions.get(n.session); if (s && s !== shown(app)) go(app, keyOf(s)); openPanel('final') })
    const words = el('div', 'words'), box = n.type === 'done' ? el('div') : el('div', 'speech')
    if (n.type === 'done') {
      const one = copy('t-done'), tell = one.querySelector('.tell')
      one.querySelector('.seal').classList.add(n.bad ? 'wrong' : 'good')
      tell.append(el('p', 'what', n.refused ? tr('answer.refused', { app: APPS[app].name }) : n.bad ? tr('status.failed') : tr('answer.done')))
      const hide = button(tr('common.hide'), 'link quiet', () => {
        hiddenFinals.add(sessions.get(n.session)?.turn?.id)
        if (glow?.session === n.session) glow = null
        dropNotices(app, x => x.type === 'done' && x.session === n.session)
        refresh()
      })
      const links = el('div', 'links')
      links.append(more, hide)
      tell.append(words, links)
      box.append(one)
    } else box.append(words, more)
    showBox(said, box)
    said.lang = locale
    said.notice = n
  }
  const box = said.lastElementChild, words = box.querySelector('.words')
  words.replaceChildren(rich(text))
  const long = words.scrollHeight > words.clientHeight + 4
  words.classList.toggle('cut', long)
  box.querySelector('.link').hidden = !long
}

/* La última en grande; con varias, una tira para elegir */
function drawShot(n) {
  const box = el('div'), strip = el('div', 'strip')
  const pick = k => {
    const { id, img } = n.shots[k]
    box.querySelector('.shot-big')?.remove()
    img.className = 'shot-big'
    img.alt = tr('shots.one')
    img.onclick = async () => {
      if (!await openShot(n.session, id)) return panel === 'shots' || openPanel('shots')
      // Ya se ve en grande ahí al lado
      for (const a of state.keys()) dropNotices(a, x => x === n)
      refresh()
    }
    box.prepend(img)
    ;[...strip.children].forEach((b, i) => b.classList.toggle('on', i === k))
  }
  if (n.shots.length > 1) {
    n.shots.forEach(({ img }, k) => {
      const b = button('', '', () => pick(k)), small = el('img')
      small.src = img.src
      small.alt = tr('shots.view', { index: k + 1 })
      b.append(small)
      strip.append(b)
    })
    box.append(strip)
  }
  pick(n.shots.length - 1)
  showBox($('shot'), box)
}

/* ---------- The agents box ---------- */

const STAY = 8000            // how long it stays once they have all finished
const STAY_WRONG = 60000     // and if any of them failed
const DOTS = 24              // how many can be told apart in one line on the narrowest card
const atWork = x => !x.end && x.status === 'running'

/* The ones shown together: those of a Claude Code workflow or, otherwise, those that have been working at the
   same time. ChatGPT's reviews aren't work. Nothing is known about the ones yet to be launched, and they aren't
   counted. */
function teamOf(s, now = Date.now()) {
  const all = s?.online && !s.stale ? s.agents.filter(x => !x.review).sort((x, y) => x.at - y.at) : []
  const teams = Map.groupBy(all, x => x.run?.id || ''), loose = teams.get('')
  if (loose) {
    // One that finished half an hour ago doesn't belong with the one starting now
    let from = 0, last = 0
    loose.forEach((x, i) => { if (last && x.at > last + STAY) from = i; last = Math.max(last, atWork(x) ? Infinity : x.end) })
    teams.set('', loose.slice(from))
  }
  let best = null
  for (const [run, list] of teams) {
    const busy = list.filter(atWork), wrong = list.filter(x => x.status === 'failed').length, end = busy.length ? 0 : Math.max(...list.map(x => x.end))
    // A workflow may be left with nobody for a moment between phases. Loose ones, once the turn is over, no
    // longer
    const until = busy.length ? Infinity : !run && s.status === 'idle' ? 0 : end + (wrong ? STAY_WRONG : STAY)
    if (until <= now) continue
    const rank = [busy.length || now < end + STAY ? 1 : 0, run ? 1 : 0, list[0].at], ahead = best ? rank.findIndex((x, i) => x !== best.rank[i]) : 0
    if (ahead >= 0 && (!best || rank[ahead] > best.rank[ahead])) best = { run, list, busy, wrong, at: list[0].at, end, until, rank }
  }
  // The ones the title doesn't name
  if (best) best.more = best.run ? all.filter(atWork).length - best.busy.length : (best.busy.length ? all.filter(atWork) : best.list).length - 1
  return best
}

/* What it reads, except the time, which `renderTime` takes care of */
function tellTeam({ run, list, busy, wrong, more }) {
  const roles = new Set(list.map(x => x.type)), [role] = roles, count = list.length
  const name = run ? list.find(x => x.run.name)?.run.name || tr('agents.workflow') : (busy[0] ?? list[0]).name || tr('requests.agent')
  const kind = run ? tr('agents.workflow') : roles.size === 1 && role && role !== 'default' ? role : tr(count > 1 ? 'nav.agents' : 'requests.agent')
  const dots = [...list.filter(x => !atWork(x)).sort((x, y) => x.end - y.end).map(x => ({ completed: 'ok', failed: 'bad' }[x.status] ?? 'no')), ...busy.map(() => 'now')]
  return { name, more: more > 0 ? '+' + more : '', kind: kind === name ? '' : kind, count: tr('agents.total', { count }), hidden: count > DOTS ? '+' + (count - DOTS) : '', dots: dots.slice(-DOTS), wrong: wrong ? tr('agents.wrong', { count: wrong }) : '', about: tr('agents.progress', { done: count - busy.length, count }) }
}

/* The pieces are always the same and only what they say changes: it neither flickers nor moves the card */
function drawTeam(t, on) {
  const box = $('team').querySelector('button'), [top, facts, line] = box.children, row = line.children[1]
  const say = (e, text) => { if (e.textContent !== text) e.textContent = text }
  say(top.children[0], t.name)
  say(top.children[1], t.more)
  say(facts.children[0], t.kind)
  say(facts.children[1], t.count)
  say(line.children[0], t.hidden)
  say(line.children[2], t.wrong)
  while (row.children.length > t.dots.length) row.lastElementChild.remove()
  while (row.children.length < t.dots.length) row.append(el('i'))
  t.dots.forEach((look, i) => { if (row.children[i].className !== look) row.children[i].className = look })
  const about = [t.about, t.wrong].filter(Boolean).join(' · ')
  box.title = t.name + '\n' + about
  box.ariaLabel = [t.name, t.kind, about, tr('nav.agents')].filter(Boolean).join('. ')
  box.ariaExpanded = String(on)
}

const TASK = { completed: 'done', in_progress: 'now' }
const toolStates = () => ({ ok: ['done'], error: ['bad', tr('task.failed')], denied: ['no', tr('task.denied')], stopped: ['no', tr('task.stopped')] })
/* What it has done this turn, without its subagents' work, and how each thing is counted */
const workOf = s => s.tools.filter(t => !t.agent && t.turn === s.turn?.id && !HIDDEN.test(t.name))
function toolRow(t, TOOL) {
  const [state, note = t.end - t.at >= 1000 ? clock(t.end - t.at) : ''] = t.end ? TOOL[t.status] ?? TOOL.ok : ['now', '']
  return { id: t.id, text: brief(t.name, t.input), state, note }
}

/* El plan de Claude. Si no lleva ninguno, sus últimas acciones, menos la que espera tu permiso. */
function rowsOf(s) {
  if (!s) return []
  if (s.tasks.length) return s.tasks.map(t => ({ id: 't' + t.id, text: t.subject, state: TASK[t.status] ?? 'todo' }))
  const wait = state[appOf(s)].notices.map(n => n.request).filter(r => r?.session === s.id)
  const TOOL = toolStates()
  const asks = t => wait.some(r => r.id === t.id || (r.app && !r.agent && !t.end))
  return workOf(s).filter(t => !asks(t)).slice(-5).map(t => ({ ...toolRow(t, TOOL), pick: { id: t.id, name: t.name, input: t.input, end: t.end, status: t.status } }))
}

/* Las filas se quedan con el sitio que dejan los avisos: si no caben todas se ven las de
   alrededor de la que está en marcha, y la cuenta de arriba dice el resto. Si ni así cabe, el
   comando se encoge y se mueve por dentro. */
let listed = ''
function drawRows(s, rows, waiting) {
  const ul = $('tasks'), key = [app, s?.id, !!s?.tasks.length].join(), soft = msg.hidden ? !$('said').hidden && $('said').querySelector('.words') : msg.querySelector('.cmd')
  if (soft) soft.style.maxHeight = ''
  const all = parseFloat(getComputedStyle(stage).maxHeight) || innerHeight - 52
  const room = all - $('tabs').offsetHeight - $('lower').offsetHeight - 8 - (result ? 248 : panel ? 208 : 0) - (core.offsetHeight - ul.offsetHeight)
  const tight = rows.length > 7 || rows.length * 29 + 34 > room
  const fit = clamp(Math.floor((room - 34) / (tight ? 25 : 29)), waiting ? 0 : 1, rows.length)
  if (soft && room < 14) soft.style.maxHeight = Math.max(64, soft.offsetHeight + room - 14) + 'px'
  ul.classList.toggle('tight', tight)
  const now = rows.findIndex(r => r.state === 'now' || r.state === 'todo')
  const from = s?.tasks.length ? clamp(now < 0 ? rows.length : now - 1, 0, rows.length - fit) : rows.length - fit
  const shownRows = rows.slice(from, from + fit)
  const wait = Move.list(ul, shownRows, () => copy('t-row'), key !== listed)
  for (const r of shownRows) if (r.pick) {
    const li = [...ul.children].find(x => x.dataset.id === r.id)
    if (li) li.onclick = () => { if (!ready()) return; picked = r.pick; openPanel('step') }
  }
  listed = key
  if (wait) setTimeout(() => { drawn.tasks = ''; refresh() }, wait)
}

function drawHead(s) {
  $('project').replaceChildren(el('span', '', s ? called(s) : ''))
  $('project').title = s ? [tr('session.switch'), called(s), !scratch(s) && s.project, s.cwd].filter(Boolean).join('\n') : ''
  // Un hilo de Claude puede tener parte del plan recogida: entonces no se sabe la cuenta
  const total = s && !s.more ? s.tasks.length : 0, done = total && s.tasks.filter(t => t.status === 'completed').length
  $('count').textContent = total ? done + '/' + total : ''
  $('count').title = total ? tr('hint.steps', { done, total }) : ''
}

/* Una marca por sesión, y su color dice cómo va */
const awaits = s => s.status === 'waiting' || state[appOf(s)].notices.some(n => needsReply(n) && n.session === s.id)
const markOf = s => (!s.online ? '' : awaits(s) ? 'wait' : s.status === 'busy' ? 'busy' : s.turn?.end && s.turn.reason === 'answer' ? 'done' : '')

/* Redibuja una zona solo si ha cambiado lo que enseña */
const drawn = {}
function once(zone, data, draw) {
  const sig = locale + ':' + JSON.stringify(data)
  if (drawn[zone] === sig) return
  drawn[zone] = sig
  draw()
}

let lit = '', waking = 0, team = null, parting = 0
function render() {
  if (stage.hidden) return       // oculta no se puede medir; al volver se dibuja lo que haya
  if (panel === 'approvals' && !separateRequests().length) openPanel('')
  syncApps()
  if (pinPosition.lang !== locale) { pinPosition.lang = locale; showPin(fixedPosition) }
  presentResult()
  dress(stage, app)
  stage.classList.toggle('presenting', !!result)
  stage.classList.toggle('failing', !!result?.bad)
  // Para medir las filas se necesita el alto de la tarjeta, no los 56 px del icono.
  stage.classList.toggle('closed', !kept)
  const st = state[app], s = shown(app), top = topNotice(app), none = nothing(s), up = stage.classList.contains('arriba')
  if (s) unseen.delete(s.id)
  const find = type => st.notices.findLast(n => n.type === type && (type === 'done' ? showsDone(n, s) : n.session === s?.id))
  const note = top ?? st.notices.find(n => n.type === 'ack' && (!n.session || n.session === (s?.id ?? NEW))), quiet = top || none
  const said = quiet ? undefined : find('done') ?? find('live'), image = quiet ? undefined : find('image')
  // When collapsed it isn't visible, so there's no need to look at it. With a permission in front, the room is
  // for the permission
  team = quiet || !kept ? null : teamOf(s)
  clearTimeout(parting)
  if (team?.end) parting = setTimeout(refresh, team.until - Date.now() + 20)

  const id = top ? top.id + '/' + top.step : ''
  if (id !== shownId) {
    // Un aviso nuevo duerme medio segundo; la pregunta siguiente del mismo, la mitad
    const same = !!top && shownId.startsWith(top.id + '/')
    shownId = id
    shownAt = performance.now() - (same ? 250 : 0)
    if (!same) {
      clearTimeout(waking)
      msg.classList.remove('awake')
      if (top) waking = setTimeout(() => msg.classList.add('awake'), CLICK_GUARD)
    }
  }

  if (team) {
    const tells = tellTeam(team), on = panel === 'agents'
    once('crew', [tells, on], () => drawTeam(tells, on))
  }
  /* Lo que cambia el alto de la tarjeta se hace todo junto, para que se mueva una sola vez */
  const changes = [], rows = none ? [] : rowsOf(s)
  // La ventana de Claude ya resume su último paso en la línea de estado.
  // Al recuperar una sesión no debe aparecer dos veces el mismo «Ejecutando…».
  const last = rows.at(-1)
  if (last?.pick?.name === 'Paso' && last.state === 'now' && last.text === statusOf(s)[0]) rows.pop()
  stage.setAttribute('aria-busy', String(none?.[2] === 'loading'))
  const zone = (name, data, draw) => once(name, data, () => changes.push([name, draw]))
  zone('none', !!none, () => core.classList.toggle('none', !!none))
  zone('head', s && [s.id, called(s), s.project, s.cwd, s.more, s.tasks.map(t => t.status)], () => drawHead(s))
  zone('msg', none ? [none, pluginError] : note && [note.id, note.message, note.step, note.failed, note.message ? note.status === 'refused' : note.text, note.bad], () => { none ? showBox(msg, nothingBox(none)) : note ? drawNotice(note) : (msg.hidden = true) })
  const text = !said ? '' : said.type === 'done' ? said.text : s.text.slice(s.textFrom)
  zone('said', said && [said.type, said.session, said.turn, text], () => { said ? drawSaid(said, text) : ($('said').hidden = true) })
  zone('shot', image && [image.session, image.shots.map(x => x.id)], () => { image ? drawShot(image) : ($('shot').hidden = true) })
  zone('team', !!team, () => { $('team').hidden = !team })
  zone('tasks', [kept, app, s?.id, rows, !!panel, !!result, !!top, up, innerHeight], () => {})
  if (changes.length) {
    const calm = changes.every(([name]) => name === 'tasks' || name === 'head')
    Move.grow(stage, () => { for (const [, draw] of changes) draw(); drawRows(s, rows, !!top) }, { timing: calm ? Move.PUSH : undefined, landing, done: shape })
    const bubble = note?.from && !none && msg.querySelector('.bubble')
    if (bubble) Move.fly(bubble, note.from, $('air'))
    const seal = $('said').querySelector('.seal:not(.drawn)')
    if (seal && said) Move.seal(seal)
  }
  landing = null
  for (const n of st.notices) if (n.from) n.from = null
  if (note?.message && !none) drawSent(msg.lastElementChild.firstElementChild, note)
  const more = top && !(top.request?.input?.questions?.length > 1) && msg.lastElementChild.querySelector('.more'), waiting = st.notices.filter(n => needsReply(n) && !n.later && !n.separate).length, turn = waiting > 1 ? tr('question.step', { step: 1, total: waiting }) : ''
  if (more && more.textContent !== turn) more.textContent = turn

  /* El borde se enciende si espera algo de ti o si ha terminado. La luz solo da la vuelta si no
     estabas mirando. */
  const edge = top ? { id: top.id, color: types[top.type].accent } : glow
  if ((edge?.id ?? '') !== lit) {
    lit = edge?.id ?? ''
    core.classList.toggle('keep', !!edge)
    if (edge) { core.style.setProperty('--light', edge.color); if (!opened && front !== APPS[app].id) Move.light(core) }
  }
  const starting = here() === NEW
  core.classList.toggle('starting', starting)
  const unfold = (kept || !alone()) && (opened || (!!panel && !result) || starting)
  const fold = Flow.beforeRail(stage, unfold, buttonOf(app))
  stage.classList.toggle('open', unfold)
  if (!kept || none || !stage.classList.contains('open')) contextMenu(false)
  $('face').setAttribute('aria-expanded', String(stage.classList.contains('open')))

  if (!none) {
    const [words, tone, live] = statusOf(s)
    $('foot').dataset.tone = tone
    $('status').title = words
    Move.phrase($('status'), words, live)
    // Un punto del plan a medias solo gira si Claude está trabajando
    $('tasks').classList.toggle('still', !s?.online || s.status === 'idle' || (s.status === 'waiting' && s.tasks.length > 0))
  }
  renderTime()

  const limit = pressing(app), used = limit?.percentUsed, share = Math.round(used ?? 0), week = limit?.kind === 'seven_day'
  $('spent').hidden = $('used').hidden = used == null
  $('spent').title = [week ? tr('meter.weekHint') : tr('meter.sessionHint'), limit?.resetsAt && tr('meter.reset', { time: when.format(new Date(limit.resetsAt)) })].filter(Boolean).join('\n')
  $('spent').ariaLabel = tr(week ? 'meter.weekly' : 'meter.session', { percent: share })
  $('spent').lastElementChild.textContent = week ? tr('meter.weekOf') : tr('meter.sessionOf')
  $('used').style.transform = `scaleX(${clamp(share / 100, 0, 1)})`
  $('foot').classList.toggle('high', used >= 80 && used < 95)
  $('foot').classList.toggle('full', used >= 95)
  Move.roll($('spent').firstElementChild, share)

  const agents = s?.agents.filter(x => !x.end && !x.review).length ?? 0
  // Hay agentes que no dicen cuánto llevan: mejor sin número que un cero que no es verdad
  const filled = s?.context?.percent, context = filled == null && s ? '' : Math.round(filled ?? 0)
  Move.dots($('agents').firstElementChild, Math.min(6, agents))
  Move.roll($('agents').lastElementChild, agents)
  $('agents').ariaLabel = tr('agents.count', { count: agents })
  $('arc').style.strokeDasharray = (context || 0) + ' 100'
  Move.roll($('usage').lastElementChild, context)
  $('usage').ariaLabel = context === '' ? tr('meter.title') : tr('meter.context', { percent: context })
  $('usage').title = (context === '' ? tr('meter.title') : tr('hint.context', { percent: context })) + '\n' + tr('hint.usage')

  const pictures = s?.images ?? []
  once('pile', pictures.map(i => i.id), () => {
    const [photo, pile, num] = $('shots').children
    photo.toggleAttribute('hidden', pictures.length > 0)
    num.hidden = !pictures.length
    Move.roll(num, pictures.length)
    $('shots').ariaLabel = tr('shots.count', { count: pictures.length })
    pile.replaceChildren(...pictures.slice(-3).map(p => { const img = el('img'); img.alt = ''; urlOf(p.id).then(url => { if (url) img.src = url; else { img.remove(); photo.toggleAttribute('hidden', pile.childElementCount > 0) } }); return img }))
  })

  // A un agente que solo se puede mirar también se le contesta si pide permiso o pregunta algo
  const open = takesText(top) || (starting ? may(app, 'new') : !!s?.online && may(app, 'write'))
  // With another conversation's result in front, it has to be clear which one your message goes to
  const write = result && s && s.id !== result.session ? tr('input.to', { name: clip(called(s), 14) }) : tr('input.write', { app: APPS[app].name })
  input.placeholder = talk.on ? (talk.ending ? tr('common.wait') : tr('input.listen')) : !takesText(top) ? (may(app, starting ? 'new' : 'write') ? write : tr('input.readOnly')) : top.type === 'question' ? tr('input.other') : top.request.kind === 'plan' ? tr('input.plan') : tr('input.deny')
  input.disabled = $('dictate').disabled = !open
  $('dictate').hidden = !preferences.dictates
  drawTabs()
  renderPanel()
  drawReading()
  Flow.afterRail(fold)
  const tone = top ? (top.type === 'question' ? 'ask' : 'wait') : none ? '' : $('foot').dataset.tone
  Flow.status(core, s?.id, tone, !!s?.online && !s.stale && kept && !offline)
  shape()
}

let queued = false
function refresh() {
  if (queued) return
  queued = true
  requestAnimationFrame(() => { queued = false; render() })
}
addEventListener('resize', refresh)

function renderTime() {
  const turn = shown(app)?.turn
  $('time').textContent = turn?.at ? clock((turn.end || Date.now()) - turn.at) : ''
  for (const e of scroll.querySelectorAll('[data-since]')) e.textContent = clock(Date.now() - e.dataset.since)
  // A plugin may not say when its own started
  if (team) $('team').querySelector('time').textContent = team.at ? clock((team.end || Date.now()) - team.at) : ''
}
setInterval(renderTime, 1000)
