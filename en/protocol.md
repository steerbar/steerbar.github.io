# Without the kit

What Steerbar and your program say to each other, so you can use any language.

Steerbar opens the program in the plugin’s folder, with no window and with lower priority than whatever you have on screen. They talk through standard input and output, with **one line of JSON for each thing**. Each line ends in `\n` and nothing else: inside a text there can be other line breaks, such as U+2028. That way you can make a plugin in any language.

What your program says:

| Line | What it means |
| --- | --- |
| `{"type":"session","id":"1","set":{…},"said":"…"}` | How a conversation is going. In `set`, only what has changed |
| `{"type":"bye","id":"1"}` | It has closed |
| `{"type":"ask","session":"1","id":"p1","request":{…}}` | It asks for permission or asks a question. Don’t reuse an `id` you’ve already used, not even if your program is opened again |
| `{"type":"closed","id":"p1","by":"app"}` | That’s already settled. `by` is `steerbar` if you’ve acted on the answer from the card |
| `{"type":"result","session":"1","id":"m1","status":"delivered"}` | What happened to a message: `queued`, `delivered` or `refused`, with a `reason` |
| `{"type":"image","session":"1","id":"i1","mime":"image/png","tool":"…","data":"…"}` | A screenshot, in base64 |
| `{"type":"usage","limits":[…]}` | How much of the account has been used |
| `{"type":"backdrop","ready":true,"captured":true}` | Whether what you paint behind the card can be seen yet, and whether it shows up in screenshots. One for each `backdrop` you get. If you can’t paint while the card shows up in screenshots, say no to both: the card explains it |
| `{"type":"pages","new":"…","folder":"…","pages":[{"id":"…","title":"…","note":"…","at":0,"version":"…"}]}` | The pages it has, all of them every time something changes |
| `{"type":"page","ask":1,"page":{…}}` | What it was asked about one of them, with the same `ask`. Always answer, even if there’s nothing to say: `{"type":"page","ask":1}`. If it couldn’t be done, `error` |

What Steerbar says to it:

| Line | What it means |
| --- | --- |
| `{"type":"hello","api":1,"version":"…","language":"en","data":"…"}` | The first line. `language` is the language the card is in, and `data` is the folder where it can keep its own things |
| `{"type":"language","language":"es"}` | Someone has changed the card’s language. The program stays open, and it isn’t greeted again |
| `{"type":"message","session":"1","id":"m1","text":"…"}` | Someone has written to it. It answers with `result` |
| `{"type":"new","id":"m2","text":"…"}` | Someone wants to start a conversation. It answers with `result` and the `session` you’ve given it |
| `{"type":"answer","session":"1","request":"p1","answer":{…}}` | The answer to what it asked for. It confirms with `closed` |
| `now`, `session`, `text`, `gone`, `request`, `closed` | What the others are doing, if it listens. `now` brings the current state; the others, each change |
| `{"type":"backdrop","hwnd":1,"pid":1,"skin":"…","captured":true,"pieces":[…]}` | Where the card is, if it paints behind it. With `hwnd` at zero and no `pieces`, it has to remove everything |
| `{"type":"page","ask":1,"do":"save","page":"…","text":"…","version":"…"}` | What to do with a page, if it has any. It answers with `page` |

New kinds of lines may arrive over time. **Skip the ones you don’t know.**
