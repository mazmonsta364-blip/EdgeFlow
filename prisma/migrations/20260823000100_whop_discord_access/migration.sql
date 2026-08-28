CREATE TYPE "WhopMembershipStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'COMPLETED', 'CANCELED', 'EXPIRED', 'UNRESOLVED', 'DRAFTED', 'CANCELING', 'UNKNOWN');
CREATE TYPE "WhopWebhookProcessingStatus" AS ENUM ('RECEIVED', 'PROCESSED', 'DUPLICATE', 'IGNORED', 'FAILED');
CREATE TYPE "DiscordRoleActionType" AS ENUM ('GRANT', 'REVOKE', 'SKIP');
CREATE TYPE "DiscordRoleActionStatus" AS ENUM ('SUCCEEDED', 'FAILED', 'SKIPPED');

CREATE TABLE "discord_identities" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "discordUserId" TEXT NOT NULL,
    "discordUsername" TEXT,
    "source" TEXT NOT NULL DEFAULT 'oauth',
    "verifiedAt" TIMESTAMP(3),
    CONSTRAINT "discord_identities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "discord_connect_states" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "stateHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "returnTo" TEXT,
    CONSTRAINT "discord_connect_states_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "whop_memberships" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "whopMembershipId" TEXT NOT NULL,
    "whopMemberId" TEXT,
    "whopUserId" TEXT,
    "whopUsername" TEXT,
    "whopUserEmail" TEXT,
    "whopCompanyId" TEXT,
    "whopProductId" TEXT NOT NULL,
    "whopProductTitle" TEXT NOT NULL,
    "discordRoleName" TEXT NOT NULL,
    "discordRoleId" TEXT NOT NULL,
    "status" "WhopMembershipStatus" NOT NULL DEFAULT 'UNKNOWN',
    "accessActive" BOOLEAN NOT NULL DEFAULT false,
    "graceUntil" TIMESTAMP(3),
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "renewalPeriodEnd" TIMESTAMP(3),
    "lastWebhookEventId" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "rawPayload" JSONB,
    "userId" TEXT,
    "discordIdentityId" TEXT,
    CONSTRAINT "whop_memberships_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "whop_webhook_audit" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "webhookId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "whopMembershipId" TEXT,
    "whopProductId" TEXT,
    "signatureTimestamp" TIMESTAMP(3),
    "processingStatus" "WhopWebhookProcessingStatus" NOT NULL DEFAULT 'RECEIVED',
    "errorMessage" TEXT,
    "payload" JSONB NOT NULL,
    CONSTRAINT "whop_webhook_audit_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "discord_role_actions" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "whopMembershipId" TEXT,
    "discordUserId" TEXT,
    "discordRoleId" TEXT NOT NULL,
    "action" "DiscordRoleActionType" NOT NULL,
    "status" "DiscordRoleActionStatus" NOT NULL,
    "reason" TEXT,
    "errorMessage" TEXT,
    "whopEventId" TEXT,
    CONSTRAINT "discord_role_actions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "discord_identities_userId_key" ON "discord_identities"("userId");
CREATE UNIQUE INDEX "discord_identities_discordUserId_key" ON "discord_identities"("discordUserId");
CREATE INDEX "discord_identities_discordUserId_idx" ON "discord_identities"("discordUserId");
CREATE UNIQUE INDEX "discord_connect_states_stateHash_key" ON "discord_connect_states"("stateHash");
CREATE INDEX "discord_connect_states_userId_idx" ON "discord_connect_states"("userId");
CREATE INDEX "discord_connect_states_expiresAt_idx" ON "discord_connect_states"("expiresAt");
CREATE UNIQUE INDEX "whop_memberships_whopMembershipId_key" ON "whop_memberships"("whopMembershipId");
CREATE INDEX "whop_memberships_whopUserId_idx" ON "whop_memberships"("whopUserId");
CREATE INDEX "whop_memberships_whopProductId_idx" ON "whop_memberships"("whopProductId");
CREATE INDEX "whop_memberships_status_idx" ON "whop_memberships"("status");
CREATE INDEX "whop_memberships_accessActive_idx" ON "whop_memberships"("accessActive");
CREATE INDEX "whop_memberships_discordIdentityId_idx" ON "whop_memberships"("discordIdentityId");
CREATE UNIQUE INDEX "whop_webhook_audit_webhookId_key" ON "whop_webhook_audit"("webhookId");
CREATE INDEX "whop_webhook_audit_eventType_idx" ON "whop_webhook_audit"("eventType");
CREATE INDEX "whop_webhook_audit_whopMembershipId_idx" ON "whop_webhook_audit"("whopMembershipId");
CREATE INDEX "whop_webhook_audit_processingStatus_idx" ON "whop_webhook_audit"("processingStatus");
CREATE INDEX "whop_webhook_audit_createdAt_idx" ON "whop_webhook_audit"("createdAt");
CREATE INDEX "discord_role_actions_whopMembershipId_idx" ON "discord_role_actions"("whopMembershipId");
CREATE INDEX "discord_role_actions_discordUserId_idx" ON "discord_role_actions"("discordUserId");
CREATE INDEX "discord_role_actions_whopEventId_idx" ON "discord_role_actions"("whopEventId");

ALTER TABLE "discord_identities" ADD CONSTRAINT "discord_identities_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "discord_connect_states" ADD CONSTRAINT "discord_connect_states_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "whop_memberships" ADD CONSTRAINT "whop_memberships_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "whop_memberships" ADD CONSTRAINT "whop_memberships_discordIdentityId_fkey" FOREIGN KEY ("discordIdentityId") REFERENCES "discord_identities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "discord_role_actions" ADD CONSTRAINT "discord_role_actions_whopMembershipId_fkey" FOREIGN KEY ("whopMembershipId") REFERENCES "whop_memberships"("id") ON DELETE SET NULL ON UPDATE CASCADE;
