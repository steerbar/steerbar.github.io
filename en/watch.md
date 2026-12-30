# Watch

What the agent is doing, how long it has taken and what’s left. At a glance, without switching windows.

## Always in view

What the agent is doing now and how long it has taken, the plan with its steps, the conversation’s title and your 5-hour usage, or the weekly one if that’s the one about to run out. When Claude Code or Codex works with subagents, a box above the plan says how many there are and how long they’ve been going, with a dot for each one: filled if it has finished, empty if it’s still working and red if it has failed. Click it to open **Subagents**.

## Messages in progress and screenshots

They make the card bigger for a while. Keep the mouse over it to read them before it shrinks back. The **Screenshots** button brings the pictures back, even after you close Steerbar and open it again.

## A bigger look at a screenshot

Click it and it opens next to the card, in a window of its own, without taking your focus. Zoom in with the mouse wheel or a double-click, and go to the others with the arrows on the sides. Move the window by its top bar and stretch it by its edges.

## When it finishes

The result opens in a panel, along with the last things the agent did, and stays there until you close it. You can copy it, or open the conversation in its app or its terminal. If it’s long, keep reading with the mouse wheel or click **View full reply**. To reply, use the text box; if the card is collapsed or the result is from another conversation, click the result’s title first. If several finish, the top of the panel says how many more there are: click that to go to the next one. Errors appear the same way, in red. If you have a draft or a pending permission request, the result waits.

## Read aloud

With **Settings › Voice › Read aloud** turned on, you hear what the agent says as it works and, when it finishes, its reply, without any code they have inside. The first time, you need to download the voice: about 160 MB, from Hugging Face. It speaks 13 languages, and if a text is in a different one from the voice you chose, a voice in that language reads it. You only hear the conversation you see on the card and, while it talks, the face moves its mouth. To silence it, use the button that appears on the bar: it says nothing more until the reply. Closing the reply stops it too, and its speaker lets you hear it again. Rest the mouse on either of those two buttons for a moment and the volume appears.

## The icons on the bar

These are the agents: Claude, ChatGPT and the ones your plugins add. Click one to see its conversations; click it again to open the list. Double-clicking tries to bring its app to the front, or the terminal it’s in. Each one has its own color, which you can see before you open it.

## Tabs

These are the open conversations, plus any you open from the list, even if they’ve already closed. The ones you open, and new ones you haven’t started yet, stay until you close them or close Steerbar. Double-click a tab to open its conversation in its app or its terminal; with ChatGPT and Codex, it only brings up the app. Until you choose one, the card goes to whichever is working. If another one needs you, the card switches to it; if you go back to yours, it leaves the other for later. Each tab keeps what you were writing, and the one for regular ChatGPT chats has a lightning bolt. Tabs have the same names as in Claude and, until a conversation has a name, they show your first message. If the name doesn’t fit, the tab keeps the words that say the most: the full one is on the card and appears when you hover. The ones a program starts with `claude -p` don’t have a tab unless you open it: they’re in the list, and they appear if they ask you for something.

## Marks

They tell you what’s happening where you aren’t looking: coral means it’s working, yellow means it’s waiting for you and green means it has finished and you haven’t seen it yet. The face and its colored dot say the same at a glance.

## The face

It shows what the agent is doing. Its eyes read, think or work, and every so often its three strokes turn into a drawing: a magnifying glass when it searches, a line that changes when it edits a file, a prompt when it runs a command, Wi-Fi when it opens a web page, an arrow when it uses the mouse, three dots when it thinks. For a permission it closes a padlock, for a question it raises an eyebrow, and it stays that way until you answer. When it finishes it draws a check mark, and if it completed the whole plan, it smiles. If nothing happens for five minutes, it falls asleep.

## All conversations

Click **＋**, the card’s title, or the arrow that appears when there are more than five. The list has the open ones, lets you start a new one, and keeps the closed ones for 12 hours. Every open conversation has its tab, except those started by a program, which only appear in the list. With **Automatic** on, the card goes on its own to the one that needs you or the one that’s working. Choosing one yourself turns it off, and the card stays there unless another one needs you.

## The context ring

It opens **Performance**: the speed, the context, the limits and **Session stats**, the scoreboard for the whole conversation (time worked, actions, tokens, best streak without a failure, files, permissions and subagents). In Claude Code, it also has the estimated cost, at API prices: on a subscription, it isn’t what you pay. Hover over the ring to see **Subagents** and **Full reply**.
