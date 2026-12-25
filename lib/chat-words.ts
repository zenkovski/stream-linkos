/** The ranking of the chat has its own name on the channel of restt. All others get the common one. */
export const chatWords = (slug: string) =>
  slug === "restt"
    ? { tab: "Divočáci", person: "Divočák", winner: "Divočák streamu", tie: "O divočáka streamu je remíza", who: "Kdo je divočák streamu?", command: "!divocak" }
    : { tab: "Chateři", person: "Chater", winner: "Král chatu", tie: "O krále chatu je remíza", who: "Kdo je král chatu?", command: "!hlas" };
