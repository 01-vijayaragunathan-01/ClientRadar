-- CreateTable
CREATE TABLE "DiscoveryRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "nicheId" TEXT,
    "area" TEXT NOT NULL,
    "resolvedArea" TEXT NOT NULL DEFAULT '',
    "region" TEXT NOT NULL DEFAULT 'india',
    "category" TEXT NOT NULL,
    "categoryLabel" TEXT NOT NULL DEFAULT '',
    "requestedCount" INTEGER NOT NULL DEFAULT 0,
    "source" TEXT NOT NULL DEFAULT 'openstreetmap',
    "scanned" INTEGER NOT NULL DEFAULT 0,
    "alreadySeen" INTEGER NOT NULL DEFAULT 0,
    "noMatchingService" INTEGER NOT NULL DEFAULT 0,
    "created" INTEGER NOT NULL DEFAULT 0,
    "competitionLevel" TEXT NOT NULL DEFAULT 'medium',
    "durationMs" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiscoveryRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DiscoveryRun_nicheId_fkey" FOREIGN KEY ("nicheId") REFERENCES "ProviderNiche" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "DiscoveryRun_userId_createdAt_idx" ON "DiscoveryRun"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscoveryRun_nicheId_idx" ON "DiscoveryRun"("nicheId");
