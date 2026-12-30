'use strict'
/* Steerbar · hints: what shows when the mouse rests on something or the keyboard reaches it. It is each
   element's `title`, but styled like the card and never leaving the screen. The first line says what it is; the
   rest, what can be done. */

{
  const WAIT = 500, NEXT = 60, STILL = 400 // the wait; if you have just seen another one, it shows right away
  const GAP = 8, EDGE = 6
  const SIDE = GAP + 5, NARROW = 150 // next to the bar: how far it sits and the minimum to be readable
  const tip = $('tip')
  let on = null, words = '', timer = 0, last = -Infinity

  // While the hint is shown from here the element has no `title`, or Windows would show its own too
  const watch = new MutationObserver(take)
  const gone = new ResizeObserver(() => { if (on && !on.getClientRects().length) leave() })

  function take() {
    const now = on.getAttribute('title')
    if (now === null) return
    on.removeAttribute('title')
    if (now === words) return
    words = now
    if (!tip.hidden) words ? draw() : hide()
  }

  function enter(node) {
    if (node === on) return
    leave()
    if (!node) return
    on = node
    take()
    watch.observe(on, { attributes: true, attributeFilter: ['title'] })
    gone.observe(on)
    timer = setTimeout(show, performance.now() - last < STILL ? NEXT : WAIT)
  }

  function leave() {
    hide()
    if (!on) return
    watch.disconnect()
    gone.disconnect()
    if (!on.hasAttribute('title')) on.title = words
    on = null
    words = ''
  }

  function hide() {
    clearTimeout(timer)
    if (tip.hidden) return
    last = performance.now()
    tip.hidden = true
    on.removeAttribute('aria-describedby')
  }

  /* What can already be read in full doesn't need repeating */
  const cut = n => {
    if (getComputedStyle(n).overflow === 'visible') return false
    // The text is what gets measured: the shine on the phrase also overflows, and on purpose
    const text = document.createRange()
    text.selectNodeContents(n)
    const { width, height } = text.getBoundingClientRect()
    return width > n.clientWidth + 1 || height > n.clientHeight + 1
  }
  const repeats = () => on.innerText.trim() === words && ![on, ...on.querySelectorAll('*')].some(cut)

  function show() {
    if (!words || !loud.hidden || stage.classList.contains('travelling') || repeats()) return
    tip.hidden = false
    draw()
    if (on.ariaLabel !== words) on.setAttribute('aria-describedby', 'tip')
    if (!document.documentElement.classList.contains('calm')) tip.animate({ opacity: [0, 1] }, 110)
  }

  /* The bar's hints come out to one side: to the left if the card is on the right half of the screen, and to
     the right if it is on the left half. They only go the other way if they don't fit there. */
  function sideOf(room) {
    const card = stage.getBoundingClientRect(), [from, to] = screenEdges
    const right = card.left + card.right > from + (Number.isFinite(to) ? to : innerWidth)
    // The meter's menu already takes up one
    const taken = on === $('usage') && !shortcuts.hidden && (stage.classList.contains('izquierda') ? 'right' : 'left')
    return (right ? ['left', 'right'] : ['right', 'left']).find(side => side !== taken && room[side] >= Math.min(tip.offsetWidth, NARROW))
  }

  function draw() {
    tip.replaceChildren(...words.split('\n').map(line => el('span', '', line)))
    tip.style.maxWidth = ''
    const first = Math.max(0, screenEdges[0]) + EDGE, last = Math.min(innerWidth, screenEdges[1]) - EDGE
    let r = on.getBoundingClientRect()
    const room = { left: r.left - SIDE - first, right: last - r.right - SIDE }, side = on.closest('.rail') && sideOf(room)
    if (side && room[side] < tip.offsetWidth) tip.style.maxWidth = room[side] + 'px'
    else if (!side && on === $('usage') && !shortcuts.hidden) r = shortcuts.getBoundingClientRect()
    const w = tip.offsetWidth, h = tip.offsetHeight, end = last - w
    let x = r.left + (r.width - w) / 2, y = r.top - GAP - h
    if (side) {
      x = side === 'left' ? r.left - SIDE - w : r.right + SIDE
      y = r.top + (r.height - h) / 2
    } else if (y < EDGE) y = r.bottom + GAP
    tip.style.left = Math.round(clamp(x, first, Math.max(first, end))) + 'px'
    tip.style.top = Math.round(clamp(y, EDGE, innerHeight - EDGE - h)) + 'px'
  }

  const owner = n => {
    for (; n instanceof Element; n = n.parentElement) if (n === on || n.title) return n
    return null
  }
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') enter(owner(e.target)) })
  document.documentElement.addEventListener('pointerleave', leave)
  document.addEventListener('mouse', e => { if (!e.detail) leave() })
  document.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) enter(owner(e.target)) })
  document.addEventListener('focusout', e => { if (on?.contains(e.target)) leave() })
  // You are already doing something: it goes away, and doesn't come back until you leave and enter again
  for (const type of ['pointerdown', 'keydown', 'wheel', 'nudge', 'loud']) document.addEventListener(type, hide, { capture: true, passive: true })
  document.addEventListener('scroll', e => { if (on && e.target.contains(on)) hide() }, { capture: true, passive: true })
}
