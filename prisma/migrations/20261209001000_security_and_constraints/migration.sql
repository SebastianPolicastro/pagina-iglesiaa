ALTER TABLE "Admin" ALTER COLUMN "email" TYPE VARCHAR(254);
ALTER TABLE "Material"
    ALTER COLUMN "title" TYPE VARCHAR(160),
    ALTER COLUMN "url" TYPE VARCHAR(512),
    ALTER COLUMN "formUrl" TYPE VARCHAR(2048);
ALTER TABLE "Post"
    ALTER COLUMN "title" TYPE VARCHAR(160),
    ALTER COLUMN "body" TYPE VARCHAR(10000);
ALTER TABLE "Event"
    ALTER COLUMN "title" TYPE VARCHAR(160),
    ALTER COLUMN "note" TYPE VARCHAR(1000);

CREATE INDEX "Material_area_date_idx" ON "Material"("area", "date");
CREATE INDEX "Post_date_idx" ON "Post"("date");
CREATE INDEX "Event_start_idx" ON "Event"("start");


CREATE TABLE "LoginAttempt" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "windowStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "blockedUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "LoginFailure" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LoginFailure_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "LoginFailure_createdAt_idx" ON "LoginFailure"("createdAt");
CREATE INDEX "LoginFailure_key_createdAt_idx" ON "LoginFailure"("key", "createdAt");

CREATE TABLE "AuthSession" (
    "id" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuthSession_subject_role_revokedAt_idx" ON "AuthSession"("subject", "role", "revokedAt");
CREATE INDEX "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt");
