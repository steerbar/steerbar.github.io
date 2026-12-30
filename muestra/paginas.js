'use strict'
/* Steerbar · lo que se abre al lado
   Una captura en grande o una página de un plugin salen en otra ventana, el lienzo (lienzo.html): aquí no cabrían.
   De las páginas, la tarjeta solo enseña la lista. Qué son y dónde se guardan lo decide su plugin. */

/* ---------- La otra ventana ---------- */

async function openCanvas(show) {
  const r = await api('/ui/canvas', show)
  // En un navegador no hay más ventanas: es otra pestaña
  if (r.url) window.open(r.url, '_blank', 'noopener')
  return r
}

/* Una captura en grande, con las demás de su conversación a los lados. Dice si se ha podido. */
async function openShot(session, id) {
  const s = sessions.get(session), images = (s?.images ?? []).map(({ id, at }) => ({ id, at })), at = images.findIndex(x => x.id === id)
  const r = await openCanvas({ kind: 'shots', app: s?.app ?? '', ...(at < 0 ? { images: [{ id }], at: 0 } : { images, at }) })
  return r.ok
}

/* ---------- Las páginas de los plugins ---------- */

const homes = new Map()       // lo que tiene escrito cada uno: { new, folder, pages }
let home = ''                 // de cuál es la lista que se ve
let onCanvas = null           // lo que enseña la otra ventana
let pageBusy = false, pageError = ''

const homesOn = () => addons.all.filter(x => x.pages && x.on)

function showHome(id) {
  const again = panel === 'pages' && home === id
  home = id
  pageError = ''
  kept = opened = true
  if (!again) panel = ''
  openPanel(again ? '' : 'pages')
}

/* Su botón va en la barra, detrás de los agentes */
const homeButtons = new Map()
function drawHomes() {
  const on = homesOn()
  for (const [id, b] of homeButtons) if (!on.some(x => x.id === id)) { b.remove(); homeButtons.delete(id) }
  for (const x of on) {
    let b = homeButtons.get(x.id)
    if (!b) {
      homeButtons.set(x.id, b = button('', '', () => showHome(x.id)))
      b.id = 'pages-' + x.id
    }
    if (b.look !== x.print) {
      b.look = x.print
      b.style.setProperty('--own', x.pages.color || PLAIN)
      b.replaceChildren(emblem({ ...x, icon: x.pages.icon }))
    }
    if (!b.isConnected) $('apps').append(b)
    b.ariaLabel = textOf(x, 'name')
    if (b.title !== b.ariaLabel) b.title = b.ariaLabel
    b.classList.toggle('on', panel === 'pages' && home === x.id)
  }
  // Lo han apagado con su lista a la vista
  if (panel === 'pages' && !on.some(x => x.id === home)) openPanel('')
}

async function openPage(id) {
  pageBusy = true
  pageError = ''
  refresh()
  const r = await openCanvas({ kind: 'page', plugin: home, page: id })
  pageBusy = false
  if (!r.ok) pageError = r.reason
  refresh()
}

/* De hoy, la hora. De antes, el día. */
function dayOf(at) {
  if (!at) return ''
  const day = new Date(at), now = new Date()
  if (day.toDateString() === now.toDateString()) return day.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  return day.toLocaleDateString(locale, { day: 'numeric', month: 'short', ...(day.getFullYear() !== now.getFullYear() && { year: 'numeric' }) })
}

panels.pages = {
  title: () => { const x = pluginOf(home); return x ? textOf(x, 'name') : '' },
  data: () => [home, homes.get(home), onCanvas, pageBusy, pageError, pluginOf(home)?.problem, new Date().toDateString()],
  draw() {
    const x = pluginOf(home), { new: fresh, pages = [], folder } = homes.get(home) ?? {}, rows = []
    if (x?.problem) return [el('p', 'hint error', explain(x.problem)), button(tr('plugins.view'), 'link', () => showPlugin(home))]
    if (fresh) {
      const b = button(pageBusy ? tr('common.wait') : fresh, 'wide', () => openPage(''))
      b.disabled = pageBusy
      rows.push(b)
    }
    rows.push(...wrong(pageError))
    for (const { id, title, note, at } of pages) {
      const there = onCanvas?.kind === 'page' && onCanvas.plugin === home && onCanvas.page === id
      rows.push(entry(null, title || tr('pages.untitled'), el('span', 'later', dayOf(at)), note, () => openPage(id), there ? 'leaf on' : 'leaf'))
    }
    if (!pages.length) rows.push(el('p', 'hint', tr('pages.empty')))
    if (folder) rows.push(button(tr('pages.folder'), 'link quiet', () => askAddons('folder', home)))
    return rows
  },
}
