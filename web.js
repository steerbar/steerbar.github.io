'use strict'
/* La documentación de Steerbar: idioma, colores, menú, índice, copiar, buscador y el juego de su entrada */

const $ = id => document.getElementById(id), todos = (que, donde = document) => [...donde.querySelectorAll(que)]
const quieto = matchMedia('(prefers-reduced-motion:reduce)')
const raiz = document.documentElement, t = (es, en) => raiz.lang === 'en' ? en : es
const guarda = (que, valor) => { try { valor ? localStorage[que] = valor : localStorage.removeItem(que) } catch { /* sin permiso para guardar, dura lo que la página */ } }

/* ---------- Idioma ---------- */

/* El botón es un enlace a la misma página en el otro. Se guarda para abrir steer.bar en el que se ha elegido */
$('idioma').onclick = e => guarda('idioma', e.currentTarget.hreflang)

/* ---------- Colores ---------- */

const botonesDeTema = todos('.tema button')
function tine(tema) {
  raiz.dataset.tema = tema
  for (const b of botonesDeTema) b.setAttribute('aria-pressed', b.dataset.tema === tema)
}
for (const b of botonesDeTema) b.onclick = () => { tine(b.dataset.tema); guarda('tema', b.dataset.tema) }
tine(raiz.dataset.tema || '')

/* ---------- Menú del móvil ---------- */

const menu = $('menu'), abreMenu = $('abre-menu')
function despliega(si) { document.body.classList.toggle('con-menu', si); abreMenu.setAttribute('aria-expanded', si) }
abreMenu.onclick = () => despliega(!document.body.classList.contains('con-menu'))
document.addEventListener('click', e => { if (!menu.contains(e.target) && !abreMenu.contains(e.target)) despliega(false) })
menu.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })

/* ---------- Índice: marca el apartado que se está leyendo ---------- */

const enIndice = todos('.indice a[href^="#"]').map(a => [a, $(decodeURIComponent(a.hash.slice(1)))]).filter(([, h]) => h)
function marca() {
  const abajo = innerHeight + scrollY >= raiz.scrollHeight - 4
  const [actual] = abajo ? enIndice.at(-1) : enIndice.findLast(([, h]) => h.getBoundingClientRect().top < 130) ?? enIndice[0]
  for (const [a] of enIndice) a.classList.toggle('aqui', a === actual)
}
document.addEventListener('click', e => { raiz.classList.toggle('suave', !!e.target.closest('a[href^="#"]')) }, true)
if (enIndice.length) { addEventListener('scroll', marca, { passive: true }); addEventListener('resize', marca); marca() }

/* ---------- Copiar ---------- */

async function copia(texto) {
  try { await navigator.clipboard.writeText(texto) } catch {
    const t = document.body.appendChild(Object.assign(document.createElement('textarea'), { value: texto }))
    t.select()
    document.execCommand('copy')
    t.remove()
  }
}
for (const b of todos('.copia')) b.onclick = async () => {
  await copia(b.dataset.texto ?? (b.id === 'copia-pagina' ? $('md').textContent : b.closest('.codigo').querySelector('code').textContent))
  const letrero = b.querySelector('span') ?? b, antes = letrero.textContent
  if (b.classList.contains('hecho')) return
  letrero.textContent = t('Copiado', 'Copied')
  b.classList.add('hecho')
  setTimeout(() => { letrero.textContent = antes; b.classList.remove('hecho') }, 1600)
}

/* ---------- Hojas: varios archivos en el mismo sitio ---------- */

for (const lista of todos('[role=tablist]')) {
  const hojas = todos('[role=tab]', lista)
  const pon = una => {
    for (const h of hojas) {
      h.setAttribute('aria-selected', h === una)
      h.tabIndex = h === una ? 0 : -1
      $(h.getAttribute('aria-controls')).hidden = h !== una
    }
  }
  hojas.forEach((h, i) => {
    h.onclick = () => pon(h)
    h.onkeydown = e => {
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!paso) return
      const otra = hojas.at((i + paso) % hojas.length)
      pon(otra)
      otra.focus()
    }
  })
}

/* ---------- Buscador ---------- */

