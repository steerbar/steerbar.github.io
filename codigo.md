# El código

Cómo está repartido, cómo se compila y qué piezas son de otros.

- `plugin/`: el plugin que va dentro de Claude Code (JavaScript).
- `app/nucleo/`: recibe los datos, abre los plugins y lo sirve todo a la interfaz (Rust). `cargo run -p steerbar-nucleo` lo abre sin ventana, para verlo en un navegador.
- `app/ventana/`: la ventana de Windows (Rust y Tauri).
- `app/idiomas/`: las traducciones. Para añadir un idioma, parte de `en.json` y sigue la guía de esa carpeta.
- `interfaz/`: la tarjeta. Cómo se ve está en `tarjeta.css` y en `skins.css`, y cómo se mueve, en `movimiento.js`.
- `plugins/`: los que vienen con Steerbar, los de ejemplo y las piezas para hacer otros.

Para compilar en Windows hacen falta Rust y las herramientas de C++ de Microsoft: dentro de `app`, `cargo build --release --locked -p steerbar`.

## Los plugins que vienen con Steerbar

```
node plugins/montar.mjs              los compila y los deja en plugins/listos
node plugins/montar.mjs --instalar   y además los pone en el Steerbar de este ordenador
```

**Añadir plugin** y **Buscar actualizaciones** en **Ajustes › Plugins** consultan el catálogo firmado de Steerbar. Cada entrada indica la versión del plugin, la API que necesita y la huella de su descarga. Para actualizar, conserva el `id`, aumenta la versión de tres números en `steerbar.json` y guarda los datos del usuario fuera de la carpeta del programa, en `data`. Los plugins de terceros se pueden seguir instalando a mano.

Las pruebas: `cargo test` en esta carpeta.

## Piezas de otros

El dictado usa [TinyASR](https://github.com/dkaraush/tinyasr), de Telegram (licencia GPL 3.0), con Silero VAD (MIT). El modelo grande es Parakeet TDT 0.6B v3, de NVIDIA (CC BY 4.0), y va con el motor sherpa-onnx (Apache 2.0) y ONNX Runtime (MIT).

La voz que te lee es [Pokka Mini](https://github.com/bgub/pokka), de Ben Gubler (Apache 2.0), y lleva dentro Mimi, de Kyutai (CC BY 4.0). Sus voces salen de grabaciones de CSTR VCTK, Google FLEURS-R, SIWIS, Thorsten-Voice, IISc SYSPIN y Czech Speech Combined (CC BY 4.0), de OpenTTS Ukrainian (Apache 2.0) y de Kyutai, Voice-Zero y Mana-TTS (CC0). Reconoce el idioma de cada texto con lo aprendido de las frases de [Tatoeba](https://tatoeba.org) (CC BY 2.0). Los títulos cortos los hace [Aparté Titler](https://huggingface.co/apartejs/aparte-titler), de Paul Richez (MIT).

La lista entera, con sus licencias, está en [los avisos de la app](https://github.com/steerbar/steerbar/blob/main/app/THIRD-PARTY-NOTICES.txt) y en [los de los plugins](https://github.com/steerbar/steerbar/blob/main/plugins/THIRD-PARTY-NOTICES.txt).

Claude es de Anthropic, y ChatGPT y Codex, de OpenAI. Steerbar no es de ninguna de las dos ni tiene relación con ellas.

## Licencia

Steerbar es software libre, con la licencia [GPL 3.0](https://github.com/steerbar/steerbar/blob/main/LICENSE): puedes usarla, mirar cómo está hecha, cambiarla y compartirla. Si repartes una versión tuya, tiene que llevar la misma licencia y su código. Se ofrece tal cual, sin garantía.

Lo de la carpeta `plugins/` lleva la [MIT](https://github.com/steerbar/steerbar/blob/main/plugins/LICENSE): lo que hagas con esas piezas es tuyo y puede llevar la licencia que quieras.

El nombre Steerbar, la cara y el logo no van en ninguna de las dos: una versión tuya tiene que llamarse de otra manera.
