<p align="center">
  <img src="web/src/app/icon.svg" width="72" height="72" alt="usap logo" />
</p>

<h1 align="center">usap</h1>

<p align="center"><strong>Talk to someone new.</strong><br />
One click, a random stranger, and a conversation. No sign-up, no profiles, no pressure.</p>

<p align="center">
  <img src="docs/screenshots/chat.png" alt="A conversation on usap" width="860" />
</p>

## What is usap?

usap is a place to have a quick, anonymous text conversation with a random person.
You press one button, usap finds someone who is also looking to talk, and you chat. When you're done, you
leave or skip to someone new.

You never create an account. Instead, everyone gets a playful nickname like **Curious Panda** or **Witty Fox**
for each conversation, so nobody knows who you are.

## How it works

1. **Press "Start chatting".** If you like, add a few interests first (music, games, anime...).
2. **Agree to the rules.** The first time only: you're 18 or older, and you'll be kind.
3. **usap finds you someone.** First it looks for someone who shares one of your interests ("gaming" and "video
   games" count as the same, and so do small typos like "minecarft"). After a couple of seconds, someone into something related is fine too (Valorant and
   Minecraft are both gaming). After five seconds, or sooner if nobody similar is around at all, you meet anyone.
   Rare interests count for more, people who speak your language come first, and you won't keep meeting the
   same person.
4. **Talk.** Say hi, react to messages, reply to something specific, or send an emoji.
5. **Move on whenever you like.** Skip to a new person, or go back home. The chat ends for both of you.

<p align="center">
  <img src="docs/screenshots/landing.png" alt="The usap home page" width="420" />
  &nbsp;
  <img src="docs/screenshots/searching.png" alt="usap looking for someone to talk to" width="420" />
</p>

<p align="center">
  <img src="docs/screenshots/rules.png" alt="The community rules shown before your first chat" width="420" />
  &nbsp;
  <img src="docs/screenshots/preferences.png" alt="Choosing interests, language and area" width="420" />
</p>

## What you can do in a chat

| | |
| --- | --- |
| **Emoji** | Pick from every emoji, with search. |
| **Reactions** | Like, love, haha, wow, sad or angry on any message. Tap the reaction to see who reacted. |
| **Replies** | Answer a specific message; the original is quoted above your reply. |
| **Translate** | A message in another language gets a "See translation" link. It's translated on your own device, so the message never leaves it (desktop Chrome and Edge). |
| **Unsend** | Take back your message for everyone, or just hide a message on your side. |
| **Edit** | Fix a typo after sending. The message shows "Edited" for both of you; tap it to see every earlier version. |
| **Icebreakers** | Not sure what to say? Get a fun question to start with. |
| **Mini games** | Play "Would you rather" or tic-tac-toe together, right above the chat, while you keep talking. |
| **Typing and seen** | See when the other person is writing and when they've read your message. |
| **Still there?** | If they switch tabs or don't see your message for a while, you can nudge them. If they nudge you, one tap says "I'm here". |
| **Times** | Hover a message to see when it was sent. |
| **New messages button** | Scrolled up to reread something? A button tells you when new messages arrive. |
| **Sounds** | A gentle chime when you're matched and a soft pop for new messages. One tap to mute. |
| **Notifications** | Get a heads-up when you're matched or messaged while usap is in another tab. |
| **Install it** | Add usap to your phone's home screen or your computer like an app. |
| **Save the chat** | Download the conversation as a text file. It's saved only on your device. |
| **English or Filipino** | Use the app in English or Filipino. Tap EN / FIL in the top corner. |
| **Light and dark mode** | Switch any time from the top corner. |
| **Works on phones** | Made to feel at home on a small screen too. |
| **Screen readers** | New messages, matches and nudges are read out, and everything works with the keyboard. |

<p align="center">
  <img src="docs/screenshots/emoji.png" alt="Emoji picker" width="420" />
  &nbsp;
  <img src="docs/screenshots/reactions.png" alt="Seeing who reacted to a message" width="420" />
</p>

## Staying safe

Talking to strangers should feel fun, not risky. usap is built with that in mind:

- **You stay anonymous.** No account, no email, no phone number. Your nickname changes every chat.
- **Community rules.** Everyone agrees to be 18+ and to be kind before their first chat.
- **Bad words are hidden.** Slurs and strong swear words are replaced with asterisks before they reach you.
- **Links can't be clicked.** Links in chat are shown as plain text. Every link comes with a short reminder to be
  careful, and when you type one, you're reminded not to share personal details.
- **A warning before you share personal info.** Typing a phone number, email, address or social media account shows
  a reminder before you send it, and the other person sees a small safety note too.
- **No spam.** Sending the same message over and over, or a flood of links, is stopped.
- **Report and block in one step.** Report someone for spam, harassment, inappropriate messages, or seeming
  underage. The chat ends right away and you won't be matched with them again. They never find out who
  reported them.
- **Rate your chat.** When a chat ends you can give it a thumbs up or down. People who get reported or rated badly
  are matched with each other first, so everyone else meets them less.
- **Nothing is kept.** Conversations aren't saved anywhere. When a chat ends, it's gone.

<p align="center">
  <img src="docs/screenshots/report.png" alt="Reporting a stranger" width="420" />
  &nbsp;
  <img src="docs/screenshots/ended.png" alt="When the other person leaves" width="420" />
</p>

## More screenshots

<p align="center">
  <img src="docs/screenshots/landing-light.png" alt="usap in light mode" width="560" />
  &nbsp;
  <img src="docs/screenshots/mobile.png" alt="usap on a phone" width="220" />
</p>

## Try it on your own computer

You'll need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io/installation) installed. Then, in a terminal:

```bash
git clone https://github.com/adam-ctrlc/usap.git
cd usap
pnpm install
pnpm dev
```

Open <http://localhost:3000> in your browser. To chat with yourself, open it in two browser windows; each
window counts as a different person.
## License

usap is open source under the [Apache License 2.0](LICENSE).