const buscador = $('buscador'), que = $('que'), hallado = $('hallado')
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase()
const pon = (tag, texto, dentro) => { const e = document.createElement(tag); e.append(texto); dentro?.append(e); return e }

/* Los textos se cargan la primera vez que se busca. Con un <script>, también funciona abierta desde una carpeta */
let textos
const carga = () => textos ??= new Promise((si, no) => { const s = document.createElement('script'); s.src = 'buscar.js'; s.onload = () => si(BUSCAR.map(([donde, pagina, apartado, texto, claves]) => ({ donde, pagina, apartado, texto, enPagina: llano(pagina), enApartado: llano(apartado + ' ' + claves), enTexto: llano(texto) }))); s.onerror = no; document.head.append(s) })

async function busca() {
  const palabras = llano(que.value).split(/\s+/).filter(Boolean)
  if (!palabras.length) return hallado.replaceChildren()
  const lista = await carga()
  // Tienen que estar todas. Vale más en el título que en el texto, y al empezar una palabra que en medio
  const puntos = x => palabras.reduce((n, p) => {
    const v = x.enApartado.includes(p) ? 6 : x.enPagina.includes(p) ? 4 : x.enTexto.includes(p) ? 1 : 0
    return n && v ? n + v + (new RegExp('(^|[^a-z0-9])' + p.replace(/[^a-z0-9]/g, '\\$&')).test(`${x.enApartado} ${x.enPagina} ${x.enTexto}`) ? 2 : 0) : 0
  }, 1)
  const senala = (texto, sitio) => {
    const plano = llano(texto)
    for (let k = 0; k < texto.length;) {
      const cual = palabras.find(p => plano.startsWith(p, k))
      if (cual) { pon('mark', texto.slice(k, k + cual.length), sitio); k += cual.length } else sitio.append(texto[k++])
    }
    sitio.normalize()
  }
  const mejores = lista.map(x => [puntos(x), x]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 12)
  hallado.replaceChildren(...mejores.map(([, x], i) => {
    const li = document.createElement('li'), a = pon('a', '', li), titulo = pon('strong', '', a)
    a.href = x.donde.includes('.html') ? x.donde : x.donde + '.html'
    a.classList.toggle('elegido', !i)
    senala(x.apartado || x.pagina, titulo)
    if (x.apartado) pon('small', '  ' + x.pagina, titulo)
    // El trozo donde sale lo que se busca
    const sitio = Math.min(...palabras.map(p => x.enTexto.indexOf(p)).filter(n => n >= 0)), desde = sitio > 60 && sitio < Infinity ? x.texto.indexOf(' ', sitio - 50) + 1 : 0
    const trozo = x.texto.slice(desde, desde + 150)
    senala((desde ? '…' : '') + (desde + 150 < x.texto.length ? trozo.replace(/\s+\S*$/, '…') : trozo), pon('span', '', a))
    return li
  }))
  if (!mejores.length) { const li = document.createElement('li'); pon('p', t(`Nada con «${que.value.trim()}». Prueba con otra palabra.`, `Nothing for “${que.value.trim()}”. Try another word.`), li); hallado.append(li) }
}
function abre() { despliega(false); buscador.showModal(); que.select(); carga().catch(() => {}) }
$('abre-buscador').onclick = abre
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || e.key === '/' && !buscador.open && !e.target.closest('input,textarea')) { e.preventDefault(); if (!buscador.open) abre() }
})
que.oninput = busca
que.onkeydown = e => {
  const salidas = todos('a', hallado), i = salidas.findIndex(a => a.classList.contains('elegido'))
  if (e.key === 'Enter') { e.preventDefault(); salidas[i]?.click() }
  const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key]
  if (!paso || !salidas.length) return
  e.preventDefault()
  salidas[i]?.classList.remove('elegido')
  const otra = salidas.at((i + paso) % salidas.length)
  otra.classList.add('elegido')
  otra.scrollIntoView({ block: 'nearest' })
}
hallado.onclick = e => { if (e.target.closest('a')) buscador.close() }
buscador.onclick = e => { if (e.target === buscador) buscador.close() }

/* ---------- El juego de la entrada ---------- */

