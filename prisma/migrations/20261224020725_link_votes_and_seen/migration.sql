-- AlterTable
ALTER TABLE "Link" ADD COLUMN "seenByStreamerAt" DATETIME;

-- CreateTable
CREATE TABLE "LinkVote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "linkId" TEXT NOT NULL,
    "voterKey" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LinkVote_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "LinkVote_linkId_voterKey_key" ON "LinkVote"("linkId", "voterKey");
