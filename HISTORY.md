# How it was made

What changed and why. I decide what the app does. Claude Code writes the code. [Česky](HISTORY.cs.md)

## 24 December 2026: first version
- **The idea.** A stream chat posts links all the time. The streamer has no time to open them, and soon they are gone.
- **Connecting to Kick.** The first try read the chat in an unofficial way. Kick blocked it and its terms forbid it. I did not work around that. I moved to the official API with signed messages.
- **Less data.** The first version also stored the text of messages. Before the app went public, the texts were removed and only counts stayed. Names are deleted after the stream.
- **Own server.** The app runs in Docker with a fixed limit on memory and CPU, so it cannot slow down anything next to it.
- **Votes.** A script could make up cookies and vote forever. The cookie is now signed.

## 24 December 2026: security review
- One page, broken on purpose and posted in the chat, could freeze the whole server. Reading previews is now fast even for such a page.
- Messages from Kick are limited by their real size, not by the size they claim to have.
- The site sends security headers.

## 24 and 25 December 2026: a real chat
Real channels showed what was missing:
- **Previews.** Some sites block the server. The card then shows at least an icon, a name and the address. Imgur loads directly in the viewer's browser, but only after consent.
- **Bots.** Messages of known bots are not counted, and their old data was deleted.
- **Chat ranking.** It is sorted right in the browser. The old address and the old command still work.
- **Ideas and admin.** Anyone can send an idea. The admin has one page that nobody else can see.
- **Visits without cookies.** No IP address is stored, and the data is deleted after 90 days.

## Not done yet
- A small window for OBS and a summary after the stream.
