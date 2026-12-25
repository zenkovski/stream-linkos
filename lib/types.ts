export type Card = {
  id: string;
  number: number;
  url: string;
  platform: string;
  title: string | null;
  author: string | null;
  /** What a common web page is about. */
  description: string | null;
  thumbUrl: string | null;
  /** Icon of the web site, only when there is no picture. */
  iconUrl: string | null;
  preview: "loading" | "ok" | "failed";
  likes: number;
  dislikes: number;
  seenByStreamer: boolean;
  hidden: boolean;
  /** When it went into the queue of the streamer. */
  queuedAt: string | null;
  sentCount: number;
  /** Who sent it first. null = we do not know the name (any more). */
  first: string | null;
  senders: { username: string; count: number }[];
  firstSeenAt: string;
  lastSeenAt: string;
};

/** Own likes and dislikes of one visitor: link id -> 1 or -1. */
export type MyVotes = Record<string, number>;
export type FeedData = { cards: Card[]; mine: MyVotes };

/** live = the stream is on, so links and messages are collected. */
export type ChatStatus = { connected: boolean; live: boolean; perMinute: number; watching: number };

export const DEMO_SLUG = "_ukazka";

/** The ranking of the chat. */
export const SORTS = { messages: "Nejvíc zpráv", repeats: "Nejvíc opakuje", emotes: "Nejvíc emoji", votes: "Nejvíc hlasů" } as const;
export type Sort = keyof typeof SORTS;
export type Boar = { userKey: string; username: string; messages: number; repeats: number; emotes: number; votes: number };
export type Sent = { number: number; url: string; title: string | null };
