// Barrel export for all Appwrite services
export { isAppwriteConfigured, getClient, getAccount, getDatabases, getStorage } from "./client";
export { APPWRITE_CONFIG, COLLECTIONS, BUCKETS } from "./config";

// Auth
export {
  signUp, signIn, signOut, getCurrentUser,
  updateName, updateEmail, updatePassword,
  signInWithGoogle, signInWithGithub,
  type AppwriteUser,
} from "./auth";

// Conversations & Messages
export {
  listConversations, getConversation, createConversation,
  updateConversation, deleteConversation as deleteConversationDoc,
  listMessages, createMessage, updateMessage, deleteMessage,
  docToConversation, docToMessage,
  type ConversationDoc, type MessageDoc,
} from "./conversations";

// Team
export {
  listTeamMembers, createTeamMember, updateTeamMember, deleteTeamMember,
  type TeamMemberDoc,
} from "./team";

// Automations
export {
  listAutomations, createAutomation, updateAutomation,
  deleteAutomation, incrementAutomationRuns,
  type AutomationDoc,
} from "./automations";

// Integrations
export {
  listIntegrations, createIntegration, updateIntegration,
  deleteIntegration, toggleIntegration,
  type IntegrationDoc,
} from "./integrations";

// Inbox
export {
  listInboxItems, createInboxItem, markInboxRead,
  markAllInboxRead, deleteInboxItem, getUnreadCount,
  type InboxDoc,
} from "./inbox";

// Settings
export {
  getUserSettings, createUserSettings, updateUserSettings, ensureUserSettings,
  type UserSettingsDoc, type NotificationPrefs,
} from "./settings";

// Storage
export {
  uploadAttachment, deleteAttachment, getAttachmentUrl, getAttachmentPreview,
  uploadAvatar, getAvatarUrl,
} from "./storage";
