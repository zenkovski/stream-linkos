-- Pictures get a version in the address, because browsers and Cloudflare keep them for a year.
UPDATE "Link" SET "thumbUrl" = "thumbUrl" || '?v=2' WHERE "thumbUrl" IS NOT NULL AND "thumbUrl" NOT LIKE '%?v=%';
