'use strict'
/* Steerbar · los plugins
   Lo que se le añade a Steerbar sin tocar Steerbar: agentes, apariencias y programas que escuchan.
   Aquí se ven, se encienden y se apagan. Quien los abre y los vigila es el núcleo. */

const NOTHING = { agents: [], all: [], offers: [], skin: null, chosen: '' }
let addons = NOTHING, pluginBusy = '', addonError = ''
let checkingPlugins = false, catalogStatus = '', lastCatalog = 0
const pluginOf = id => addons.all.find(x => x.id === id)

function setAddons(news) {
  addons = news ?? NOTHING
  setAgents(addons.agents)
  skin = addons.skin
}

async function askAddons(action, id = '', print = undefined) {
  if (pluginBusy) return false
  if (action !== 'list') { pluginBusy = id; addonError = ''; refresh() }
  const r = await api('/ui/addons', { action, id, print })
  if (action !== 'list') pluginBusy = ''
  if (r.ok) setAddons(r)
  else if (action !== 'list') addonError = r.reason
  refresh()
  return r.ok
}
/* La lista local se sigue leyendo cada tres segundos. Solo se consulta GitHub al entrar en la tienda
   o al pedirlo, y el último catálogo comprobado sigue disponible si no hay conexión. */
async function checkPlugins() {
  if (checkingPlugins || pluginBusy) return
  checkingPlugins = true
  catalogStatus = addonError = ''
  refresh()
  const r = await api('/ui/addons', { action: 'catalog' })
  checkingPlugins = false
  if (r.ok) {
    setAddons(r)
    lastCatalog = Date.now()
    catalogStatus = 'plugins.checked'
  } else {
    addonError = r.reason
    catalogStatus = 'plugins.cached'
  }
  refresh()
}

function catalogControls() {
  const check = button(tr(checkingPlugins ? 'plugins.checking' : 'plugins.check'), 'link', checkPlugins)
  check.disabled = checkingPlugins || !!pluginBusy
  return [check, ...wrong(addonError), ...(catalogStatus ? [el('p', 'hint', tr(catalogStatus))] : [])]
}
/* Someone adding one by hand sees it appear without closing settings */
const lookForPlugins = () => askAddons('list')
setInterval(() => { if (['agents', 'plugins', 'look'].some(inSettings) && !pluginBusy) lookForPlugins() }, 3000)

/* ---------- Un agente de plugin sin conversaciones ---------- */

/* Título, explicación y botón, como los de `nothing` */
function idleAgent(a) {
  const { id, name } = APPS[a], x = pluginOf(id)
  if (x && !x.on) return [tr('plugins.disabled', { name }), tr('plugins.enable'), tr('plugins.view'), () => showPlugin(id)]
  if (x?.state === 'opening') return [tr('plugins.opening', { name }), '', 'loading']
  if (x?.problem) return [tr('plugins.failed', { name }), explain(x.problem), tr('plugins.view'), () => showPlugin(id)]
  if (may(a, 'new')) return [tr('empty.noChats'), tr('plugins.start', { name }), tr('plugins.new'), () => fresh(a)]
  return [tr('empty.noChats'), tr('plugins.wait', { name })]
}

/* ---------- La lista ---------- */

const looks = x => tr('plugins.skins', { count: x.skins.length })

/* Cómo está: la marca y lo que dice */
function healthOf(x) {
  if (x.state === 'wrong') return ['wait', tr('plugins.invalid')]
  if (x.changed) return ['wait', tr('plugins.changed')]
  if (x.state === 'broken') return ['wait', tr('plugins.broken')]
  if (x.state === 'again') return ['wait', tr('plugins.retry')]
  if (x.state === 'opening') return ['busy', tr('plugins.starting')]
  return x.state === 'on' ? ['done', tr('plugins.on')] : ['', tr('plugins.off')]
}
/* What it is, in two words */
const kindOf = x => tr('plugins.' + (x.agent ? 'isAgent' : x.pages ? 'isPages' : x.listens ? 'isListener' : x.backdrop ? 'isBackdrop' : x.run ? 'isProgram' : 'isTheme'))

