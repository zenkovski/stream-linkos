-- CreateTable
CREATE TABLE "Visit" (
    "channelId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "people" INTEGER NOT NULL DEFAULT 0,
    "peak" INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY ("channelId", "day"),
    CONSTRAINT "Visit_channelId_fkey" FOREIGN KEY ("channelId") REFERENCES "Channel" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
