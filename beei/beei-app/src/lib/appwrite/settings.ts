import { getDatabases } from "./client";
import { APPWRITE_CONFIG, COLLECTIONS } from "./config";
import { ID, Query } from "appwrite";

const DB = APPWRITE_CONFIG.databaseId;
const COL = COLLECTIONS.USER_SETTINGS;

export interface UserSettingsDoc {
  $id: string;
  userId: string;
  displayName: string;
  company: string;
  timezone: string;
  language: string;
  theme: "dark" | "light" | "system";
  notifications: string; // JSON
}

export interface NotificationPrefs {
  emailAlerts: boolean;
  pushAlerts: boolean;
  weeklyDigest: boolean;
  mentionAlerts: boolean;
  slackForward: boolean;
  soundEnabled: boolean;
}

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  emailAlerts: true,
  pushAlerts: true,
  weeklyDigest: true,
  mentionAlerts: false,
  slackForward: false,
  soundEnabled: false,
};

export async function getUserSettings(userId: string): Promise<UserSettingsDoc | null> {
  const db = getDatabases();
  try {
    const res = await db.listDocuments(DB, COL, [
      Query.equal("userId", userId),
      Query.limit(1),
    ]);
    return (res.documents[0] as unknown as UserSettingsDoc) || null;
  } catch {
    return null;
  }
}

export async function createUserSettings(userId: string, data?: Partial<Omit<UserSettingsDoc, "$id" | "userId">>): Promise<UserSettingsDoc> {
  const db = getDatabases();
  return db.createDocument(DB, COL, ID.unique(), {
    userId,
    displayName: data?.displayName || "",
    company: data?.company || "",
    timezone: data?.timezone || "UTC",
    language: data?.language || "English",
    theme: data?.theme || "dark",
    notifications: data?.notifications || JSON.stringify(DEFAULT_NOTIFICATIONS),
  }) as unknown as Promise<UserSettingsDoc>;
}

export async function updateUserSettings(
  settingsId: string,
  data: Partial<{
    displayName: string;
    company: string;
    timezone: string;
    language: string;
    theme: "dark" | "light" | "system";
    notifications: NotificationPrefs;
  }>
): Promise<UserSettingsDoc> {
  const db = getDatabases();
  const payload: Record<string, unknown> = {};
  if (data.displayName !== undefined) payload.displayName = data.displayName;
  if (data.company !== undefined) payload.company = data.company;
  if (data.timezone !== undefined) payload.timezone = data.timezone;
  if (data.language !== undefined) payload.language = data.language;
  if (data.theme !== undefined) payload.theme = data.theme;
  if (data.notifications !== undefined) payload.notifications = JSON.stringify(data.notifications);
  return db.updateDocument(DB, COL, settingsId, payload) as unknown as Promise<UserSettingsDoc>;
}

// Get or create settings (ensures settings doc exists)
export async function ensureUserSettings(userId: string): Promise<UserSettingsDoc> {
  const existing = await getUserSettings(userId);
  if (existing) return existing;
  return createUserSettings(userId);
}
