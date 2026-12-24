// Kick sends its emotes as text: [emote:37226:KEKW]
const KICK_EMOTE = /\[emote:\d+:([^\]]*)\]/g;
const EMOJI = /\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/gu;

export function countEmotes(text: string): number {
  const kick = text.match(KICK_EMOTE)?.length ?? 0;
  return kick + (text.replace(KICK_EMOTE, "").match(EMOJI)?.length ?? 0);
}