const juego = $('juego')
if (juego) {
  const tarjeta = $('tarjeta'), jugador = $('jugador'), cuenta = $('cuenta'), casos = todos('#casos button')
  const JUGANDO = t('Claude está subiendo el salto. Tú sigue jugando: pulsa en el muñeco.', 'Claude is raising the jump. Keep playing: click the character.')
  const DICE = {
    encargo: { working: JUGANDO, thinking: JUGANDO, permission: t('Te necesita un momento. Contéstale en la tarjeta.', 'It needs you for a moment. Answer on the card.'), done: t('Ya está. Ahora saltas un 20 % más.', 'Done. Now you jump 20% higher.') },
    pregunta: { question: t('Quiere saber algo. Elige tú el salto.', 'It wants to know something. You choose the jump.'), working: t('Claude sigue trabajando.', 'Claude keeps working.') },
    varias: { working: t('Tres conversaciones, una pestaña para cada una.', 'Three conversations, one tab for each.'), permission: t('La que te necesita pasa delante.', 'The one that needs you comes to the front.') },
    agente: { working: t('Otro agente llega con un plugin, y sale como los demás.', 'Another agent comes with a plugin, and looks just like the others.') },
    apariencia: { working: t('La misma tarjeta, con una apariencia clara.', 'The same card, with a light theme.') },
  }
  let caso = 'encargo', alto = 180, solo = true, saltando = null, empezado = false, aLaVista = false

  function salta(largo = 0) {
    if (saltando) return
    const h = Math.min(alto, juego.clientHeight * .4)
    saltando = jugador.animate([
      { translate: '0 0', scale: '1 1', easing: 'cubic-bezier(.3,0,.6,1)' },
      { translate: '0 0', scale: '1.12 .86', offset: .12, easing: 'cubic-bezier(.12,.7,.4,1)' },
      { translate: `${largo / 2}px ${-h}px`, scale: '.95 1.06', offset: .52, easing: 'cubic-bezier(.6,0,.9,.4)' },
      { translate: `${largo}px 0`, scale: '1.14 .84', offset: .88, easing: 'ease-out' },
      { translate: `${largo}px 0`, scale: '1 1' },
    ], { duration: quieto.matches ? 1 : 780, fill: largo ? 'forwards' : 'none' })
    const mio = saltando
    mio.finished.then(() => { saltando = null; if (largo) setTimeout(() => { mio.cancel(); salta() }, 900) }, () => { saltando = null })
  }
  jugador.onclick = () => { solo = false; salta() }
  setInterval(() => { if (solo && aLaVista && !quieto.matches && !document.hidden) salta() }, 3100)

  const ensena = show => tarjeta.contentWindow.postMessage({ show }, '*')
  function elige(b) {
    caso = b.dataset.caso
    juego.className = 'juego e' + b.dataset.escena
    for (const x of casos) x.setAttribute('aria-pressed', x === b)
    alto = 180
    $('record').classList.remove('sale')
    // La tarjeta solo avisa cuando cambia de cara, y dos casos pueden empezar con la misma
    cuenta.textContent = Object.values(DICE[caso])[0]
    ensena(caso)
  }
  for (const b of casos) b.onclick = () => elige(b)

  // La tarjeta cuenta cómo está su cara y si ya ha terminado: el muñeco y el rótulo le siguen
  addEventListener('message', e => {
    if (e.source !== tarjeta.contentWindow || !e.data?.steerbar) return
    if (e.data.ready) { $('cartel')?.remove(); empezado = false; arranca() }
    const dice = DICE[caso][e.data.mood]
    if (dice && cuenta.textContent !== dice) cuenta.textContent = dice
    if (e.data.jump === 'largo') salta(110)
    if (e.data.jump === 'alto') { alto = 216; $('record').classList.add('sale'); setTimeout(salta, 250) }
  })
  function arranca() { if (!empezado && aLaVista) { empezado = true; ensena(caso) } }
  new IntersectionObserver(([x]) => { aLaVista = x.isIntersecting; arranca() }, { threshold: .3 }).observe(juego)
  tarjeta.contentWindow.postMessage({ hello: true }, '*')
}
