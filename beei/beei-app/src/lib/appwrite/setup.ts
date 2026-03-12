/**
 * Appwrite Database Setup Script
 * Run with: npx tsx src/lib/appwrite/setup.ts
 *
 * Creates the database, all collections, attributes, and indexes.
 * Safe to re-run — skips resources that already exist.
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { Client, Databases, Storage, Permission, Role, IndexType } from "node-appwrite";

const ENDPOINT = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1";
const PROJECT_ID = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "";
const API_KEY = process.env.APPWRITE_API_KEY || "";
const DATABASE_ID = process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || "beei_db";

if (!PROJECT_ID || !API_KEY) {
  console.error("❌ Set NEXT_PUBLIC_APPWRITE_PROJECT_ID and APPWRITE_API_KEY env vars");
  process.exit(1);
}

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setKey(API_KEY);
const db = new Databases(client);
const storage = new Storage(client);

const userPerms = [
  Permission.read(Role.users()),
  Permission.create(Role.users()),
  Permission.update(Role.users()),
  Permission.delete(Role.users()),
];

async function safe<T>(label: string, fn: () => Promise<T>): Promise<T | null> {
  try {
    const result = await fn();
    console.log(`  ✅ ${label}`);
    return result;
  } catch (e: unknown) {
    const err = e as { code?: number; message?: string };
    if (err.code === 409) {
      console.log(`  ⏭️  ${label} (exists)`);
      return null;
    }
    console.error(`  ❌ ${label}:`, err.message);
    return null;
  }
}

async function main() {
  console.log("\n🐝 Beei — Appwrite Database Setup\n");

  // ── Database ──
  await safe("Database: beei_db", () =>
    db.create(DATABASE_ID, "Beei Database")
  );

  // ── Conversations ──
  console.log("\n📂 conversations");
  await safe("collection", () =>
    db.createCollection(DATABASE_ID, "conversations", "Conversations", userPerms)
  );
  await safe("attr: userId", () =>
    db.createStringAttribute(DATABASE_ID, "conversations", "userId", 36, true)
  );
  await safe("attr: title", () =>
    db.createStringAttribute(DATABASE_ID, "conversations", "title", 256, false, "Untitled")
  );
  await safe("attr: archived", () =>
    db.createBooleanAttribute(DATABASE_ID, "conversations", "archived", false, false)
  );
  await safe("attr: updatedAt", () =>
    db.createDatetimeAttribute(DATABASE_ID, "conversations", "updatedAt", true)
  );
  await safe("idx: userId", () =>
    db.createIndex(DATABASE_ID, "conversations", "idx_userId", IndexType.Key, ["userId"])
  );
  await safe("idx: updatedAt", () =>
    db.createIndex(DATABASE_ID, "conversations", "idx_updatedAt", IndexType.Key, ["updatedAt"])
  );

  // ── Messages ──
  console.log("\n📂 messages");
  await safe("collection", () =>
    db.createCollection(DATABASE_ID, "messages", "Messages", userPerms)
  );
  await safe("attr: conversationId", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "conversationId", 36, true)
  );
  await safe("attr: role", () =>
    db.createEnumAttribute(DATABASE_ID, "messages", "role", ["user", "assistant"], true)
  );
  await safe("attr: query", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "query", 2000, true)
  );
  await safe("attr: jobId", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "jobId", 36, false)
  );
  await safe("attr: events", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "events", 5000, false, "[]")
  );
  await safe("attr: results", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "results", 5000, false)
  );
  await safe("attr: error", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "error", 500, false)
  );
  await safe("attr: conversational", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "conversational", 2000, false)
  );
  await safe("attr: followUps", () =>
    db.createStringAttribute(DATABASE_ID, "messages", "followUps", 500, false, "[]")
  );
  await safe("attr: orderIndex", () =>
    db.createIntegerAttribute(DATABASE_ID, "messages", "orderIndex", true)
  );
  await safe("idx: conversationId", () =>
    db.createIndex(DATABASE_ID, "messages", "idx_conversationId", IndexType.Key, ["conversationId"])
  );
  await safe("idx: order", () =>
    db.createIndex(DATABASE_ID, "messages", "idx_order", IndexType.Key, ["conversationId", "orderIndex"])
  );

  // ── Team Members ──
  console.log("\n📂 team_members");
  await safe("collection", () =>
    db.createCollection(DATABASE_ID, "team_members", "Team Members", userPerms)
  );
  await safe("attr: ownerId", () =>
    db.createStringAttribute(DATABASE_ID, "team_members", "ownerId", 36, true)
  );
  await safe("attr: name", () =>
    db.createStringAttribute(DATABASE_ID, "team_members", "name", 256, true)
  );
  await safe("attr: email", () =>
    db.createEmailAttribute(DATABASE_ID, "team_members", "email", true)
  );
  await safe("attr: role", () =>
    db.createEnumAttribute(DATABASE_ID, "team_members", "role", ["owner", "admin", "editor", "viewer"], false, "viewer")
  );
  await safe("attr: avatar", () =>
    db.createStringAttribute(DATABASE_ID, "team_members", "avatar", 10, false, "?")
  );
  await safe("attr: status", () =>
    db.createEnumAttribute(DATABASE_ID, "team_members", "status", ["online", "offline", "invited"], false, "offline")
  );
  await safe("attr: lastActive", () =>
    db.createDatetimeAttribute(DATABASE_ID, "team_members", "lastActive", false)
  );
  await safe("idx: ownerId", () =>
    db.createIndex(DATABASE_ID, "team_members", "idx_ownerId", IndexType.Key, ["ownerId"])
  );

  // ── Automations ──
  console.log("\n📂 automations");
  await safe("collection", () =>
    db.createCollection(DATABASE_ID, "automations", "Automations", userPerms)
  );
  await safe("attr: userId", () =>
    db.createStringAttribute(DATABASE_ID, "automations", "userId", 36, true)
  );
  await safe("attr: name", () =>
    db.createStringAttribute(DATABASE_ID, "automations", "name", 256, true)
  );
  await safe("attr: description", () =>
    db.createStringAttribute(DATABASE_ID, "automations", "description", 1000, false, "")
  );
  await safe("attr: trigger", () =>
    db.createStringAttribute(DATABASE_ID, "automations", "trigger", 500, true)
  );
  await safe("attr: action", () =>
    db.createStringAttribute(DATABASE_ID, "automations", "action", 500, true)
  );
  await safe("attr: agent", () =>
    db.createStringAttribute(DATABASE_ID, "automations", "agent", 64, true)
  );
  await safe("attr: enabled", () =>
    db.createBooleanAttribute(DATABASE_ID, "automations", "enabled", false, true)
  );
  await safe("attr: lastRun", () =>
    db.createDatetimeAttribute(DATABASE_ID, "automations", "lastRun", false)
  );
  await safe("attr: runs", () =>
    db.createIntegerAttribute(DATABASE_ID, "automations", "runs", true, 0)
  );
  await safe("idx: userId", () =>
    db.createIndex(DATABASE_ID, "automations", "idx_userId", IndexType.Key, ["userId"])
  );

  // ── Integrations ──
  console.log("\n📂 integrations");
  await safe("collection", () =>
    db.createCollection(DATABASE_ID, "integrations", "Integrations", userPerms)
  );
  await safe("attr: userId", () =>
    db.createStringAttribute(DATABASE_ID, "integrations", "userId", 36, true)
  );
  await safe("attr: name", () =>
    db.createStringAttribute(DATABASE_ID, "integrations", "name", 128, true)
  );
  await safe("attr: provider", () =>
    db.createStringAttribute(DATABASE_ID, "integrations", "provider", 64, true)
  );
  await safe("attr: status", () =>
    db.createEnumAttribute(DATABASE_ID, "integrations", "status", ["connected", "disconnected", "error"], false, "disconnected")
  );
  await safe("attr: category", () =>
    db.createEnumAttribute(DATABASE_ID, "integrations", "category", ["analytics", "social", "commerce", "productivity", "ads"], true)
  );
  await safe("attr: config", () =>
    db.createStringAttribute(DATABASE_ID, "integrations", "config", 5000, false, "{}")
  );
  await safe("idx: userId", () =>
    db.createIndex(DATABASE_ID, "integrations", "idx_userId", IndexType.Key, ["userId"])
  );

  // ── Inbox ──
  console.log("\n📂 inbox");
  await safe("collection", () =>
    db.createCollection(DATABASE_ID, "inbox", "Inbox", userPerms)
  );
  await safe("attr: userId", () =>
    db.createStringAttribute(DATABASE_ID, "inbox", "userId", 36, true)
  );
  await safe("attr: type", () =>
    db.createEnumAttribute(DATABASE_ID, "inbox", "type", ["alert", "report", "info", "success"], true)
  );
  await safe("attr: title", () =>
    db.createStringAttribute(DATABASE_ID, "inbox", "title", 500, true)
  );
  await safe("attr: preview", () =>
    db.createStringAttribute(DATABASE_ID, "inbox", "preview", 2000, true)
  );
  await safe("attr: read", () =>
    db.createBooleanAttribute(DATABASE_ID, "inbox", "read", false, false)
  );
  await safe("attr: agent", () =>
    db.createStringAttribute(DATABASE_ID, "inbox", "agent", 64, false)
  );
  await safe("idx: userId", () =>
    db.createIndex(DATABASE_ID, "inbox", "idx_userId", IndexType.Key, ["userId"])
  );
  await safe("idx: read", () =>
    db.createIndex(DATABASE_ID, "inbox", "idx_read", IndexType.Key, ["userId", "read"])
  );

  // ── User Settings ──
  console.log("\n📂 user_settings");
  await safe("collection", () =>
    db.createCollection(DATABASE_ID, "user_settings", "User Settings", userPerms)
  );
  await safe("attr: userId", () =>
    db.createStringAttribute(DATABASE_ID, "user_settings", "userId", 36, true)
  );
  await safe("attr: displayName", () =>
    db.createStringAttribute(DATABASE_ID, "user_settings", "displayName", 256, false, "")
  );
  await safe("attr: company", () =>
    db.createStringAttribute(DATABASE_ID, "user_settings", "company", 256, false, "")
  );
  await safe("attr: timezone", () =>
    db.createStringAttribute(DATABASE_ID, "user_settings", "timezone", 64, false, "UTC")
  );
  await safe("attr: language", () =>
    db.createStringAttribute(DATABASE_ID, "user_settings", "language", 32, false, "English")
  );
  await safe("attr: theme", () =>
    db.createEnumAttribute(DATABASE_ID, "user_settings", "theme", ["dark", "light", "system"], false, "dark")
  );
  await safe("attr: notifications", () =>
    db.createStringAttribute(DATABASE_ID, "user_settings", "notifications", 2000, false, "{}")
  );
  await safe("idx: userId", () =>
    db.createIndex(DATABASE_ID, "user_settings", "idx_userId", IndexType.Unique, ["userId"])
  );

  // ── Storage Buckets ──
  console.log("\n🪣 Storage Buckets");
  await safe("bucket: attachments", () =>
    storage.createBucket(
      "attachments", "Attachments",
      userPerms,
      false, true,
      undefined, // max size
      ["pdf", "doc", "docx", "txt", "csv", "json", "png", "jpg", "jpeg", "webp"],
      undefined, // compression
      false, // encryption
      false, // antivirus
    )
  );
  await safe("bucket: avatars", () =>
    storage.createBucket(
      "avatars", "Avatars",
      userPerms,
      false, true,
      2 * 1024 * 1024, // 2MB max
      ["png", "jpg", "jpeg", "webp"],
      undefined, false, false,
    )
  );

  console.log("\n✨ Setup complete!\n");
}

main().catch(console.error);
