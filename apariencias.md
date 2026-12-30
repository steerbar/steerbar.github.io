# Hacer una apariencia

Colores, letra, tamaños y fondos. Es una lista de valores, no código.

Una apariencia cambia los colores, la letra, los tamaños y los fondos de la tarjeta. No es código: es una lista de valores, y Steerbar comprueba cada uno. Por eso funciona con las versiones que vengan y no puede tapar un botón.

## La primera, en un minuto

Una carpeta con dos archivos:

`steerbar.json`

```json
{ "api": 1, "id": "papel-claro", "name": "Papel claro", "version": "1.0.0", "author": "Tu nombre", "skins": ["papel.json"] }
```

`papel.json`

```json
{
  "id": "papel",
  "name": "Papel claro",
  "description": "Fondo crema, tinta oscura y barro en los detalles.",
  "values": {
    "surface": "#fbf7ef", "raised": "#efe8da", "button": "#e4dbc9", "inactive": "#efe8da", "select": "#e4d3bd",
    "primary": "#2b2620", "secondary": "#4d463c", "quiet": "#6f6658",
    "brand": "#a4502a", "brand-text": "#ffffff", "allow": "#2b2620", "allow-text": "#fbf7ef",
    "corner": 18
  }
}
```

Copia la carpeta en la de los plugins (**Ajustes › Plugins › Añadir plugin › Abrir la carpeta de los plugins**) y elígela en **Ajustes › Aspecto**. No hay que encender nada, porque no abre ningún programa. Para ver un cambio, guarda el archivo y vuelve a elegirla.

