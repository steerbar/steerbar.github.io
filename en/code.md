# The code

How it’s laid out, how to build it and which parts are made by others.

- `plugin/`: the plugin that goes inside Claude Code (JavaScript).
- `app/nucleo/`: receives the data, opens the plugins and serves it all to the interface (Rust). `cargo run -p steerbar-nucleo` opens it without a window, so you can see it in a browser.
- `app/ventana/`: the Windows window (Rust and Tauri).
- `app/idiomas/`: the translations. To add a language, start from `en.json` and follow the guide in that folder.
- `interfaz/`: the card. How it looks is in `tarjeta.css` and `skins.css`, and how it moves, in `movimiento.js`.
- `plugins/`: the ones that come with Steerbar, the example ones and the pieces for making more.

To build it on Windows, you need Rust and Microsoft’s C++ build tools. Then, inside `app`, run `cargo build --release --locked -p steerbar`. The comments and the folder names are in Spanish.

## The plugins that come with Steerbar

```
node plugins/montar.mjs              builds them and leaves them in plugins/listos
node plugins/montar.mjs --instalar   and also puts them in the Steerbar on this computer
```

**Add plugin** and **Check for updates** in **Settings › Plugins** use Steerbar’s signed catalog. Each entry specifies the plugin version, required API and download hash. For updates, keep the same `id`, increase the three-part version in `steerbar.json` and store user data outside the program folder in `data`. Third-party plugins can still be installed manually.

The tests: `cargo test` in this folder.

## Parts made by others

Dictation uses [TinyASR](https://github.com/dkaraush/tinyasr), by Telegram (GPL 3.0 license), with Silero VAD (MIT). The large model is Parakeet TDT 0.6B v3, by NVIDIA (CC BY 4.0), and runs on the sherpa-onnx engine (Apache 2.0) with ONNX Runtime (MIT).

The voice that reads to you is [Pokka Mini](https://github.com/bgub/pokka), by Ben Gubler (Apache 2.0), and includes Mimi, by Kyutai (CC BY 4.0). Its voices come from recordings by CSTR VCTK, Google FLEURS-R, SIWIS, Thorsten-Voice, IISc SYSPIN and Czech Speech Combined (CC BY 4.0), OpenTTS Ukrainian (Apache 2.0) and Kyutai, Voice-Zero and Mana-TTS (CC0). It tells which language a text is in from sentences by [Tatoeba](https://tatoeba.org) contributors (CC BY 2.0). The short titles come from [Aparté Titler](https://huggingface.co/apartejs/aparte-titler), by Paul Richez (MIT).

The full list, with every license, is in [the app’s notices](https://github.com/steerbar/steerbar/blob/main/app/THIRD-PARTY-NOTICES.txt) and [the plugins’ notices](https://github.com/steerbar/steerbar/blob/main/plugins/THIRD-PARTY-NOTICES.txt).

Claude belongs to Anthropic, and ChatGPT and Codex belong to OpenAI. Steerbar doesn’t belong to either company and isn’t affiliated with them.

## License

Steerbar is free software, under the [GPL 3.0](https://github.com/steerbar/steerbar/blob/main/LICENSE) license: you can use it, see how it’s made, change it and share it. If you distribute a version of your own, it has to carry the same license and its source code. It’s provided as is, with no warranty.

What’s in the `plugins/` folder is under the [MIT](https://github.com/steerbar/steerbar/blob/main/plugins/LICENSE) license: what you make with those pieces is yours and can carry any license you like.

The Steerbar name, the face and the logo aren’t covered by either one: a version of your own has to be called something else.
