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

1. **Press "Start chatting".** That's it, no forms.
2. **usap finds you someone.** People who share your interests are matched first; if nobody does, you're
   matched with anyone who's around.
3. **Talk.** Say hi, react to messages, reply to something specific, or send an emoji.
4. **Move on whenever you like.** Skip to a new person, or go back home. The chat ends for both of you.

<p align="center">
  <img src="docs/screenshots/landing.png" alt="The usap home page" width="420" />
  &nbsp;
  <img src="docs/screenshots/searching.png" alt="usap looking for someone to talk to" width="420" />
</p>

## What you can do in a chat

| | |
| --- | --- |
| **Emoji** | Pick from every emoji, with search. |
| **Reactions** | Like, love, haha, wow, sad or angry on any message. Tap the reaction to see who reacted. |
| **Replies** | Answer a specific message; the original is quoted above your reply. |
| **Unsend** | Take back your message for everyone, or just hide a message on your side. |
| **Typing indicator** | See when the other person is writing. |
| **Sounds** | A gentle chime when you're matched and a soft pop for new messages. One tap to mute. |
| **Light and dark mode** | Switch any time from the top corner. |
| **Works on phones** | Made to feel at home on a small screen too. |

<p align="center">
  <img src="docs/screenshots/emoji.png" alt="Emoji picker" width="420" />
  &nbsp;
  <img src="docs/screenshots/reactions.png" alt="Seeing who reacted to a message" width="420" />
</p>

## Staying safe

Talking to strangers should feel fun, not risky. usap is built with that in mind:

- **You stay anonymous.** No account, no email, no phone number. Your nickname changes every chat.
- **Links can't be clicked.** Links in chat are shown as plain text. When a stranger sends one, you get a clear
  warning not to open it, and when you type one, you're reminded not to share personal details.
- **Report and block in one step.** Report someone for spam, harassment, inappropriate messages, or seeming
  underage. The chat ends right away and you won't be matched with them again. They never find out who
  reported them.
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