Un plugin puede traer varias apariencias: una por archivo. Su `name` y su `description` también se pueden traducir con `translations`, igual que [en `steerbar.json`](https://steer.bar/hacer-un-plugin.md).

Steerbar trae dos sin instalar nada: la oscura, que es la de siempre, y una clara. La clara está hecha con estos mismos valores, en `app/nucleo/src/addons/clara.json`, y sirve de punto de partida.

## Cada agente, con la suya

En `values` va lo que vale para todos. En `apps`, lo que cambia en cada uno. Si solo hay `apps`, los demás se quedan como siempre.

```json
{
  "id": "mio", "name": "El mío",
  "values": { "corner": 10 },
  "apps": {
    "claude": { "surface": "#1c1b19", "display": "Georgia,serif" },
    "chatgpt": { "surface": "#18191b" },
    "hermes": { "brand": "#adaaff" }
  }
}
```

## Los valores

Di solo los que quieras cambiar. En las tablas, `@primary` quiere decir «el mismo que `primary`»: si cambias ese y no dices nada de `title`, cambian los dos.

Los colores se escriben como `#rgb`, `#rrggbb`, `#rrggbbaa` o `rgb(13 13 15 / .9)`.

### Fondos

| Valor | Qué pinta | Si no lo dices |
| --- | --- | --- |
| `surface` | El papel de la tarjeta. Puede transparentar | `#090909` |
| `panel` | La isla de al lado | `@surface` |
| `raised` | Lo que sobresale: comandos, opciones y botones al pasar por encima | `#1c1c1c` |
| `button` | Los botones | `#2b2b2b` |
| `edge` | Los bordes. Sin color, no hay | `#0000` |
| `rule` | Las rayas que separan | `#2a2a2a` |
| `inactive` | Las pestañas sin elegir | `#1b1b1b` |
| `select` | Lo elegido | `#383838` |
| `message` | Tus mensajes | `@raised` |
| `bar` | La barra de abajo | `@panel` |
| `field` | El cuadro de escribir | `@raised` |

### Letra

| Valor | Qué pinta | Si no lo dices |
| --- | --- | --- |
| `primary` | La letra | `#ececec` |
| `title` | Los títulos y los comandos | `@primary` |
| `secondary` | Lo que acompaña | `#b4b4b4` |
| `quiet` | Lo que se dice bajito | `#8f8f8f` |
| `reading` | La respuesta completa | `@primary` |
| `brand` | El color de los detalles | El de cada agente |
| `brand-text` | La letra que va encima | `#1d0d05` |

### Piezas

| Valor | Qué pinta | Si no lo dices |
| --- | --- | --- |
| `allow` | El botón de permitir | `#ececec` |
| `allow-text` | Su letra | `#111111` |
| `tab` | La pestaña elegida | `@surface` |
| `tab-text` | Su letra | `@brand` |
| `tab-line` | Su raya de arriba | `@edge` |
| `tab-side` | Sus lados | `@edge` |
| `count` | El contador del plan | `#0000` |
| `count-text` | Su número | `@quiet` |
| `now` | El paso que está en marcha | `#0000` |
| `now-text` | Su letra | `@title` |
| `send` | El botón de enviar | `@select` |
| `send-text` | Su dibujo | `@primary` |
| `main` | El botón principal de la isla | `@raised` |
| `main-text` | Su letra | `@primary` |
| `main-edge` | Su borde | `@edge` |

### Tamaños

En píxeles. Lo que se salga de los topes no se acepta: así todo sigue cabiendo.

| Valor | Qué redondea o mide | Si no lo dices | Entre |
| --- | --- | --- | --- |
| `corner` | La tarjeta y la isla | 24 | 0 y 28 |
| `tab-corner` | Las pestañas | 14 | 0 y 18 |
| `rail-corner` | La barra de los agentes | 22 | 0 y 23 |
| `control` | Los botones | 17 | 0 y 22 |
| `action` | Los botones de la isla y el contador | 9 | 0 y 23 |
| `send-corner` | El botón de enviar | 12 | 0 y 17 |
| `send-size` | Lo que mide el botón de enviar | 34 | 26 y 36 |
| `now-corner` | El paso en marcha | 7 | 0 y 14 |
| `code-corner` | Los comandos y el código | 12 | 0 y 14 |
| `curve-corner` | La gráfica | 12 | 0 y 18 |
| `bar-corner` | Las barras de uso | 3 | 0 y 4 |
| `dot-corner` | Los puntos de la leyenda | 3 | 0 y 5 |
| `tab-line-size` | El grueso de la raya de la pestaña | 1 | 0 y 3 |

### Tipo de letra

Las familias se escriben como en CSS y tienen que estar en el ordenador: pon siempre otra detrás, por si acaso.

| Valor | Dónde | Si no lo dices | Entre |
| --- | --- | --- | --- |
| `display` | Títulos, frases y números grandes | `'Segoe UI',system-ui,sans-serif` | |
| `reading-font` | La respuesta completa | `'Segoe UI',system-ui,sans-serif` | |
| `title-size` | El título de la tarjeta | 14 | 13 y 20 |
| `head-size` | El título de la isla | 15 | 14 y 21 |
| `phrase-size` | Lo que está haciendo | 19 | 15 y 21 |
| `task-size` | Los pasos del plan | 15 | 13 y 17 |
| `reading-size` | La respuesta completa | 15 | 13 y 18 |
| `title-weight` | El grosor de los títulos | 600 | 300 y 800 |
| `title-spacing` | El espacio entre letras de los títulos | 0 | -1 y 1.5 |

### Dibujo

Un degradado de CSS o una imagen de tu carpeta: `"top": "image:fondo.webp"`. Las imágenes pueden ser svg, png, jpg o webp, de hasta 2 MB.

| Valor | Dónde | Si no lo dices |
| --- | --- | --- |
| `top` | Arriba, detrás del título, en la tarjeta y en la isla | `none` |
| `top-mask` | Qué parte se ve: lo transparente se borra | `none` |
| `foot` | Abajo | `none` |
| `foot-mask` | Qué parte se ve | `none` |
| `curve` | El fondo de la gráfica | `none` |
| `filament` | La raya de color al pie de la barra y bajo el título de la isla | `none` |
| `used` | La barra de lo gastado | `none` |

## Con un fondo detrás

Si el plugin también [pinta detrás de la tarjeta](https://steer.bar/hacer-un-plugin.md#un-fondo), cada apariencia puede decir cuánto de su color se queda mientras se ve el fondo, con `veil`. Va suelto, al lado de `name`:

```json
{ "id": "noche", "name": "Aurora", "veil": 0.4, "values": { "surface": "#0a1020" } }
```

Con 0, el fondo se ve limpio; con 1, no se ve. Si no lo dices, 0,2. Las pestañas y la isla, donde sale la respuesta, llevan la mitad más. Un permiso o una pregunta salen siempre con su color entero, y la tarjeta también si el agente ha terminado y aún no la has mirado.

Los colores hacen falta igual: con el plugin apagado, la tarjeta sale tal cual. Steerbar solo mide esos. Que se lea también con el fondo depende de lo que pintes: nada claro detrás de una letra clara, ni oscuro detrás de una oscura.

## Que se lea siempre

Si dos colores no se distinguen lo bastante, Steerbar no pone la apariencia y dice cuáles son: «no se leería «quiet» sobre «surface»: se distinguen 2.1 y hacen falta 3.0». Se mide de 1 a 21, como en la norma de accesibilidad.

- **4,5** para lo que hay que leer antes de decidir: el texto, los comandos, lo que se quita y se pone en un archivo, las respuestas y los botones de permitir.
- **3** para lo demás: lo que acompaña, las pestañas, los contadores y los iconos.

Con un fondo que transparenta cuenta el peor caso: que detrás haya algo blanco o algo negro.

Hay colores que no cambian con ninguna apariencia, para que signifiquen siempre lo mismo: el rojo de los errores, el amarillo de un uso alto y el verde de lo que ha salido bien. Sobre una tarjeta clara se oscurecen solos.

## Trucos

- Empieza por `surface`, `raised`, `primary`, `secondary` y `quiet`. Con eso ya tienes nueve décimas partes.
- `brand` sin decir deja a cada agente con su color. Es lo más cómodo si no quieres hacer una para cada uno.
- Mírala con un permiso esperando, con el plan a medias y con la isla abierta: son las pantallas que más se usan.
- [`ejemplos/papel-claro`](https://github.com/steerbar/steerbar/tree/main/plugins/ejemplos/papel-claro) es una clara sencilla, para partir de ella.
