# Stream Linkos

[![tests](https://github.com/zenkovski/stream-linkos/actions/workflows/tests.yml/badge.svg)](https://github.com/zenkovski/stream-linkos/actions/workflows/tests.yml)

Viewers of a live stream post links in the chat all the time, and a minute later the links are gone. Stream Linkos turns the links from a [Kick](https://kick.com) chat into cards on one page, live. It also ranks the people who write the most.

**Live: [stream-linkos.fun](https://stream-linkos.fun)**. The site is in Czech, because I made it for Czech and Slovak streamers and their chats. This page and the code are in English. [Česky](README.cs.md)

This is an unofficial project. It does not belong to Kick.

![Links from the chat shown as cards with previews and votes](docs/odkazy.jpg)

![Chat ranking with a podium](docs/chateri.jpg)

The people in the pictures are made up.

## What it does
- **Cards from links.** Each link gets a preview, votes and a count of how many times people sent it.
- **A queue for the streamer.** The streamer opens a private link and plays the cards with the best votes first. Viewers see the queue but cannot change it.
- **Chat ranking.** Most messages, most repeats, most emoji, most votes.
- **Ideas and requests.** Anyone can suggest a channel or a feature. The admin approves or rejects it on one page.

## How it works
```mermaid
flowchart LR
    A[Kick chat] -->|signed webhook| B[Check the signature<br>and the limits]
    B --> C[Find links,<br>count messages]
    C --> D[(SQLite)]
    C --> E[Read the preview<br>of the page]
    E --> D
    D --> F[Cards and ranking<br>in the browser, live]
```

Built with Next.js, TypeScript, Prisma with SQLite, and Docker. It uses only the official Kick API.

## Decisions worth a look
- **Message text is never stored.** The app keeps only counts. It deletes names, cards and pictures half an hour after the stream ends, and names after 24 hours at the latest. Anyone who writes `!nesleduj` ("do not follow") in the chat is deleted and no longer tracked.
- **A link from a chat is hostile input.** The server opens pages that strangers send, so it limits the size and the time, and it skips known dangerous sites.
- **Spam limits.** One person can add at most 5 links in 10 minutes, and the same link only once. A whole channel can get 40 new cards in 10 minutes.
- **Votes without accounts.** The voting cookie is signed, so a script cannot make up new voters.

The story with the wrong turns is in [HISTORY.md](HISTORY.md).

## Run it on your computer
You need [Docker](https://www.docker.com/).

1. Download the project and open its folder in a terminal.
2. Copy `.env.example` to `.env`. For a first try, leave the values empty.
3. Run `docker compose up -d --build`.
4. Open http://localhost:3000 and add a channel.

Without keys you add links by hand. For sample data, run `docker compose exec linkdrop npm run demo` and open `/c/_ukazka`.

## Connect a live chat
Use your own keys. Never put them on GitHub, they belong only in `.env`.

1. Put the app on a server with a public https address. Kick cannot send messages to localhost.
2. Create a Kick App at https://kick.com/settings/developer. It needs permission to read the channel and to subscribe to events.
3. Turn on webhooks in the Kick App and enter `https://your-address/api/kick/webhook`.
4. Fill in `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` and a long `ADMIN_PASSWORD` in `.env`.
5. Run `docker compose up -d` again.
6. Sign in at `/admin`. The name can be anything, the password is `ADMIN_PASSWORD`.
7. Turn the chat on, on the page of the channel.

Put your own proxy in front of the app and let it overwrite the `X-Forwarded-For` header. Without it the limits cannot tell visitors apart.

## Settings in `.env`
| Name | What it is for |
|---|---|
| `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET` | keys of your Kick App |
| `ADMIN_PASSWORD` | admin password, required on the internet |
| `CONTACT_NAME`, `CONTACT_EMAIL` | contact on the About and Privacy pages |
| `SUPPORT_URL` | the heart and the support button |
| `GITHUB_URL` | the GitHub button |

You are responsible for your own copy and its data. The page `app/proc` is about the author, so rewrite it.

## Development
Copy `.env.example` to `.env`, then run `npm install` and `npm run dev`. Checks: `npm test`, `npm run typecheck`, `npm run lint`. GitHub runs them and a full build on every push.

Docker and development use the same port, so do not run them together.

## Licence
MIT, see [LICENSE](LICENSE). I decide what the app does. Claude Code writes the code.
