// Appwrite configuration constants
// Set these in your .env.local file

export const APPWRITE_CONFIG = {
  endpoint: process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1",
  projectId: process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "",
  databaseId: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || "beei_db",
  apiKey: process.env.APPWRITE_API_KEY || "", // Server-side only
} as const;

// Collection IDs
export const COLLECTIONS = {
  CONVERSATIONS: "conversations",
  MESSAGES: "messages",
  TEAM_MEMBERS: "team_members",
  AUTOMATIONS: "automations",
  INTEGRATIONS: "integrations",
  INBOX: "inbox",
  USER_SETTINGS: "user_settings",
} as const;

// Storage bucket IDs
export const BUCKETS = {
  ATTACHMENTS: "attachments",
  AVATARS: "avatars",
} as const;
