# scroll-back

A Claude mod for people who lose their place. When you send Claude a new message, the chat jumps down to the reply being written. scroll-back keeps what you were reading open in a side panel, **Where I was reading**, so you can carry on reading while the new answer comes in.

## How it works

- Send a message, and the reply you were reading opens in the side panel.
- To pick an exact spot, right-click a message and choose **📌 Remember this spot** before you ask. The panel starts from that message.
- Press **Done** in the panel to clear it. If you close the panel another way, a **📖 Back to where I was** button above the message box opens it again.
- In a terminal that lets mods scroll the chat, the mod uses the message at the top of your screen.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install scroll-back --marketplace codingdemon9/scroll-back
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install scroll-back --marketplace codingdemon9/scroll-back
```

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `codingdemon9/scroll-back`, then **Add plugin**.
