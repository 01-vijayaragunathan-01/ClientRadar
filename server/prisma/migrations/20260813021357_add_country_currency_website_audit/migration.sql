-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Business" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "externalId" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'openstreetmap',
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "categoryLabel" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "area" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "countryCode" TEXT NOT NULL DEFAULT '',
    "currency" TEXT NOT NULL DEFAULT '',
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "facebook" TEXT,
    "instagram" TEXT,
    "openingHours" TEXT,
    "cuisine" TEXT,
    "brand" TEXT,
    "websiteStatus" TEXT,
    "websiteIssues" TEXT NOT NULL DEFAULT '[]',
    "websiteCheckedAt" DATETIME,
    "rawTags" TEXT NOT NULL DEFAULT '{}',
    "sourceUpdatedAt" DATETIME,
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Business" ("address", "area", "brand", "category", "categoryLabel", "city", "createdAt", "cuisine", "email", "externalId", "facebook", "fetchedAt", "id", "instagram", "latitude", "longitude", "name", "openingHours", "phone", "rawTags", "source", "sourceUpdatedAt", "updatedAt", "website") SELECT "address", "area", "brand", "category", "categoryLabel", "city", "createdAt", "cuisine", "email", "externalId", "facebook", "fetchedAt", "id", "instagram", "latitude", "longitude", "name", "openingHours", "phone", "rawTags", "source", "sourceUpdatedAt", "updatedAt", "website" FROM "Business";
DROP TABLE "Business";
ALTER TABLE "new_Business" RENAME TO "Business";
CREATE UNIQUE INDEX "Business_externalId_key" ON "Business"("externalId");
CREATE INDEX "Business_city_category_idx" ON "Business"("city", "category");
CREATE INDEX "Business_category_idx" ON "Business"("category");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
