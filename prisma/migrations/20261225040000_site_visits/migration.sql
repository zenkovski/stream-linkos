-- CreateTable
CREATE TABLE "SiteVisit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "at" DATETIME NOT NULL,
    "source" TEXT NOT NULL,
    "entry" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "pages" INTEGER NOT NULL,
    "seconds" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "PageStat" (
    "day" TEXT NOT NULL,
    "page" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "seconds" INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY ("day", "page")
);

-- CreateIndex
CREATE INDEX "SiteVisit_at_idx" ON "SiteVisit"("at");
