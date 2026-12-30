# Known limits

What it doesn’t do yet, and what to be careful with.

- The card and the menu next to the clock are in Spanish and English. Changing Steerbar’s language leaves messages, commands and names just as they arrive; a plugin is described in your language only if its author has translated it. The Claude and ChatGPT windows have been tested in Spanish and English.
- In Claude, it doesn’t see Cowork. For projects and the cloud, only what’s open in its window.
- In regular ChatGPT chats it doesn’t see images, and the tokens are an estimate.
- Version 1.1 of the Hermes plugin needs the profile's local service and the Python runtime installed by Hermes. You can still read chats when the service is offline. Handle permanent permissions, batch operations and prompts that don't fit on the card in Hermes.
- The plan appears when the agent makes one. If there isn’t one, you see the latest actions instead.
- The voice that reads to you doesn’t speak Chinese or Japanese, and may say a name, an acronym or a stray word in another language in an odd way.
- Some games with anti-cheat (Vanguard, EasyAntiCheat…) may be suspicious of any window placed on top. With those, close Steerbar before you play.
- With a game running as administrator, Windows may not notice that you’ve released the dictation key. Tap it instead: once to start, once to finish and once to send.
- With a game in exclusive fullscreen, nothing shows on top. Use borderless window mode.
- If a company manages your Claude account, permission requests may only be answerable in Claude. Steerbar tells you so.
- If Claude Code goes online through a proxy (`HTTP_PROXY`), also set `NO_PROXY=127.0.0.1`. Otherwise, what it sends arrives through another program and Steerbar won’t accept it.
- With several terminal windows open, it may not know which one a session is in if that session doesn’t have a name yet.
