# Hacer un plugin

Una carpeta con una ficha. El primero funciona en dos minutos.

Steerbar trae lo justo: Claude, ChatGPT y la tarjeta desde la que se les dirige. Todo lo demás llega con plugins, y puede hacerlos cualquiera.

Un plugin es **una carpeta con un archivo `steerbar.json`**. Puede traer una de estas cosas, o varias:

| Trae | Para qué | ¿Abre un programa? |
| --- | --- | --- |
| **Un agente** | Otro icono en la barra, con sus conversaciones, su plan, sus permisos y sus mensajes | Sí |
| **Algo que escucha** | Enterarse de lo que hacen los demás agentes: apuntarlo, avisar en otro sitio, encender una luz | Sí |
| **Apariencias** | Los colores, la letra, los tamaños y los fondos de la tarjeta | No |
| **Un fondo** | Pintar detrás de la tarjeta: cristal, una escena, lo que quieras. En Windows | Sí |
| **Páginas** | Textos que se leen y se escriben al lado de la tarjeta: notas, recetas, un guion | Sí |

El programa puede estar hecho en lo que quieras. Para JavaScript, Python y Rust hay una pieza que se encarga de hablar con Steerbar.

## El primero, en dos minutos

1. Copia `ejemplos/eco` donde quieras y mete dentro `kit/steerbar.mjs`. También lo hace solo `node plugins/montar.mjs --ejemplos`, que los deja en `plugins/listos`.
2. En Steerbar, entra en **Ajustes › Plugins › Añadir plugin › Abrir la carpeta de los plugins** y copia ahí tu carpeta `eco`.
3. Vuelve a **Plugins**, pulsa **Eco** y luego **Encender**.
4. Eco ya está en la barra. Escríbele algo: te enseña un plan, te pide permiso y te contesta.

Ahora abre `eco.mjs` y cambia lo que hace. Cada vez que cambies algo, Steerbar te pedirá en **Plugins › Eco** que des por bueno el cambio: así nadie puede cambiarte un plugin sin que te enteres.

## `steerbar.json`

```json
{
  "api": 1,
  "id": "eco",
  "name": "Eco",
  "version": "1.0.0",
  "author": "Tu nombre",
  "description": "Qué hace, en una o dos frases.",
  "translations": { "en": { "description": "What it does, in one or two sentences." } },
  "homepage": "https://ejemplo.com",
  "run": ["node", "eco.mjs"],
  "agent": { "icon": "icono.svg", "color": "#7fe0c3", "can": ["write", "new", "ask"] },
  "listens": false,
  "skins": []
}
```

| Campo | Qué es |
| --- | --- |
| `api` | Siempre `1`. Obligatorio |
| `id` | Su nombre por dentro: de 2 a 32 letras minúsculas, números o guiones, y empieza por una letra. No valen `claude`, `chatgpt`, `codex`, `nueva`, `ventana` ni `steerbar`. Obligatorio |
| `name` | Cómo se llama. Obligatorio |
| `version`, `author`, `description`, `homepage` | Lo que se enseña antes de encenderlo. La página tiene que empezar por `https://` |
| `translations` | El `name` y la `description` en otros idiomas, por su código: `{ "en": { "name": "…", "description": "…" } }`. **Ajustes** usa los del idioma de Steerbar y, si falta alguno, los de arriba. En la barra, un agente se llama siempre como dice `name`. Hasta la 1.0.1, Steerbar usa siempre los de arriba |
| `run` | El programa y lo que se le pasa. Se busca primero en la carpeta del plugin y luego en el ordenador: `["node", "eco.mjs"]`, `["py", "-3", "diario.py"]` o `["mi-programa"]` |
| `agent.icon` | Una imagen svg, png, jpg o webp de hasta 128 KB. Un svg dibujado con `currentColor` sale del color del agente |
| `agent.color` | El color del agente. Tiene que verse sobre una tarjeta oscura |
| `agent.can` | Lo que se podrá hacer con él desde la tarjeta: `write`, escribirle; `new`, empezar conversaciones; `ask`, que pida permisos y pregunte. Sin nada, solo se mira |
| `listens` | `true` si quiere enterarse de lo que hacen los demás agentes |
| `skins` | Los archivos de sus apariencias |
| `backdrop` | `true` si pinta detrás de la tarjeta mientras lleva puesta una de sus apariencias. Hasta la 1.1.0, Steerbar solo pone la apariencia |
| `pages` | El botón de sus páginas en la barra: `{ "icon": "icono.svg", "color": "#ffd166" }`, como los de un agente. Hasta la 1.2.0, Steerbar no sabe qué es |

Si algo está mal, Steerbar no lo abre y dice qué es en **Ajustes › Plugins**.

## Qué hay en la carpeta plugins

| Carpeta | Qué es |
| --- | --- |
| `hermes` | Agente en Rust con un cliente en Python para el servicio local de Hermes |
| `notas` | Notas que son archivos de texto en la carpeta de Documentos. También en Rust |
| `hyperglass-live` | Un fondo en Rust: cristal que refracta lo que haya en la pantalla, con el motor de [RustyFiles](https://github.com/gelenmedya/rustyfiles) |
| `ejemplos/eco` | Un agente entero en 40 líneas de JavaScript. **Es la mejor plantilla para empezar** |
| `ejemplos/diario` | Uno que escucha, en Python: apunta en un archivo por día lo que terminan tus agentes |
| `ejemplos/papel-claro` | Una apariencia clara |
| `ejemplos/aurora` | Un fondo que se mueve, en Python y sin instalar nada. **La plantilla para hacer el tuyo** |
| `kit` | Las piezas para hablar con Steerbar: `steerbar.mjs`, `steerbar.py` y `rust` |

Para hacer una apariencia, ve directamente a [APARIENCIAS.md](https://steer.bar/apariencias.md).
