# Plugins and themes

It comes with just the essentials. The rest you add, and anyone can make it.

**Settings › Plugins** shows the ones you have. To add one of Steerbar’s, click **Add plugin** and then **Add** next to its name. For one made by someone else, click **Open plugins folder** in that same place, copy its folder there and it’ll appear in the list. To remove one, click its name and then **Remove this plugin**: its folder and what it saved go to the Recycle Bin.

- **A new one starts turned off.** Before you turn it on, you see which program it runs and what you’ll be able to do with it. A plugin can do anything on your computer that you can: only turn it on if you trust whoever made it.
- **If its folder changes**, Steerbar asks you to approve it again. It looks at what’s inside each file, not just its date, and checks every time it opens the plugin.
- **A plugin can’t approve permission requests or send messages** to Claude or ChatGPT. If it brings an agent, you can write to that agent and answer it from the card, if it allows that. If it listens to the others, that’s made clear before you turn it on.
- **Themes** are chosen under **Settings › Look**. They only change colors, fonts, sizes and backgrounds: they don’t run anything.

In **Settings › Plugins**, click **Check for updates**. If a new version appears, open the plugin and click **Update**. The plugin keeps its saved data. If it runs a program, review it and turn it back on. Steerbar only offers this option for unmodified official versions.

**Add plugin** checks the signed catalog on GitHub. Steerbar verifies each download and saves the last valid catalog. Compatible plugins can ship between app releases. The [ZIP from the latest Steerbar release](https://github.com/steerbar/steerbar/releases/latest/download/Steerbar-plugins.zip) is still available for manual installation and may contain older versions.

| Plugin | What it does |
| --- | --- |
| **Hermes** | Follows all profiles. In local chats you can send messages, start conversations, answer questions and review permissions |
| **Notes** | Notes with lists, checklists, links and screenshots. Each one is a file of yours |
| **HyperGlass Live** | Turns the card into glass: it refracts whatever is behind it in real time. It’s the glass from [RustyFiles](https://github.com/gelenmedya/rustyfiles) |

To get the glass, turn on **HyperGlass Live** and choose **Smoke** or **Ice** under **Settings › Look**. Smoke is dark, and gets darker if there’s something light behind it; Ice is light. Permission requests and questions always show on their own color, so they’re easy to read. The plugin looks at your screen to refract it, but it doesn’t save or send anything, and it stops looking when you hide the card, change themes or turn it off. It shows up in your screenshots whenever the card does. That takes Windows 11 24H2 or later: on anything older, there’s no glass while **General › Include Steerbar in my screenshots** is on, because it would reflect itself.

With **Hermes** running, choose a tab and press **Enter** to send. If Hermes is working, your message guides the current turn. To queue a separate turn, type `/queue` followed by your message. **＋ › New Hermes conversation** starts in your main profile, in your home folder. Use the buttons, type or dictate a reply. If Hermes doesn't confirm delivery, check the chat before sending again.

Want to make one? The [guide](https://steer.bar/en/make-a-plugin.md) starts with a complete agent in 40 lines, and the one for [themes](https://steer.bar/en/make-a-theme.md), with two files.

## Notes

Turn on the **Notes** plugin and its icon appears on the bar. Click it to see your notes, open one or start another. You write them in a window next to the card, the same one that gives you a bigger look at screenshots, and they save themselves.

- **Writing.** The first line is the title. At the bottom are the buttons for headings, lists, checklists, bold and the rest. If you’d rather keep your hands on the keyboard, start the line with `#`, `-`, `1.` or `[]` and a space.
- **Links.** Paste an address and it just works. Paste it over some selected words and they become the link. Click a link to open or change it, or hold Ctrl to open it right away.
- **Images and screenshots.** Paste them, drop them in, or capture part of the screen from the note itself. And when you’re taking a bigger look at an agent’s screenshot, the page icon at the top sends it to the note you choose.
- **Each note is a text file** (`.md`) named after its title, in the **Steerbar notes** folder inside your Documents. Its images go next to it, in `images`. You can open them with other programs, and what you change there shows up here. If a note changes in both places at once, both versions are kept.
- **In another folder.** Write its path in a file called `carpeta.txt`, inside `.steerbar\plugins-datos\notas`.
- **When you delete one**, it goes to the Recycle Bin, and its images stay in the folder. If you remove the plugin, your notes stay where they were.
