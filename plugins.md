# Plugins y apariencias

Dentro va lo justo. Lo demás se añade, y puede hacerlo cualquiera.

En **Ajustes › Plugins** se ven los que tienes. Para poner uno de los de Steerbar, pulsa **Añadir plugin** y luego **Añadir** junto a su nombre. Si es de otra gente, pulsa ahí mismo **Abrir la carpeta de los plugins**, copia dentro la suya y saldrá en la lista. Para quitar uno, pulsa su nombre y **Quitar este plugin**: su carpeta y lo que guarda van a la papelera.

- **Uno nuevo sale apagado.** Antes de encenderlo se ve qué programa abre y qué podrás hacer con él. Un plugin puede hacer en tu ordenador lo mismo que tú: enciéndelo solo si te fías de quien lo hace.
- **Si su carpeta cambia**, Steerbar te pide que lo des por bueno otra vez. Mira lo que hay dentro de cada archivo, no solo su fecha, y lo comprueba cada vez que lo abre.
- **Un plugin no aprueba permisos ni manda mensajes** a Claude ni a ChatGPT. Si trae un agente, tú le escribes y le contestas a él desde la tarjeta, si él lo admite. Si escucha a los demás, se dice claramente antes de encenderlo.
- **Las apariencias** se eligen en **Ajustes › Aspecto**. Solo cambian colores, letra, tamaños y fondos: no ejecutan nada.

En **Ajustes › Plugins**, pulsa **Buscar actualizaciones**. Si aparece una versión nueva, abre la ficha y pulsa **Actualizar**. Se conserva lo que guarda el plugin. Si ejecuta un programa, revísalo y vuelve a encenderlo. Steerbar solo ofrece este cambio para versiones oficiales sin modificaciones.

**Añadir plugin** consulta el catálogo firmado en GitHub. Steerbar comprueba cada descarga y guarda el último catálogo válido. Los plugins compatibles pueden publicarse entre versiones de la app. El [ZIP de la última versión de Steerbar](https://github.com/steerbar/steerbar/releases/latest/download/Steerbar-plugins.zip) sigue disponible para instalación manual y puede contener versiones anteriores.

| Plugin | Qué hace |
| --- | --- |
| **Hermes** | Sigue todos los perfiles. En chats locales puedes escribir, abrir conversaciones, responder preguntas y decidir permisos |
| **Notas** | Apuntes con listas, casillas, enlaces y capturas. Cada nota es un archivo tuyo |
| **HyperGlass Live** | Convierte la tarjeta en cristal: refracta en directo lo que tengas detrás. Es el cristal de [RustyFiles](https://github.com/gelenmedya/rustyfiles) |

Para poner el cristal, enciende **HyperGlass Live** y elige **Humo** o **Hielo** en **Ajustes › Aspecto**. Humo es oscuro, y se oscurece más si detrás hay algo claro; Hielo es claro. Los permisos y las preguntas salen siempre sobre su color, para que se lean bien. El plugin mira tu pantalla para refractarla, pero no guarda ni envía nada, y deja de mirar al esconder la tarjeta, al cambiar de apariencia o al apagarlo. En tus capturas sale cuando sale la tarjeta. Para eso hace falta Windows 11 24H2 o uno más nuevo: en los anteriores, con **General › Salir en mis capturas de pantalla** encendido no hay cristal, porque se reflejaría a sí mismo.

Con **Hermes** abierto, elige una pestaña y pulsa **Enter** para enviar. Si está trabajando, tu mensaje le sirve para cambiar de rumbo. Para dejarle otro turno escribe `/queue` seguido del mensaje. **＋ › Conversación nueva de Hermes** empieza en el perfil principal, en tu carpeta de usuario. Puedes responder con los botones, escribir o dictar. Si Hermes no confirma el envío, comprueba el chat antes de repetirlo.

¿Quieres hacer uno? La [guía](https://steer.bar/hacer-un-plugin.md) empieza con un agente entero en 40 líneas, y la de [apariencias](https://steer.bar/apariencias.md), con dos archivos.

## Notas

Enciende el plugin **Notas** y sale su icono en la barra. Púlsalo para ver tus notas, abrir una o empezar otra. Se escriben en una ventana al lado de la tarjeta, la misma donde se ven las capturas en grande, y se guardan solas.

- **Escribir:** la primera línea es el título. Abajo están los botones de los títulos, las listas, las casillas, la negrita y lo demás. Si prefieres no soltar el teclado, empieza la línea con `#`, `-`, `1.` o `[]` y un espacio.
- **Enlaces:** pega una dirección y ya funciona. Si la pegas encima de unas palabras seleccionadas, el enlace son ellas. Al pulsar un enlace puedes abrirlo o cambiarlo, y con Ctrl se abre directamente.
- **Imágenes y capturas:** pégalas, suéltalas encima o recorta la pantalla desde la propia nota. Y con una captura de un agente en grande, la hoja de arriba la lleva a la nota que elijas.
- **Cada nota es un archivo de texto** (`.md`) que se llama como su título, en la carpeta **Notas de Steerbar** de tus Documentos. Sus imágenes van al lado, en `imagenes`. Puedes abrirlas con otros programas, y lo que cambies en ellos sale aquí. Si una cambia en los dos sitios a la vez, se guardan las dos versiones.
- **En otra carpeta:** escribe su ruta en un archivo `carpeta.txt`, dentro de `.steerbar\plugins-datos\notas`.
- **Al borrar una**, va a la Papelera, y sus imágenes se quedan en la carpeta. Si quitas el plugin, tus notas siguen donde estaban.