function pluginIcon(x) {
  const own = x.agent || x.pages
  if (!own) return icon(x.skins.length && (x.backdrop || !x.run) ? 'skin' : 'plugin')
  return coloured(emblem({ ...x, icon: own.icon }), own.color || PLAIN)
}
const showPlugin = id => { addonError = ''; openSettings('plugins', id) }

function pluginRow(x) {
  const [look, health] = healthOf(x), alert = look === 'wait'
  const note = x.update ? tr('plugins.available', x.update) : alert ? health : x.run ? tr('plugins.now', { what: kindOf(x), state: health }) : kindOf(x)
  // To turn one on you first have to see what it runs: the switch leads to its entry, and the button is there
  const flip = x.run && x.state !== 'wrong' && (on => on ? showPlugin(x.id) : askAddons('off', x.id))
  return folder(x.id, pluginIcon(x), textOf(x, 'name'), note, { on: x.on, flip, busy: pluginBusy === x.id, alert, right: !flip && x.skins.length ? el('span', 'later', looks(x)) : null }, () => pluginSheet(x))
}

/* ---------- Uno ---------- */

/* Antes de encenderlo se ve qué abre y qué podrá hacer */
function pluginSheet(x) {
  const rows = [], busy = pluginBusy === x.id, tells = textOf(x, 'description')
  const act = (text, look, action) => {
    const b = button(busy ? tr('common.wait') : text, look, () => askAddons(action, x.id, action === 'update' ? x.update.print : x.print))
    b.disabled = !!pluginBusy || (action === 'update' && checkingPlugins)
    return b
  }
  if (x.update) {
    if (x.run) rows.push(el('p', 'hint', tr('plugins.updateHint')))
    rows.push(act(tr('plugins.update', x.update), 'wide', 'update'))
  }
  if (tells) rows.push(el('p', 'tells', tells))
  if (x.state === 'wrong') rows.push(el('p', 'hint error', explain(x.problem)), el('p', 'hint', tr('plugins.fix')))
  else {
    const can = { write: tr('plugins.write'), new: tr('plugins.create'), ask: tr('plugins.approve') }, all = (x.can ?? []).map(what => can[what])
    if (x.agent) rows.push(line(tr('plugins.add', { name: x.name }), all.length ? tr('plugins.can', { list: joined.format(all) }) : tr('plugins.readOnly')))
    if (x.pages) rows.push(line(tr('plugins.pages'), tr('plugins.pagesHint')))
    if (x.listens) rows.push(line(tr('plugins.listens'), tr('plugins.listensHint')))
    if (x.skins.length) rows.push(item(looks(x), tr(x.backdrop ? 'plugins.backdropHint' : 'plugins.themeHint'), false, () => openSettings('look')))
    if (x.run) rows.push(line(tr('plugins.run'), tr('plugins.trust')), el('div', 'cmd', x.run))
    if (x.problem) rows.push(el('p', 'hint error', explain(x.problem)))
    if (x.changed) rows.push(el('p', 'hint', tr('plugins.review')), act(tr('plugins.accept'), 'wide', 'on'))
    else if (x.state === 'broken') rows.push(act(tr('plugins.reopen'), 'wide', 'on'))
    else if (x.run && !x.on) rows.push(act(tr('plugins.turnOn'), 'wide', 'on'))
  }
  const who = [x.author && tr('plugins.author', { author: x.author }), x.version && tr('plugins.version', { version: x.version }), x.homepage?.replace(/^https:\/\//, '')].filter(Boolean).join(' · ')
  if (who) rows.push(el('p', 'hint', who))
  if (setting.sure !== x.id) return [...rows, button(tr('plugins.remove'), 'link quiet', () => { setting.sure = x.id; refresh(); requestAnimationFrame(() => reveal(x.id)) })]
  return [...rows, el('p', 'hint', tr('plugins.bin')), act(tr('plugins.removeNow'), 'wide quiet', 'remove')]
}

/* ---------- Add ---------- */

/* The ones made by Steerbar are added with one click; anyone else's, by copying their folder */
function pluginStore() {
  const offers = addons.offers ?? []
  return [
    goBack(), el('h3', '', tr('plugins.ours')),
    ...offers.map(x => {
      const get = button(pluginBusy === x.id ? tr('plugins.getting') : tr('common.add'), 'link', async () => { if (await askAddons('add', x.id, x.print)) showPlugin(x.id) })
      const box = el('div', 'offer')
      get.disabled = !!pluginBusy || checkingPlugins
      get.ariaLabel = tr('common.add') + ' ' + textOf(x, 'name')
      box.append(entry(x.agent ? emblem(x) : icon(x.pages ? 'page' : 'skin'), textOf(x, 'name'), null, textOf(x, 'description'), null, 'full'), get)
      return box
    }),
    ...catalogControls(),
    el('p', 'hint', offers.length ? tr('plugins.oursHint') : tr('plugins.haveAll')),
    el('h3', '', tr('plugins.others')), el('p', 'hint', tr('plugins.othersHint')),
    button(tr('plugins.folder'), 'wide quiet', () => askAddons('folder')),
  ]
}

SECTIONS.plugins = {
  open: () => {
    lookForPlugins()
    if (setting.page === 'store' && Date.now() - lastCatalog > 15 * 60 * 1000) checkPlugins()
  },
  data: () => [addons.all, addons.offers, pluginBusy, addonError, checkingPlugins, catalogStatus],
  draw: () => setting.page === 'store' ? pluginStore() : [
    ...addons.all.flatMap(pluginRow),
    el('p', 'hint', tr(addons.all.length ? 'plugins.tap' : 'plugins.none')),
    button(tr('plugins.more'), 'wide' + (addons.all.length ? ' quiet' : ''), () => openSettings('plugins', '', 'store')),
    ...catalogControls(),
  ],
}

/* ---------- Themes ---------- */

/* Una muestra: el fondo, las piezas, el color y la letra */
function swatch(colors) {
  const box = el('i', 'swatch')
  for (const color of colors) { const part = el('i'); part.style.background = color; box.append(part) }
  return box
}
/* Las dos que vienen con Steerbar. Una muestra son cuatro colores: papel, botones, detalles y letra */
const houseSkins = () => [
  ['', tr('theme.dark'), tr('theme.darkHint'), ['#090909', '#1c1c1c', '#ffad83', '#ececec']],
  ['steerbar/clara', tr('theme.light'), tr('theme.lightHint'), ['#ffffff', '#e6e6ea', '#b4532a', '#1d1d21']],
]
const skinNow = () => addons.skin ? addons.chosen : ''
/* Las de casa y, después, las de los plugins */
const skinChoices = () => [...houseSkins(), ...addons.all.flatMap(x => x.skins.map(s => [x.id + '/' + s.id, textOf(s, 'name'), textOf(s, 'description'), s.sample]))]
  .map(([id, name, note, sample]) => entry(swatch(sample), name, skinNow() === id && icon('check'), note, () => askAddons('skin', id), 'full'))

/* La que está puesta es de un plugin que pinta detrás, y ahora no puede: por qué, y dónde se arregla */
function notPainting() {
  const x = addons.skin && pluginOf(addons.skin.plugin), name = x && textOf(x, 'name')
  const say = (text, where, action) => [el('p', 'hint', text), button(where, 'link', action)]
  if (!x?.backdrop || x.state === 'opening') return []
  if (x.state !== 'on' || x.changed) return say(tr(x.on ? 'plugins.failed' : 'look.still', { name }), tr('plugins.view'), () => showPlugin(x.id))
  return Backdrop.refused() ? say(tr('look.captured', { name }), tr('settings.general'), () => openSettings('general')) : []
}
