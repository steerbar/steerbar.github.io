'use strict'
/* Steerbar · cuándo se abre, y qué parte de la pantalla ocupa */

/* ---------- Ventana ---------- */

/* La zona de paso hasta el menú también cuenta en la ventana nativa. El pequeño
   margen de salida permite llegar en diagonal sin que desaparezcan las opciones. */
const context = $('context'), shortcuts = $('context-menu')
let contextTimer = 0
function contextMenu(show) {
  clearTimeout(contextTimer)
  if (shortcuts.hidden === !show) return
  shortcuts.hidden = !show
  $('usage').setAttribute('aria-expanded', String(show))
  shape()
}
function closeContextSoon() {
  clearTimeout(contextTimer)
  contextTimer = setTimeout(() => {
    if (!context.matches(':hover, :focus-within')) contextMenu(false)
  }, 200)
}
context.addEventListener('pointerenter', () => contextMenu(true))
context.addEventListener('pointerleave', closeContextSoon)
context.addEventListener('focusin', () => contextMenu(true))
context.addEventListener('focusout', closeContextSoon)
context.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !shortcuts.hidden) {
    e.stopPropagation()
    $('usage').focus()
    contextMenu(false)
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    contextMenu(true)
    const first = e.target === $('final') || (e.target === $('usage') && e.key === 'ArrowDown')
    $(first ? 'agents' : 'final').focus()
  }
})

const window_ = (action, more) => { if (shell) api('/ui/shell', { action, ...more }) }

/* Un permiso o una pregunta la hace visible aunque estuviera oculta, sin quitarte el foco */
function wake(a = app) {
  if (shell) window_('show')
  else stage.hidden = false
  if (!kept) {
    kept = true
    // Mostrar el aviso pendiente, sin enfocar el cuadro ni enviar nada.
    shownId = ''
    visit(a)
  }
}

/* Los botones salen al acercar el ratón y aguantan un poco cuando se va. Solo
   salen con el ratón encima del icono; al irse, se recogen. Pedir otra vez lo
   que ya va de camino no lo retrasa: mientras dictas, voz.js lo pide con cada
   cambio de volumen. */
let leaving = 0, toward = null
function hover(inside) {
  if (stage.classList.contains('travelling')) return
  if (toward === inside) return
  clearTimeout(leaving)
  toward = inside
  leaving = setTimeout(() => {
    toward = null
    if (opened === inside || (!inside && document.activeElement === input)) return
    opened = inside
    if (inside) glow = null
    refresh()
  }, inside ? ENTER : LINGER)
}
stage.addEventListener('pointerenter', () => hover(true))
stage.addEventListener('pointerleave', () => hover(false))
stage.addEventListener('focusin', () => hover(true))
stage.addEventListener('focusout', () => hover(stage.matches(':hover')))
/* La ventana sabe mejor que la página cuándo se va el ratón, porque a partir de ahí no le llega */
document.addEventListener('mouse', e => hover(e.detail))

/* Le dice a la ventana qué zonas son Steerbar; el resto deja pasar los clics a lo que haya detrás.
   Con los botones fuera cuenta todo el rectángulo, para no perder el ratón por los huecos. */
let shapeSent = '', shapeTimer = 0
/* On collapsing, the face moves out from under the mouse. The space it leaves still counts for a moment: if a
   second click comes, the program behind must not get it. */
let trace = null, traceTimer = 0
function footprint(ms) {
  const { x, y, right, bottom } = $('face').getBoundingClientRect()
  trace = [x, y, right, bottom]
  clearTimeout(traceTimer)
  traceTimer = setTimeout(() => { trace = null; shape() }, ms)
}
function shape() {
  Backdrop.sync()
  if (!shell || shapeTimer || stage.classList.contains('travelling')) return
  shapeTimer = setTimeout(() => {
    shapeTimer = 0
    if (stage.classList.contains('travelling')) return
    const box = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.right, r.bottom] }
    const closed = stage.classList.contains('closed')
    const seen = closed ? [$('rail')] : [$('tabs'), core, $('rail')]
    if (panel) seen.push(detail)
    let boxes = seen.map(box)
    if (stage.classList.contains('open')) {
      if (!shortcuts.hidden) {
        const mid = context.getBoundingClientRect().top + context.offsetHeight / 2
        const pad = shortcuts.offsetHeight / 2 + 6
        shortcuts.style.setProperty('--shift', (clamp(mid, pad, innerHeight - pad) - mid) + 'px')
        boxes.push(box(shortcuts))
      }
      if (!loud.hidden) boxes.push(box(loud))
      if (!closed) boxes.push(box($('lower')))
      const edge = (i, pick, gap) => pick(...boxes.map(b => b[i])) + gap
      boxes = [[edge(0, Math.min, -10), edge(1, Math.min, -10), edge(2, Math.max, 10), edge(3, Math.max, 10)]]
    }
    if (trace) boxes.push(trace)
    const rects = boxes.map(([x, y, right, bottom]) => [x, y, right - x, bottom - y].map(Math.round))
    const look = { rects, slack: slack() }, sig = JSON.stringify(look)
    if (sig !== shapeSent) { shapeSent = sig; window_('shape', look) }
  }, 40)
}
const resized = new ResizeObserver(shape)
for (const e of [core, detail, $('lower'), $('rail'), $('tabs')]) resized.observe(e)
stage.addEventListener('transitionend', shape)
