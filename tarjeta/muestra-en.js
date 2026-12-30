'use strict'
/* Steerbar · la muestra, en inglés. Con la dirección acabada en ?en
   Los datos de mentira de la app están en español (interfaz/demo.js). Aquí se cambian por el camino: todo lo
   que le llega a la tarjeta pasa por receive() y por api(). Está lo que sale en la portada, en la entrada
   a la documentación y en las fotos. */
if (location.search === '?en') {
  const DICE = new Map(Object.entries({
    // Las conversaciones
    'Vestuario': 'Wardrobe', 'D:\\Vestuario': 'D:\\Wardrobe', 'Vestuario: gafas, rueda y prueba en el juego': 'Wardrobe: goggles, wheel and a test in the game',
    'mi-juego': 'my-game', 'D:\\juego': 'D:\\game', 'Subir el salto del jugador': 'Raise the player’s jump',
    'tienda': 'store', 'D:\\tienda': 'D:\\store', 'Página de la tienda': 'Store page',
    'Arreglar el menú': 'Fix the menu', 'Un cuento con un faro': 'A story with a lighthouse', 'Hasta que una noche se encendió.': 'Until one night it lit up.',
    'Perfil casa': 'Home profile', 'Resumen de la semana': 'Weekly summary',
    // Los planes
    'Sacar dos fotos: general y de cerca': 'Take two photos: wide and close-up', 'Preparar tablero de materiales': 'Set up the materials board', 'Verlo en el juego y hacer las fotos': 'See it in the game and take the photos',
    'Explicar cada mapa con fotos': 'Explain each map with photos', 'Montar un sitio fijo de pruebas': 'Build a permanent test spot', 'Dejarlo todo apuntado': 'Write everything down',
    'Leer los correos': 'Read the emails', 'Apuntar lo pendiente': 'Note what’s pending', 'Escribir el resumen': 'Write the summary', 'Dejarlo en el escritorio': 'Leave it on the desktop',
    // Lo que hacen
    'python fotos.py': 'python photos.py', 'Fotografía los otros cinco tableros': 'Photograph the other boards', 'Compila el proyecto': 'Build the project', 'Pasa las pruebas': 'Run the tests',
    'D:\\juego\\jugador.js': 'D:\\game\\player.js', 'D:\\juego\\camara.js': 'D:\\game\\camera.js', 'gravedad': 'gravity', 'notas/lunes.md': 'notes/monday.md', 'Mirando el calendario': 'Checking the calendar',
    'Busca referencias de gafas': 'Find goggle references', 'gafas aviador': 'aviator goggles', 'Revisa los mapas de textura': 'Check the texture maps', 'D:\\ropa\\normal.png': 'D:\\clothes\\normal.png',
    'El salto ya sube **un 20 % más** y las pruebas pasan.\n\nHe tocado dos archivos:\n\n- `jugador.js`: la fuerza del salto pasa de 9 a 10,8.\n- `camara.js`: la cámara espera 80 ms antes de seguirte, para que se note el impulso.\n\n```js\nconst SALTO = 10.8\nconst ESPERA = 80\n```\n\nSi te parece demasiado, baja `SALTO` a 10. No he cambiado la gravedad, porque también la usan las cajas.':
      'The jump now goes **20% higher** and the tests pass.\n\nI changed two files:\n\n- `player.js`: the jump force goes from 9 to 10.8.\n- `camera.js`: the camera waits 80 ms before it follows you, so you can feel the push.\n\n```js\nconst JUMP = 10.8\nconst DELAY = 80\n```\n\nIf it’s too much, lower `JUMP` to 10. I haven’t changed gravity, because the boxes use it too.',
    // Lo que preguntan
    '¿Qué incluyo en el resumen?': 'What should I include in the summary?', 'Resumen': 'Summary', 'Toda la semana': 'The whole week', 'Solo lo pendiente': 'Only pending tasks',
    '¿Qué salto prefieres?': 'Which jump do you prefer?', 'Salto': 'Jump', 'Más alto': 'Higher', 'Sube un 20 % y tarda lo mismo en caer': 'Goes up 20% and takes just as long to land', 'Más largo': 'Longer', 'La misma altura, pero llegas más lejos': 'The same height, but you go farther',
    // El plugin de otra persona
    'Lámpara': 'Lamp', 'Enciende la luz de tu mesa cuando un agente te necesita.': 'Turns on your desk lamp when an agent needs you.', 'node lampara.mjs': 'node lamp.mjs',
  }))
  // Las conversaciones se siguen llamando igual por dentro: la muestra las busca por su nombre
  const DENTRO = ['id', 'session']
  const traduce = x => typeof x === 'string' ? DICE.get(x) ?? x : Array.isArray(x) ? x.map(traduce) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, DENTRO.includes(k) ? v : traduce(v)])) : x
  // Lo dictado llega palabra a palabra: sale la misma parte de la frase
  const FRASE = 'OK, I like it, but I want it to show up in the top right and not take the focus away from my game.'.split(' ')
  const oido = m => ({ ...m, text: m.text && FRASE.slice(0, Math.ceil(m.text.split(' ').length * FRASE.length / 19)).join(' ') })

  const recibe = receive, manda = api
  receive = m => recibe(m.type === 'heard' ? oido(m) : traduce(m))
  api = async (path, body) => traduce(await manda(path, body))
  systemLanguage = 'en'
  applyLanguage('auto')
  DEMO.open()
}
