-- CreateTable
CREATE TABLE "ProviderNiche" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "professionalType" TEXT NOT NULL DEFAULT '',
    "services" TEXT NOT NULL DEFAULT '[]',
    "targetIndustries" TEXT NOT NULL DEFAULT '[]',
    "budgetMin" INTEGER NOT NULL DEFAULT 0,
    "budgetMax" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "city" TEXT NOT NULL DEFAULT '',
    "radiusKm" INTEGER NOT NULL DEFAULT 25,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ProviderNiche_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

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
    "operator" TEXT,
    "openingHours" TEXT,
    "cuisine" TEXT,
    "brand" TEXT,
    "websiteStatus" TEXT,
    "websiteIssues" TEXT NOT NULL DEFAULT '[]',
    "websiteCheckedAt" DATETIME,
    "siteEmails" TEXT NOT NULL DEFAULT '[]',
    "sitePhones" TEXT NOT NULL DEFAULT '[]',
    "contactPage" TEXT,
    "siteSocials" TEXT NOT NULL DEFAULT '[]',
    "rawTags" TEXT NOT NULL DEFAULT '{}',
    "sourceUpdatedAt" DATETIME,
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Business" ("address", "area", "brand", "category", "categoryLabel", "city", "country", "countryCode", "createdAt", "cuisine", "currency", "email", "externalId", "facebook", "fetchedAt", "id", "instagram", "latitude", "longitude", "name", "openingHours", "operator", "phone", "rawTags", "source", "sourceUpdatedAt", "updatedAt", "website", "websiteCheckedAt", "websiteIssues", "websiteStatus") SELECT "address", "area", "brand", "category", "categoryLabel", "city", "country", "countryCode", "createdAt", "cuisine", "currency", "email", "externalId", "facebook", "fetchedAt", "id", "instagram", "latitude", "longitude", "name", "openingHours", "operator", "phone", "rawTags", "source", "sourceUpdatedAt", "updatedAt", "website", "websiteCheckedAt", "websiteIssues", "websiteStatus" FROM "Business";
DROP TABLE "Business";
ALTER TABLE "new_Business" RENAME TO "Business";
CREATE UNIQUE INDEX "Business_externalId_key" ON "Business"("externalId");
CREATE INDEX "Business_city_category_idx" ON "Business"("city", "category");
CREATE INDEX "Business_category_idx" ON "Business"("category");
CREATE TABLE "new_Lead" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "nicheId" TEXT,
    "score" REAL NOT NULL,
    "industryFit" REAL NOT NULL,
    "serviceGapFit" REAL NOT NULL,
    "locationFit" REAL NOT NULL,
    "budgetFit" REAL NOT NULL,
    "opportunitySize" REAL NOT NULL,
    "freshness" REAL NOT NULL,
    "competition" REAL NOT NULL,
    "detectedNeeds" TEXT NOT NULL DEFAULT '[]',
    "reasons" TEXT NOT NULL DEFAULT '[]',
    "services" TEXT NOT NULL DEFAULT '[]',
    "competitionLevel" TEXT NOT NULL DEFAULT 'low',
    "distanceKm" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'new',
    "notes" TEXT NOT NULL DEFAULT '',
    "searchArea" TEXT NOT NULL DEFAULT '',
    "searchCategory" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Lead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lead_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lead_nicheId_fkey" FOREIGN KEY ("nicheId") REFERENCES "ProviderNiche" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Lead" ("budgetFit", "businessId", "competition", "competitionLevel", "createdAt", "detectedNeeds", "distanceKm", "freshness", "id", "industryFit", "locationFit", "notes", "opportunitySize", "reasons", "score", "searchArea", "searchCategory", "serviceGapFit", "services", "status", "updatedAt", "userId") SELECT "budgetFit", "businessId", "competition", "competitionLevel", "createdAt", "detectedNeeds", "distanceKm", "freshness", "id", "industryFit", "locationFit", "notes", "opportunitySize", "reasons", "score", "searchArea", "searchCategory", "serviceGapFit", "services", "status", "updatedAt", "userId" FROM "Lead";
DROP TABLE "Lead";
ALTER TABLE "new_Lead" RENAME TO "Lead";
CREATE INDEX "Lead_userId_status_idx" ON "Lead"("userId", "status");
CREATE INDEX "Lead_userId_score_idx" ON "Lead"("userId", "score");
CREATE INDEX "Lead_userId_nicheId_idx" ON "Lead"("userId", "nicheId");
CREATE UNIQUE INDEX "Lead_userId_nicheId_businessId_key" ON "Lead"("userId", "nicheId", "businessId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "ProviderNiche_userId_idx" ON "ProviderNiche"("userId");
